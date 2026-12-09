// /llms.txt: a plain summary for AI search and answer engines.
import { SITE, TOOL_PAGES } from '../data/site.js';

export function GET() {
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.name} (${SITE.origin}) is a free, open-source favicon generator that runs entirely in the browser. From one image (PNG, JPG, WebP or SVG), one to three characters of text, or an emoji, it makes favicon.ico (16, 32 and 48 pixels), favicon.svg, favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png (180 pixels), icon-192.png, icon-512.png, a maskable 512 pixel icon, site.webmanifest and the HTML tags to paste, with live previews of browser tabs, bookmarks and phone home screens. Nothing is uploaded.`,
    '',
    'Key facts:',
    `- Price: free, no sign-up. Licence: MIT. Source: ${SITE.repo}`,
    '- Privacy: icons are drawn and zipped on the device; the page may only connect to its own origin, and makes no requests while you work.',
    `- Made by ${SITE.author} (${SITE.authorUrl}).`,
    '',
    '## Pages',
    '',
    ...TOOL_PAGES.map((p) => `- [${p.h1}](${SITE.origin}/${p.slug ? p.slug + '/' : ''}): ${p.description}`),
    `- [Favicon sizes guide](${SITE.origin}/favicon-sizes/): which favicon files a website needs in 2026, and the HTML to use.`,
    '',
    '## Related',
    '',
    `- [Image Tools](${SITE.imageTools}/): compress, resize and convert images in the browser, by the same author.`,
    `- [More free tools](${SITE.hub})`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
