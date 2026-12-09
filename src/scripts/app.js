// The favicon generator. Everything happens in this browser tab: the source is drawn onto canvases at each
// size, encoded as PNG, packed into .ico and .zip files in memory, and offered as downloads. Nothing is
// uploaded and nothing is fetched.
import { zipSync } from 'fflate';
import { buildIco } from '../lib/ico.js';
import { PNG_FILES, ICO_SIZES, fileNames, buildManifest, buildHtml, textToSvg, wrapSvg, firstGraphemes, normaliseHex } from '../lib/favicon.js';

const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
// The example shown until someone chooses an image. Built in, so there is no request for it.
const SAMPLE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 4 58 19v26L32 60 6 45V19z" fill="#c2410c"/><path d="M32 17 45 24.5v15L32 47l-13-7.5v-15z" fill="#fff"/><circle cx="32" cy="32" r="6" fill="#17171a"/></svg>';

const root = document.querySelector('[data-gen]');
if (root) init(root);

function init(root) {
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const statusEl = $('[data-status]');
  const fileInput = $('#file');
  const drop = $('[data-drop]');
  const chosen = $('[data-chosen]');
  const measure = document.createElement('canvas').getContext('2d');

  const S = {
    source: root.dataset.start || 'image', image: null,
    text: 'A', font: $('#font').value, bold: true, textColor: '#ffffff', emoji: '🚀',
    bgOn: false, bg: '#c2410c', shape: 'rounded', radius: 0.2, padding: 0.08, mpad: 0.1, fit: 'contain', icoExtra: [],
    name: 'My website', shortName: 'Website', themeColor: '#ffffff', bgColor: '#ffffff', path: '/',
  };
  const touched = new Set();
  let out = null; // { files: Map(name -> Blob), hasSvg, html }
  let previewUrls = [];
  let gen = 0;
  let timer = 0;

  // ---------- status ----------
  function setStatus(msg, kind = '') {
    statusEl.textContent = msg;
    if (kind) statusEl.dataset.kind = kind; else delete statusEl.dataset.kind;
  }

  // ---------- tabs ----------
  const tabs = $$('[data-tab]');
  function selectTab(id, focus = false) {
    S.source = id;
    for (const t of tabs) {
      const on = t.dataset.tab === id;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    }
    for (const p of $$('[data-panel]')) p.hidden = p.dataset.panel !== id;
    if (!touched.has('bgOn')) setBgOn(id === 'text');
    schedule(0);
  }
  for (const t of tabs) {
    t.addEventListener('click', () => selectTab(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(t);
      const j = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      selectTab(tabs[j].dataset.tab, true);
    });
  }

  // ---------- options ----------
  function setBgOn(on) {
    S.bgOn = on;
    $('#bg-on').checked = on;
    followColours();
  }
  // Until someone sets them, the manifest theme colour follows the icon background.
  function followColours() {
    if (!touched.has('themeColor')) { S.themeColor = S.bgOn ? S.bg : '#ffffff'; $('#m-theme').value = S.themeColor; }
  }
  function showShapeFields() {
    for (const el of $$('[data-when-shape]')) el.hidden = el.dataset.whenShape !== S.shape;
  }
  function onOption(el, e) {
    const key = el.dataset.opt;
    touched.add(key);
    switch (key) {
      case 'text': {
        const v = firstGraphemes(el.value, 3);
        if (v !== el.value && !e?.isComposing) el.value = v;
        S.text = v;
        break;
      }
      case 'emoji': {
        if (e?.isComposing) return;
        // Keep the newest emoji typed or pasted, so replacing one is easy.
        const parts = graphemes(el.value.trim());
        S.emoji = parts.length ? parts[parts.length - 1] : '';
        if (el.value !== S.emoji) el.value = S.emoji;
        setStatus('');
        break;
      }
      case 'font': S.font = el.value; break;
      case 'bold': S.bold = el.checked; break;
      case 'textColor': S.textColor = normaliseHex(el.value, '#ffffff'); break;
      case 'bgOn': S.bgOn = el.checked; followColours(); break;
      // Picking a colour turns the background on.
      case 'bg': S.bg = normaliseHex(el.value, '#ffffff'); touched.add('bgOn'); if (!S.bgOn) setBgOn(true); else followColours(); break;
      case 'shape': if (el.checked) S.shape = el.value; showShapeFields(); break;
      case 'radius': S.radius = +el.value / 100; break;
      case 'padding': S.padding = +el.value / 100; break;
      case 'mpad': S.mpad = +el.value / 100; break;
      case 'fit': S.fit = el.value; break;
      case 'icoExtra': S.icoExtra = $$('[data-opt=icoExtra]').filter((c) => c.checked).map((c) => +c.value); break;
      case 'name': S.name = el.value; if (!touched.has('shortName')) { S.shortName = el.value.trim().slice(0, 12); $('#m-short').value = S.shortName; } break;
      case 'shortName': S.shortName = el.value; break;
      case 'themeColor': S.themeColor = normaliseHex(el.value); break;
      case 'bgColor': S.bgColor = normaliseHex(el.value); break;
      case 'path': S.path = el.value; break;
    }
    const o = root.querySelector(`[data-out="${el.id}"]`);
    if (o) o.textContent = `${el.value}%`;
    if (key === 'name' || key === 'shortName') updateNames();
    schedule();
  }
  root.addEventListener('input', (e) => { const el = e.target.closest('[data-opt]'); if (el) onOption(el, e); });
  root.addEventListener('change', (e) => { const el = e.target.closest('[data-opt]'); if (el && (el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT')) onOption(el, e); });

  for (const b of $$('[data-emoji]')) b.addEventListener('click', () => {
    const input = $('#emoji');
    input.value = b.dataset.emoji;
    onOption(input);
    setStatus(`${b.getAttribute('aria-label')} chosen.`);
  });

  function updateNames() {
    for (const el of $$('[data-pv-name]')) el.textContent = S.name.trim() || 'My website';
    for (const el of $$('[data-pv-short]')) el.textContent = S.shortName.trim() || S.name.trim().slice(0, 12) || 'Website';
  }

  function graphemes(s) {
    if (Intl.Segmenter) return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment);
    return Array.from(s);
  }

  // ---------- image source ----------
  async function svgSource(text, name, sample = false) {
    // Firefox cannot draw an SVG without width and height onto a canvas, so the copy used for drawing gets
    // them from the viewBox. The original text is kept unchanged for favicon.svg.
    const tag = (text.match(/<svg\b[^>]*>/i) || [''])[0];
    const attr = (n) => { const m = tag.match(new RegExp(`\\s${n}\\s*=\\s*["']\\s*([\\d.]+)(px)?\\s*["']`, 'i')); return m ? +m[1] : 0; };
    const vb = tag.match(/viewBox\s*=\s*["']\s*[-\d.e]+[\s,]+[-\d.e]+[\s,]+([\d.e]+)[\s,]+([\d.e]+)\s*["']/i);
    let w = attr('width'), h = attr('height');
    if (!(w > 0 && h > 0) && vb) { w = +vb[1]; h = +vb[2]; }
    if (!(w > 0 && h > 0)) { w = 512; h = 512; }
    let drawText = text;
    if (tag && !(attr('width') && attr('height'))) {
      const k = 1024 / Math.max(w, h);
      const fixed = tag.replace(/\s(width|height)\s*=\s*(["'])[^"']*\2/gi, '').replace(/^<svg\b/i, `<svg width="${Math.round(w * k)}" height="${Math.round(h * k)}"`);
      drawText = text.replace(tag, fixed);
    }
    const url = URL.createObjectURL(new Blob([drawText], { type: 'image/svg+xml' }));
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    try { await img.decode(); } catch { URL.revokeObjectURL(url); throw new Error('That SVG could not be read. Check that it opens in a browser on its own.'); }
    return { kind: 'svg', el: img, url, w, h, text, name, sample };
  }

  // A raster image is halved step by step down to small sizes once, so every icon is drawn from a copy no
  // more than twice its size. That keeps 16 and 32 pixel icons sharp instead of grainy.
  function rasterSource(bmp, name) {
    const levels = [bmp];
    let cur = bmp, w = bmp.width, h = bmp.height;
    while (Math.max(w, h) > 24) {
      w = Math.max(1, Math.round(w / 2)); h = Math.max(1, Math.round(h / 2));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const x = c.getContext('2d');
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(cur, 0, 0, w, h);
      levels.push(c);
      cur = c;
    }
    return { kind: 'raster', levels, w: bmp.width, h: bmp.height, name };
  }
  function pickLevel(levels, dw, dh) {
    let best = levels[0];
    for (const l of levels) { if (l.width >= dw && l.height >= dh) best = l; else break; }
    return best;
  }

  function dropImage() {
    if (S.image?.url) URL.revokeObjectURL(S.image.url);
    if (S.image?.levels?.[0]?.close) S.image.levels[0].close();
    S.image = null;
  }

  async function loadFile(file) {
    const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
    const looksImage = isSvg || file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(file.name);
    if (!looksImage) { setStatus('That file is not an image. Choose a PNG, JPG, WebP or SVG file.', 'error'); return; }
    if (/\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type)) { setStatus('HEIC photos cannot be read here. Convert it to JPG or PNG first, for example with Image Tools.', 'error'); return; }
    setStatus(`Reading ${file.name}…`, 'busy');
    let next;
    try {
      if (isSvg) next = await svgSource(await file.text(), file.name);
      else next = rasterSource(await createImageBitmap(file), file.name);
    } catch (err) {
      setStatus(err?.message?.startsWith('That') ? err.message : `${file.name} could not be read as an image. Try a PNG, JPG, WebP or SVG file.`, 'error');
      return;
    }
    dropImage();
    S.image = next;
    const dims = isSvg ? 'SVG, scales to any size' : `${next.w} × ${next.h} pixels`;
    chosen.textContent = `${file.name} (${dims})`;
    if (S.source !== 'image') selectTab('image');
    if (!isSvg && Math.min(next.w, next.h) < 512) setStatus(`Loaded ${file.name}. It is ${next.w} × ${next.h} pixels, so the 512 pixel icons will look soft. A square image of 512 pixels or more works best.`, 'warn');
    else setStatus(`Loaded ${file.name}.`);
    schedule(0);
  }

  fileInput.addEventListener('change', () => { const f = fileInput.files?.[0]; if (f) loadFile(f); fileInput.value = ''; });
  let depth = 0;
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  document.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; drop.classList.add('is-over'); });
  document.addEventListener('dragleave', (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) drop.classList.remove('is-over'); });
  document.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; drop.classList.remove('is-over');
    const f = e.dataTransfer.files?.[0];
    if (f) loadFile(f);
  });
  document.addEventListener('paste', (e) => {
    const f = [...(e.clipboardData?.files || [])][0];
    if (f && !e.target.closest?.('input, textarea')) { e.preventDefault(); loadFile(f); }
  });

  // ---------- drawing ----------
  function textOf() { return S.source === 'emoji' ? S.emoji : S.text; }
  function fontOf() {
    return S.source === 'emoji' ? { family: EMOJI_FONT, weight: 400 } : { family: S.font, weight: S.bold ? 700 : 400 };
  }
  // Places text so its drawn shape (not its line box) is centred and fills the inner square.
  function layoutText(text, size, inner) {
    const { family, weight } = fontOf();
    measure.font = `${weight} 100px ${family}`;
    const m = measure.measureText(text);
    const l = m.actualBoundingBoxLeft || 0, r = m.actualBoundingBoxRight || m.width, a = m.actualBoundingBoxAscent || 70, d = m.actualBoundingBoxDescent || 0;
    const w = Math.max(1, l + r), h = Math.max(1, a + d);
    const s = Math.min(inner / w, inner / h);
    const fontSize = 100 * s;
    return { fontSize, x: size / 2 - ((r - l) / 2) * s, y: size / 2 + ((a - d) / 2) * s, font: `${weight} ${fontSize}px ${family}`, family, weight };
  }
  function shapePath(ctx, size) {
    ctx.beginPath();
    if (S.shape === 'circle') ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    else if (S.shape === 'rounded' && S.radius > 0) ctx.roundRect(0, 0, size, size, size * S.radius);
    else ctx.rect(0, 0, size, size);
  }
  // kind: 'standard' (shape and background as chosen), 'apple' (square, solid) or 'maskable' (square, solid,
  // content inside the 80% safe zone).
  function draw(size, kind) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const solid = kind !== 'standard';
    const fill = S.bgOn ? S.bg : solid ? S.bgColor : null;
    ctx.save();
    if (solid) { ctx.fillStyle = fill; ctx.fillRect(0, 0, size, size); }
    else {
      shapePath(ctx, size);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (S.shape !== 'square') ctx.clip();
    }
    const inner = kind === 'maskable' ? size * 0.8 * (1 - 2 * S.mpad) : size * (1 - 2 * S.padding);
    drawContent(ctx, size, inner);
    ctx.restore();
    return c;
  }
  function drawContent(ctx, size, inner) {
    if (S.source === 'image') {
      const im = S.image;
      if (!im) return;
      const cover = S.fit === 'cover';
      const sc = cover ? inner / Math.min(im.w, im.h) : inner / Math.max(im.w, im.h);
      const dw = im.w * sc, dh = im.h * sc;
      ctx.save();
      if (cover) { const o = (size - inner) / 2; ctx.beginPath(); ctx.rect(o, o, inner, inner); ctx.clip(); }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im.kind === 'svg' ? im.el : pickLevel(im.levels, dw, dh), (size - dw) / 2, (size - dh) / 2, dw, dh);
      ctx.restore();
      return;
    }
    const t = textOf();
    if (!t) return;
    const L = layoutText(t, size, inner);
    ctx.font = L.font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = S.source === 'emoji' ? '#000000' : S.textColor;
    ctx.fillText(t, L.x, L.y);
  }

  function base64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function buildSvg() {
    const background = S.bgOn ? S.bg : null;
    const inner = 100 * (1 - 2 * S.padding);
    if (S.source === 'image') {
      const im = S.image;
      if (!im || im.kind !== 'svg') return null;
      if (!background && S.padding === 0 && S.shape === 'square' && S.fit === 'contain') return im.text;
      const o = (100 - inner) / 2;
      return wrapSvg({ dataUrl: `data:image/svg+xml;base64,${base64Utf8(im.text)}`, background, shape: S.shape, radius: S.radius, fit: S.fit, box: { x: o, y: o, w: inner, h: inner } });
    }
    const t = textOf();
    if (!t) return null;
    const L = layoutText(t, 100, inner);
    return textToSvg({ text: t, fontFamily: L.family, bold: L.weight === 700, color: S.source === 'emoji' ? '#000000' : S.textColor, background, shape: S.shape, radius: S.radius, fontSize: L.fontSize, x: L.x, y: L.y });
  }

  // ---------- output ----------
  const toPng = (canvas) => new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('The browser could not make a PNG.'))), 'image/png'));
  const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer());

  function ready() {
    if (S.source === 'image') return !!S.image;
    return !!textOf();
  }

  function schedule(delay = 90) {
    clearTimeout(timer);
    timer = setTimeout(() => { generate().catch((err) => setStatus(`Something went wrong while drawing the icons: ${err.message}`, 'error')); }, delay);
  }

  async function generate() {
    const my = ++gen;
    if (!ready()) {
      out = null;
      setButtons(false);
      $('[data-files]').innerHTML = '';
      setStatus(S.source === 'image' ? 'Choose an image to start.' : S.source === 'text' ? 'Type at least one character.' : 'Type, paste or pick an emoji.');
      return;
    }
    const files = new Map();
    const pngs = {};
    for (const f of PNG_FILES) {
      pngs[f.name] = await toPng(draw(f.size, f.kind));
      if (my !== gen) return;
    }
    const icoSizes = [...new Set([...ICO_SIZES, ...S.icoExtra])].sort((a, b) => a - b);
    const entries = [];
    for (const size of icoSizes) {
      const blob = size === 16 ? pngs['favicon-16x16.png'] : size === 32 ? pngs['favicon-32x32.png'] : await toPng(draw(size, 'standard'));
      entries.push({ size, bytes: await bytesOf(blob) });
      if (my !== gen) return;
    }
    const svg = buildSvg();
    const hasSvg = !!svg;
    const manifest = buildManifest({ name: S.name, shortName: S.shortName, themeColor: S.themeColor, backgroundColor: S.bgColor, path: S.path });
    const html = buildHtml({ hasSvg, themeColor: S.themeColor, path: S.path });
    for (const name of fileNames({ hasSvg })) {
      if (name === 'favicon.ico') files.set(name, new Blob([buildIco(entries)], { type: 'image/x-icon' }));
      else if (name === 'favicon.svg') files.set(name, new Blob([svg], { type: 'image/svg+xml' }));
      else if (name === 'site.webmanifest') files.set(name, new Blob([manifest], { type: 'application/manifest+json' }));
      else files.set(name, pngs[name]);
    }
    if (my !== gen) return;
    out = { files, hasSvg, html, icoSizes };
    render();
  }

  function render() {
    for (const u of previewUrls) URL.revokeObjectURL(u);
    previewUrls = [];
    const url = (blob) => { const u = URL.createObjectURL(blob); previewUrls.push(u); return u; };
    const f = out.files;
    const src = { 16: url(f.get('favicon-16x16.png')), 32: url(f.get('favicon-32x32.png')), 180: url(f.get('apple-touch-icon.png')), mask: url(f.get('icon-maskable-512.png')) };
    for (const img of $$('[data-pv]')) img.src = src[img.dataset.pv];
    const desc = {
      'favicon.ico': `${out.icoSizes.join(', ')} px`, 'favicon.svg': 'any size', 'favicon-16x16.png': '16 × 16', 'favicon-32x32.png': '32 × 32',
      'apple-touch-icon.png': '180 × 180', 'icon-192.png': '192 × 192', 'icon-512.png': '512 × 512', 'icon-maskable-512.png': '512 × 512, maskable', 'site.webmanifest': 'web app manifest',
    };
    const list = $('[data-files]');
    list.innerHTML = '';
    for (const [name, blob] of f) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = url(blob);
      a.download = name;
      a.textContent = name;
      const small = document.createElement('small');
      small.textContent = `${desc[name]} · ${formatBytes(blob.size)}`;
      li.append(a, small);
      list.append(li);
    }
    $('[data-html]').textContent = out.html;
    setButtons(true);
    // Clear "working" and "nothing to draw" messages; keep warnings and confirmations.
    if (statusEl.dataset.kind === 'busy' || /^(Choose an image|Type)/.test(statusEl.textContent)) setStatus('');
  }

  function setButtons(on) {
    for (const b of $$('[data-act=zip], [data-act=ico], [data-act=copy]')) b.disabled = !on;
  }
  function formatBytes(n) { return n < 1024 ? `${n} bytes` : `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`; }
  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  $('[data-act=zip]').addEventListener('click', async () => {
    if (!out) return;
    const entries = {};
    for (const [name, blob] of out.files) entries[name] = [await bytesOf(blob), { level: /\.(png|ico)$/.test(name) ? 0 : 6 }];
    save(new Blob([zipSync(entries)], { type: 'application/zip' }), 'favicons.zip');
    setStatus(`favicons.zip saved with ${out.files.size} files. Put them in your site's ${normalisePathLabel()} folder and paste the HTML below into <head>.`);
  });
  $('[data-act=ico]').addEventListener('click', () => {
    if (!out) return;
    save(out.files.get('favicon.ico'), 'favicon.ico');
    setStatus(`favicon.ico saved with ${out.icoSizes.length} sizes: ${out.icoSizes.join(', ')} pixels.`);
  });
  $('[data-act=copy]').addEventListener('click', async () => {
    if (!out) return;
    try { await navigator.clipboard.writeText(out.html); setStatus('HTML copied. Paste it into the <head> of your pages.'); }
    catch {
      const sel = getSelection(); const r = document.createRange(); r.selectNodeContents($('[data-html]')); sel.removeAllRanges(); sel.addRange(r);
      setStatus('Copying was blocked, so the HTML is selected. Press Ctrl+C (or Command+C) to copy it.');
    }
  });
  function normalisePathLabel() { const p = S.path.trim(); return !p || p === '/' ? 'root' : p; }

  // ---------- start ----------
  showShapeFields();
  updateNames();
  setBgOn(S.source === 'text');
  svgSource(SAMPLE_SVG, 'example-logo.svg', true).then((im) => { if (!S.image) S.image = im; schedule(0); }).catch(() => schedule(0));
}
