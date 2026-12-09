// Writes a .ico file whose images are PNGs. PNG entries are read by every current browser and by
// Windows Vista and later, and keep full colour and transparency.
// images: [{ size, bytes }] where bytes is a PNG and size is its width (= height), 1 to 256.
//
// Layout (all numbers little-endian):
//   ICONDIR       6 bytes: reserved (0), type (1 = icon), image count
//   ICONDIRENTRY 16 bytes per image: width, height (0 means 256), colour count (0), reserved (0),
//                colour planes (1), bits per pixel (32), size of the PNG in bytes, offset of the PNG
//   then the PNGs, one after another, in the same order as the entries.

export function buildIco(images) {
  if (!images || !images.length) throw new Error('No images for the icon.');
  for (const img of images) {
    if (!Number.isInteger(img.size) || img.size < 1 || img.size > 256) throw new Error(`Icon size ${img.size} is not between 1 and 256.`);
  }
  const count = images.length;
  const headerSize = 6 + 16 * count;
  const total = headerSize + images.reduce((n, i) => n + i.bytes.length, 0);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, 0, true); // reserved
  dv.setUint16(2, 1, true); // type: icon
  dv.setUint16(4, count, true);
  let offset = headerSize;
  images.forEach((img, i) => {
    const e = 6 + 16 * i;
    const s = img.size >= 256 ? 0 : img.size; // 0 means 256
    out[e] = s; // width
    out[e + 1] = s; // height
    out[e + 2] = 0; // colours in palette: none
    out[e + 3] = 0; // reserved
    dv.setUint16(e + 4, 1, true); // colour planes
    dv.setUint16(e + 6, 32, true); // bits per pixel
    dv.setUint32(e + 8, img.bytes.length, true);
    dv.setUint32(e + 12, offset, true);
    out.set(img.bytes, offset);
    offset += img.bytes.length;
  });
  return out;
}

/** Reads the header and directory of an .ico file. */
export function readIco(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const reserved = dv.getUint16(0, true);
  const type = dv.getUint16(2, true);
  const count = dv.getUint16(4, true);
  const entries = Array.from({ length: count }, (_, i) => {
    const e = 6 + 16 * i;
    return {
      width: bytes[e] || 256, height: bytes[e + 1] || 256, colours: bytes[e + 2], reserved: bytes[e + 3],
      planes: dv.getUint16(e + 4, true), bpp: dv.getUint16(e + 6, true),
      size: dv.getUint32(e + 8, true), offset: dv.getUint32(e + 12, true),
    };
  });
  return { reserved, type, count, entries };
}
