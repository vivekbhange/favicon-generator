import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildIco, readIco } from '../src/lib/ico.js';
import { buildManifest, buildHtml, textToSvg, wrapSvg, escapeXml, normaliseHex, normalisePath, fileNames, firstGraphemes } from '../src/lib/favicon.js';

// A minimal, well-formed PNG signature plus some filler bytes, different lengths per entry.
const fakePng = (len, fill) => { const b = new Uint8Array(len).fill(fill); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); return b; };

test('ICO writer: header and directory for three PNG entries', () => {
  const pngs = [{ size: 16, bytes: fakePng(100, 1) }, { size: 32, bytes: fakePng(250, 2) }, { size: 48, bytes: fakePng(400, 3) }];
  const ico = buildIco(pngs);
  const dv = new DataView(ico.buffer);
  // ICONDIR
  assert.equal(dv.getUint16(0, true), 0, 'reserved is 0');
  assert.equal(dv.getUint16(2, true), 1, 'type is 1 (icon)');
  assert.equal(dv.getUint16(4, true), 3, 'count is 3');
  // total length: 6 + 3 * 16 + PNG bytes
  assert.equal(ico.length, 6 + 48 + 100 + 250 + 400);
  const expected = [[16, 100, 54], [32, 250, 154], [48, 400, 404]];
  expected.forEach(([size, len, offset], i) => {
    const e = 6 + 16 * i;
    assert.equal(ico[e], size, `entry ${i} width`);
    assert.equal(ico[e + 1], size, `entry ${i} height`);
    assert.equal(ico[e + 2], 0, `entry ${i} colour count`);
    assert.equal(ico[e + 3], 0, `entry ${i} reserved`);
    assert.equal(dv.getUint16(e + 4, true), 1, `entry ${i} planes`);
    assert.equal(dv.getUint16(e + 6, true), 32, `entry ${i} bits per pixel`);
    assert.equal(dv.getUint32(e + 8, true), len, `entry ${i} byte size`);
    assert.equal(dv.getUint32(e + 12, true), offset, `entry ${i} offset`);
    // the PNG really is at that offset
    assert.deepEqual([...ico.subarray(offset, offset + 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.equal(ico[offset + len - 1], i + 1);
  });
  const parsed = readIco(ico);
  assert.equal(parsed.count, 3);
  assert.deepEqual(parsed.entries.map((x) => x.width), [16, 32, 48]);
});

test('ICO writer: 256 is stored as 0, bad sizes are refused', () => {
  const ico = buildIco([{ size: 256, bytes: fakePng(20, 0) }]);
  assert.equal(ico[6], 0);
  assert.equal(readIco(ico).entries[0].width, 256);
  assert.throws(() => buildIco([]), /No images/);
  assert.throws(() => buildIco([{ size: 300, bytes: fakePng(10, 0) }]), /between 1 and 256/);
});

test('web app manifest has the names, colours and three icons', () => {
  const m = JSON.parse(buildManifest({ name: 'Acme Tools', shortName: 'Acme', themeColor: '#C2410C', backgroundColor: 'fff' , path: 'static/icons' }));
  assert.equal(m.name, 'Acme Tools');
  assert.equal(m.short_name, 'Acme');
  assert.equal(m.theme_color, '#c2410c');
  assert.equal(m.background_color, '#ffffff', 'invalid colours fall back to white');
  assert.equal(m.display, 'standalone');
  assert.deepEqual(m.icons, [
    { src: '/static/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/static/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/static/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ]);
  const d = JSON.parse(buildManifest({}));
  assert.equal(d.name, 'My website');
  assert.equal(d.short_name, 'My website');
  assert.equal(d.icons[0].src, '/icon-192.png');
});

test('HTML snippet with an SVG favicon', () => {
  const html = buildHtml({ hasSvg: true, themeColor: '#123456' });
  assert.equal(html, [
    '<link rel="icon" href="/favicon.ico" sizes="32x32">',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    '<meta name="theme-color" content="#123456">',
  ].join('\n'));
});

test('HTML snippet without an SVG links the PNG favicons, and paths are tidied', () => {
  const html = buildHtml({ hasSvg: false, themeColor: 'nope', path: 'assets' });
  assert.match(html, /href="\/assets\/favicon-32x32\.png" type="image\/png" sizes="32x32"/);
  assert.match(html, /href="\/assets\/favicon-16x16\.png" type="image\/png" sizes="16x16"/);
  assert.doesNotMatch(html, /favicon\.svg/);
  assert.match(html, /content="#ffffff"/);
  assert.equal(normalisePath(''), '/');
  assert.equal(normalisePath('/a//b'), '/a/b/');
  assert.equal(normalisePath('https://cdn.example.com/i'), 'https://cdn.example.com/i/');
});

test('file list follows whether there is an SVG', () => {
  assert.deepEqual(fileNames({ hasSvg: true }), ['favicon.ico', 'favicon.svg', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'site.webmanifest']);
  assert.ok(!fileNames({ hasSvg: false }).includes('favicon.svg'));
});

test('text to SVG escapes special characters', () => {
  const svg = textToSvg({ text: '<&>', fontFamily: '"Trebuchet MS", sans-serif', color: '#fff', background: '#000', shape: 'circle' });
  assert.match(svg, />&lt;&amp;&gt;<\/text>/);
  assert.match(svg, /font-family="&quot;Trebuchet MS&quot;, sans-serif"/);
  assert.match(svg, /fill="#ffffff"/);
  assert.match(svg, /<circle cx="50" cy="50" r="50" fill="#000000"\/>/);
  assert.doesNotMatch(svg, /<&>/);
  const quote = textToSvg({ text: `"'`, color: 'red" onload="x' });
  assert.match(quote, />&quot;&apos;<\/text>/);
  assert.doesNotMatch(quote, /onload/, 'colours that are not hex are replaced');
  assert.doesNotMatch(quote, /<rect|<circle/, 'no background when none is set');
  assert.match(textToSvg({ text: 'A', background: '#abc', shape: 'rounded', radius: 0.25 }), /rx="25" fill="#aabbcc"/);
  assert.equal(escapeXml(`a<b>&"'`), 'a&lt;b&gt;&amp;&quot;&apos;');
});

test('wrapped SVG keeps the original as a data URL and clips non-square shapes', () => {
  const svg = wrapSvg({ dataUrl: 'data:image/svg+xml;base64,AAA=', background: '#ff0000', shape: 'circle', box: { x: 10, y: 10, w: 80, h: 80 } });
  assert.match(svg, /<clipPath id="c"><circle/);
  assert.match(svg, /<image clip-path="url\(#c\)" x="10" y="10" width="80" height="80"/);
  assert.match(svg, /href="data:image\/svg\+xml;base64,AAA="/);
});

test('helpers: colours and characters', () => {
  assert.equal(normaliseHex('#ABC'), '#aabbcc');
  assert.equal(normaliseHex('blue', '#000000'), '#000000');
  assert.equal(firstGraphemes('ABCD', 3), 'ABC');
  assert.equal(firstGraphemes('👍🏽x', 1), '👍🏽');
  assert.equal(firstGraphemes('é', 1), 'é');
});
