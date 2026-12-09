// Site facts and the text for each page. The generator is the same on every tool page;
// `focus` decides which source tab is open first and what the intro talks about.

export const SITE = {
  name: 'Favicon Generator',
  origin: 'https://favicon.vivekbhange.tech',
  repo: 'https://github.com/vivekbhange/favicon-generator',
  author: 'Vivek Bhange',
  authorUrl: 'https://vivekbhange.tech',
  hub: 'https://vivekbhange.tech/tools/',
  imageTools: 'https://img.vivekbhange.tech',
  updated: '2026-12-09',
};

const PRIVATE = {
  q: 'Is my image uploaded anywhere?',
  a: 'No. Every icon is drawn by your browser on your device, and the zip file is made there too. The page is not allowed to connect to any other site, and nothing you choose or type is sent to this one.',
};
const FILES = {
  q: 'Which files do I get?',
  a: 'favicon.ico (16, 32 and 48 pixels in one file), favicon.svg when the source is an SVG, text or an emoji, favicon-16x16.png and favicon-32x32.png, apple-touch-icon.png (180 pixels, solid background), icon-192.png and icon-512.png for Android and installed web apps, icon-maskable-512.png, site.webmanifest, and the HTML tags to paste into your page.',
};
const INSTALL = {
  q: 'Where do I put the files?',
  a: 'Put them in the root folder of your website, so that /favicon.ico works, and paste the HTML tags into the <head> of every page. If you keep them in another folder, type that folder into the Icon folder box and the HTML and manifest will point there.',
};
const FREE = { q: 'Is it free?', a: 'Yes. No sign-up, no watermark, no limits and no ads. It is open source under the MIT licence.' };
const SMALL = {
  q: 'Why does my logo look blurry at 16 pixels?',
  a: 'A 16 by 16 icon has 256 pixels, so fine detail and thin lines disappear. Check the pixel zoom under the previews. If it is hard to read, try less padding, a simpler mark such as your first letter, or bolder text.',
};

