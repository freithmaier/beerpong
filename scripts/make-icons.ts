/**
 * Erzeugt die Icon-Dateien aus dem Zeichen in lib/brand.ts.
 * Aufruf: node scripts/make-icons.ts (nur nötig, wenn sich das Zeichen ändert)
 */
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
import { markSvg } from "../lib/brand.ts";

async function png(svg: string, size: number): Promise<Buffer> {
  return sharp(Buffer.from(svg), { density: (72 * size) / 512 * 4 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Eine .ico-Datei, in der mehrere PNG-Größen stecken. */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // Typ: Icon
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = header.length + dir.length;
  images.forEach(({ size, data }, i) => {
    dir.writeUInt8(size >= 256 ? 0 : size, i * 16);
    dir.writeUInt8(size >= 256 ? 0 : size, i * 16 + 1);
    dir.writeUInt16LE(1, i * 16 + 4); // Farbebenen
    dir.writeUInt16LE(32, i * 16 + 6); // Bit pro Pixel
    dir.writeUInt32LE(data.length, i * 16 + 8);
    dir.writeUInt32LE(offset, i * 16 + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...images.map((i) => i.data)]);
}

const rounded = markSvg({ background: "rounded" });
const full = markSvg({ background: "full" });
// Bei „maskable“ Icons darf das System bis zu 20 % am Rand wegschneiden.
const maskable = markSvg({ background: "full", scale: 0.74 });

const favicon = ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(rounded, size) }))));

await Promise.all([
  writeFile("app/favicon.ico", favicon),
  writeFile("app/icon.png", await png(rounded, 512)),
  writeFile("app/apple-icon.png", await png(full, 180)),
  writeFile("public/brand/icon-192.png", await png(rounded, 192)),
  writeFile("public/brand/icon-512.png", await png(rounded, 512)),
  writeFile("public/brand/maskable-512.png", await png(maskable, 512)),
]);
console.log("Icons geschrieben");
