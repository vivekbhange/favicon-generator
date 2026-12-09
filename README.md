# Favicon Generator

**A free favicon generator that runs entirely in your browser.**
Make a complete, modern favicon set from one image, a few letters or an emoji: favicon.ico, favicon.svg, the Apple and Android icons, a web app manifest and the HTML to paste. Your image never leaves your device.

**Live:** https://favicon.vivekbhange.tech

## What it does

- **Three sources:** an **image** (PNG, JPG, WebP or SVG; open, drop or paste), **text** (one to three characters, with font, bold, text colour, background and shape), or an **emoji** (pick one or paste any, drawn with your system's emoji font).
- **Style options:** background colour or transparent, square, rounded or circle shape, corner radius, padding, fit or fill for non-square images, and a separate safe-zone padding for the maskable icon.
- **Live previews at real sizes:** browser tabs (light and dark), a bookmarks bar, an iPhone home screen and an Android home screen, plus a pixel-level zoom of the 16 and 32 pixel icons so you can see whether they are readable, and the maskable icon with its 80% safe circle.
- **Output**, as one .zip or file by file:
  - `favicon.ico` with 16, 32 and 48 pixel PNG images inside (64, 128 and 256 optional), written by this project's own ICO writer
  - `favicon.svg` when the source is an SVG, text or an emoji (text becomes a real SVG `<text>` element)
  - `favicon-16x16.png`, `favicon-32x32.png`
  - `apple-touch-icon.png` (180 pixels, solid background)
  - `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`
  - `site.webmanifest` with the name, short name, theme colour and background colour you type
  - the `<link>` and `<meta>` tags to paste, with a copy button
- **Sharp small sizes:** raster images are halved step by step before the final resize, so 16 and 32 pixel icons are drawn from a copy no more than twice their size. SVG, text and emoji are drawn fresh at every size.

Pages: [favicon generator](https://favicon.vivekbhange.tech/), [favicon from image](https://favicon.vivekbhange.tech/favicon-from-image/), [favicon from text](https://favicon.vivekbhange.tech/favicon-from-text/), [emoji favicon](https://favicon.vivekbhange.tech/emoji-favicon/), [PNG to ICO converter](https://favicon.vivekbhange.tech/ico-converter/) and a [favicon sizes guide](https://favicon.vivekbhange.tech/favicon-sizes/).

## Privacy

- Everything happens in the browser tab: drawing, PNG encoding, the .ico file and the .zip file. Nothing is uploaded and nothing is fetched while you work.
- An uploaded SVG is drawn through an `<img>` from a Blob URL, never put into the page, so scripts inside an SVG cannot run.
- `public/_headers` sends a **Content-Security-Policy** that allows scripts only from this site, no inline scripts, and connections only to this site. Images may be `blob:` and `data:` URLs because the previews are made in memory.

## Run it locally

Requires Node 22.23.4 or newer (see `.nvmrc`).

```sh
npm install
npm run dev      # http://localhost:4480
npm test         # ICO writer, manifest, HTML snippet, SVG builder
npm run build    # static site in dist/
```

## How it works

| File | Job |
|---|---|
| `src/lib/ico.js` | Writes a .ico file with PNG entries (header, directory, images) and reads one back. |
| `src/lib/favicon.js` | File names, `site.webmanifest`, the HTML snippet, and the SVG favicons for text, emoji and wrapped SVG images. No DOM. |
| `src/scripts/app.js` | The generator: sources, drawing on canvas at each size, previews, downloads and the zip (fflate). |
| `src/components/Generator.astro` | The generator's markup: tabs, options, previews and downloads. |
| `src/data/site.js` | Text for each tool page. |
| `wrangler.jsonc` | Cloudflare Worker with static assets only: no worker script, no storage. |

## Deploy

Static site on Cloudflare Workers with static assets: `npm run build`, then `npx wrangler deploy`, which uploads `dist/` and applies `public/_headers`. Set `NODE_VERSION=22.23.4` in the build settings.

## Roadmap

- Dark-mode variant for the SVG favicon (a second colour used when the browser is dark)
- Crop and position control for photos
- Separate source images for small and large icons
- Check an existing site's favicons from its HTML

## Author

Built by [Vivek Bhange](https://vivekbhange.tech), Full-Stack AI Engineer.
See this project on my portfolio: https://vivekbhange.tech/projects/favicon-generator/
More open-source skill packs: https://vivekbhange.tech/projects/

## License

MIT. Built on Astro (MIT) and fflate (MIT). The Bricolage Grotesque font is under the SIL Open Font License 1.1.