export const TOOL_PAGES = [
  {
    slug: '', focus: 'image',
    title: 'Favicon Generator: ICO, SVG, Apple and Android Icons',
    description: 'Make a complete favicon set from an image, text or emoji: favicon.ico, SVG, apple-touch-icon, Android and maskable icons, manifest and HTML. Free; nothing uploaded.',
    h1: 'Favicon generator',
    sub: 'One image, text or emoji in; every favicon a modern website needs out, made in your browser.',
    lede: 'Choose a logo, type a few letters or pick an emoji. You see it in browser tabs, bookmarks and phone home screens straight away, then download favicon.ico, favicon.svg, the Apple and Android icons, the web app manifest and the HTML to paste, all in one zip.',
    steps: ['Choose an image, type up to three characters, or pick an emoji.', 'Set the background, shape and padding, and check the previews and the 16 pixel zoom.', 'Download the zip, put the files in your site\'s root folder and paste the HTML into <head>.'],
    faq: [PRIVATE, FILES, INSTALL, SMALL, FREE],
  },
  {
    slug: 'favicon-from-image', focus: 'image', name: 'Favicon from image',
    title: 'Favicon From Image: PNG, JPG, WebP or SVG to Favicon',
    description: 'Turn a PNG, JPG, WebP or SVG logo into favicon.ico, apple-touch-icon, Android icons and a web manifest. Crisp small sizes. Free, and the image never leaves your device.',
    h1: 'Make a favicon from an image',
    sub: 'Drop in a PNG, JPG, WebP or SVG logo and get every favicon size, sharp even at 16 pixels.',
    lede: 'Drop in your logo and the generator scales it down in steps so small sizes stay sharp. An SVG logo also becomes favicon.svg, which stays crisp at every size and on every screen.',
    steps: ['Choose or drop a PNG, JPG, WebP or SVG image. A square image of 512 pixels or more works best.', 'Pick fit or fill, add a background or padding if you like, and check the 16 and 32 pixel zoom.', 'Download the zip and paste the HTML tags into your page.'],
    faq: [
      { q: 'What size should my image be?', a: 'Square and at least 512 by 512 pixels, because that is the biggest icon in the set. Smaller images work but look soft on the large app icons. An SVG is best of all, as it has no fixed size.' },
      { q: 'My logo is not square. What happens?', a: 'Choose Fit to show the whole logo with space around it, or Fill to crop it to a square from the centre. You can add a background colour to fill the space.' },
      PRIVATE, FILES, SMALL,
    ],
  },
  {
    slug: 'favicon-from-text', focus: 'text', name: 'Favicon from text',
    title: 'Favicon From Text: Letter or Initials Favicon Maker',
    description: 'Make a favicon from one to three letters: choose the font, colours and shape, and download ICO, SVG, PNG, Apple and Android icons. Free and private.',
    h1: 'Make a favicon from text',
    sub: 'Type a letter or your initials, choose a font and colours, and get a sharp favicon set with a real SVG.',
    lede: 'A letter or two on a coloured square is the clearest icon at small sizes. Type up to three characters, choose a font, colours and a square, rounded or round shape. You also get favicon.svg with the text in it, so it stays sharp at every size.',
    steps: ['Type one to three characters.', 'Choose the font, bold, text colour, background colour and shape.', 'Download the zip and paste the HTML tags into your page.'],
    faq: [
      { q: 'Which fonts can I use?', a: 'Fonts that come with most computers: system sans-serif, serif, monospace, rounded, Arial, Verdana, Georgia and others. The PNG and ICO files look exactly like the preview. The SVG names the same font, so a visitor without it sees a close match.' },
      { q: 'How many characters fit?', a: 'Up to three, but one or two read best at 16 pixels. The text is scaled to fill the space inside the padding.' },
      PRIVATE, FILES, FREE,
    ],
  },
  {
    slug: 'emoji-favicon', focus: 'emoji', name: 'Emoji favicon',
    title: 'Emoji Favicon Generator: Any Emoji as a Favicon',
    description: 'Turn any emoji into a favicon: ICO, SVG, PNG, apple-touch-icon and Android icons with a web manifest. Pick or paste an emoji. Free; nothing uploaded.',
    h1: 'Make an emoji favicon',
    sub: 'Pick or paste any emoji and get a complete favicon set in seconds.',
    lede: 'An emoji is a quick, friendly favicon for a side project, a demo or a personal site. Pick one or paste your own, add a background if you like, and download every size.',
    steps: ['Pick an emoji from the list, or type or paste any emoji.', 'Add a background colour and shape if you like, and set the padding.', 'Download the zip and paste the HTML tags into your page.'],
    faq: [
      { q: 'Why does the emoji look different on another computer?', a: 'Each system draws emoji in its own style: Windows, macOS and iOS, Android and Linux all differ. The PNG and ICO files keep the look you see here. The SVG favicon holds the emoji as text, so each visitor\'s system draws it in its own style.' },
      { q: 'Can I use any emoji?', a: 'Yes, any single emoji, including skin tones, flags and combined emoji such as families. If your system cannot draw one, it shows as an empty box, so choose another.' },
      PRIVATE, FILES, FREE,
    ],
  },
  {
    slug: 'ico-converter', focus: 'ico', name: 'ICO converter',
    title: 'PNG to ICO Converter: JPG or PNG to favicon.ico',
    description: 'Convert a PNG, JPG, WebP or SVG image to a multi-size favicon.ico (16, 32 and 48 pixels, plus 64 to 256 if you want). Free, in your browser, nothing uploaded.',
    h1: 'Convert PNG or JPG to ICO',
    sub: 'Turn any image into a multi-size .ico file for favicons and Windows.',
    lede: 'Choose an image and download favicon.ico with 16, 32 and 48 pixel sizes inside, the sizes browsers and Windows use. Add 64, 128 or 256 pixel sizes for desktop shortcuts. The full favicon set is there too if you need it.',
    steps: ['Choose or drop a PNG, JPG, WebP or SVG image.', 'Tick the sizes to put in the .ico file, and check the 16 and 32 pixel zoom.', 'Select Download favicon.ico.'],
    faq: [
      { q: 'What is inside the .ico file?', a: 'One PNG image for each size you tick, stored in the standard icon format. PNG entries keep full colour and transparency, and every current browser and Windows since Vista reads them.' },
      { q: 'Do I still need favicon.ico in 2026?', a: 'It is still worth having. Some tools, feed readers and older browsers ask for /favicon.ico directly, without reading your HTML. Modern browsers prefer an SVG favicon if you link one.' },
      PRIVATE, FREE,
    ],
  },
];
