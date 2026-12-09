// Pure helpers shared by the browser app and the tests: file names, the web app manifest, the HTML to
// paste, and the SVG favicons. Nothing here touches the DOM.

export const ICO_SIZES = [16, 32, 48];
export const EXTRA_ICO_SIZES = [64, 128, 256];

/** The PNG files in the set, in the order they are listed. */
export const PNG_FILES = [
  { name: 'favicon-16x16.png', size: 16, kind: 'standard' },
  { name: 'favicon-32x32.png', size: 32, kind: 'standard' },
  { name: 'apple-touch-icon.png', size: 180, kind: 'apple' },
  { name: 'icon-192.png', size: 192, kind: 'standard' },
  { name: 'icon-512.png', size: 512, kind: 'standard' },
  { name: 'icon-maskable-512.png', size: 512, kind: 'maskable' },
];

/** Every file name in the download, given whether there is an SVG favicon. */
export function fileNames({ hasSvg }) {
  return ['favicon.ico', ...(hasSvg ? ['favicon.svg'] : []), ...PNG_FILES.map((f) => f.name), 'site.webmanifest'];
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
/** Returns a lower-case #rrggbb colour, or the fallback if the value is not a hex colour. */
export function normaliseHex(value, fallback = '#ffffff') {
  const v = String(value ?? '').trim();
  if (!HEX.test(v)) return fallback;
  const h = v.slice(1).toLowerCase();
  return '#' + (h.length === 3 ? h.split('').map((c) => c + c).join('') : h);
}

/** The folder the icons will live in on the user's site, as a path that starts and ends with "/". */
export function normalisePath(value) {
  let p = String(value ?? '').trim().replace(/\\/g, '/');
  if (!p) return '/';
  if (/^https?:\/\//i.test(p)) return p.endsWith('/') ? p : p + '/';
  if (!p.startsWith('/')) p = '/' + p;
  if (!p.endsWith('/')) p += '/';
  return p.replace(/\/{2,}/g, '/');
}

export function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
const escapeAttr = escapeXml;

/** site.webmanifest as formatted JSON. */
export function buildManifest({ name, shortName, themeColor, backgroundColor, path = '/', display = 'standalone' } = {}) {
  const dir = normalisePath(path);
  const full = String(name ?? '').trim() || 'My website';
  const short = String(shortName ?? '').trim() || full.slice(0, 12);
  return JSON.stringify({
    name: full,
    short_name: short,
    icons: [
      { src: `${dir}icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${dir}icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${dir}icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    theme_color: normaliseHex(themeColor, '#ffffff'),
    background_color: normaliseHex(backgroundColor, '#ffffff'),
    display,
  }, null, 2) + '\n';
}

/**
 * The tags to paste into <head>. With an SVG favicon, modern browsers use the SVG and older ones the .ico,
 * so the PNG favicons are not linked. Without one, the 32 and 16 pixel PNGs are linked as well.
 */
export function buildHtml({ hasSvg, themeColor, path = '/' } = {}) {
  const dir = escapeAttr(normalisePath(path));
  const lines = [`<link rel="icon" href="${dir}favicon.ico" sizes="32x32">`];
  if (hasSvg) lines.push(`<link rel="icon" href="${dir}favicon.svg" type="image/svg+xml">`);
  else lines.push(
    `<link rel="icon" href="${dir}favicon-32x32.png" type="image/png" sizes="32x32">`,
    `<link rel="icon" href="${dir}favicon-16x16.png" type="image/png" sizes="16x16">`,
  );
  lines.push(
    `<link rel="apple-touch-icon" href="${dir}apple-touch-icon.png">`,
    `<link rel="manifest" href="${dir}site.webmanifest">`,
    `<meta name="theme-color" content="${normaliseHex(themeColor, '#ffffff')}">`,
  );
  return lines.join('\n');
}

const num = (n) => String(Math.round(n * 100) / 100);

/** The background shape in a 100 by 100 box, or '' for none. */
export function shapeSvg({ background, shape = 'square', radius = 0.2 }) {
  if (!background) return '';
  const fill = normaliseHex(background, '#ffffff');
  if (shape === 'circle') return `<circle cx="50" cy="50" r="50" fill="${fill}"/>`;
  const rx = shape === 'rounded' ? num(Math.min(0.5, Math.max(0, radius)) * 100) : '0';
  return rx === '0' ? `<rect width="100" height="100" fill="${fill}"/>` : `<rect width="100" height="100" rx="${rx}" fill="${fill}"/>`;
}

/**
 * A real SVG favicon with the text in it, in a 100 by 100 box. fontSize, x and y place the text's
 * alphabetic baseline; the browser app measures them so the SVG matches the PNGs.
 */
export function textToSvg({ text, fontFamily = 'system-ui, sans-serif', bold = true, color = '#000000', background = null, shape = 'square', radius = 0.2, fontSize = 60, x = 50, y = 70 }) {
  const t = escapeXml(text ?? '');
  const parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
    shapeSvg({ background, shape, radius }),
    `<text x="${num(x)}" y="${num(y)}" font-family="${escapeAttr(fontFamily)}" font-size="${num(fontSize)}" font-weight="${bold ? 700 : 400}" fill="${normaliseHex(color, '#000000')}">${t}</text>`,
    '</svg>',
  ];
  return parts.filter(Boolean).join('') + '\n';
}

/**
 * An SVG favicon that places an SVG image (as a data: URL, so the original is kept exactly) on an optional
 * background, inside the padding. box is { x, y, w, h } in the 100 by 100 box. Non-square shapes clip it.
 * fit 'contain' shows the whole image; 'cover' fills the box and crops the overflow.
 */
export function wrapSvg({ dataUrl, background = null, shape = 'square', radius = 0.2, fit = 'contain', box = { x: 0, y: 0, w: 100, h: 100 } }) {
  const clip = shape === 'circle' ? '<clipPath id="c"><circle cx="50" cy="50" r="50"/></clipPath>'
    : shape === 'rounded' ? `<clipPath id="c"><rect width="100" height="100" rx="${num(Math.min(0.5, Math.max(0, radius)) * 100)}"/></clipPath>` : '';
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
    clip ? `<defs>${clip}</defs>` : '',
    shapeSvg({ background, shape, radius }),
    `<image${clip ? ' clip-path="url(#c)"' : ''} x="${num(box.x)}" y="${num(box.y)}" width="${num(box.w)}" height="${num(box.h)}" preserveAspectRatio="xMidYMid ${fit === 'cover' ? 'slice' : 'meet'}" href="${escapeAttr(dataUrl)}"/>`,
    '</svg>',
  ].filter(Boolean).join('') + '\n';
}

/** First n user-perceived characters (so an emoji or a letter with an accent counts as one). */
export function firstGraphemes(s, n) {
  const str = String(s ?? '');
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const out = [];
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(str)) {
      if (out.length >= n) break;
      out.push(segment);
    }
    return out.join('');
  }
  return Array.from(str).slice(0, n).join('');
}
