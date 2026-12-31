import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = new URL("../../../", import.meta.url);
const path = (name: string) => fileURLToPath(new URL(name, root));
const brand = "packages/ui-tokens/assets/brand";

/** One of the vector sources, drawn sharp at `size` pixels. The sources are 1024 units wide. */
async function draw(name: string, size = 1024) {
  return sharp(path(`${brand}/${name}.svg`), {
    density: Math.max(72, Math.ceil((144 * size) / 1024)),
  })
    .resize(size, size)
    .png()
    .toBuffer();
}

// The Mac plate (its own shape, margin and shadow), the same picture filling a square, the
// mark alone in its ink on nothing, that in one colour, and the picture's backdrop alone.
const plate = await draw("boro-icon");
const square = await draw("boro-icon-square");
const mark = await draw("boro-mark");
const mono = await draw("boro-mark-mono");
const backdrop = await draw("boro-icon-background");

const mask = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" rx="230" fill="white"/></svg>',
);
const rounded = await sharp(square)
  .composite([{ input: mask, blend: "dest-in" }])
  .png()
  .toBuffer();

async function out(name: string) {
  await mkdir(dirname(path(name)), { recursive: true });
  return path(name);
}
async function png(input: Buffer, name: string, size: number) {
  await sharp(input)
    .resize(size, size)
    .png()
    .toFile(await out(name));
}
/** `input` at `inner` pixels in the middle of a clear `size` canvas. */
async function padded(input: Buffer, name: string, size: number, inner: number) {
  const edge = Math.round((size - inner) / 2);
  await sharp(input)
    .resize(inner, inner)
    .extend({
      top: edge,
      bottom: size - inner - edge,
      left: edge,
      right: size - inner - edge,
      background: "transparent",
    })
    .png()
    .toFile(await out(name));
}
/** A flat silhouette of `input` in one colour, as menu bar and notification icons need. */
async function silhouette(input: Buffer, name: string, size: number, colour: string) {
  const alpha = await sharp(input).resize(size, size).extractChannel("alpha").toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: colour } })
    .joinChannel(alpha)
    .png()
    .toFile(await out(name));
}

// PNG frames in ICO are supported by modern Windows and browser favicon loaders.
async function ico(input: Buffer, name: string, sizes: number[]) {
  const frames = await Promise.all(sizes.map((size) => sharp(input).resize(size).png().toBuffer()));
  const header = Buffer.alloc(6 + frames.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  frames.forEach((frame, index) => {
    const entry = 6 + index * 16;
    const size = sizes[index] ?? 0;
    header[entry] = header[entry + 1] = size === 256 ? 0 : size;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(frame.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += frame.length;
  });
  await writeFile(await out(name), Buffer.concat([header, ...frames]));
}

// The link preview: the backdrop across the card, the mark in its middle.
const card = await sharp(backdrop)
  .resize(1200, 1200)
  .extract({ left: 0, top: 285, width: 1200, height: 630 });
const cardMark = await sharp(mark).resize(520, 520).png().toBuffer();
const preview = await card
  .composite([{ input: cardMark, left: 340, top: 55 }])
  .png()
  .toBuffer();

const publicDir = "apps/web/public";
await png(rounded, `${publicDir}/favicon-16x16.png`, 16);
await png(rounded, `${publicDir}/favicon-32x32.png`, 32);
await png(rounded, `${publicDir}/favicon.png`, 128);
await png(square, `${publicDir}/apple-touch-icon.png`, 180);
await png(square, `${publicDir}/icon-192.png`, 192);
await png(square, `${publicDir}/icon-512.png`, 512);
await ico(rounded, `${publicDir}/favicon.ico`, [16, 32, 48]);
await sharp(preview).toFile(await out(`${publicDir}/og-image.png`));

// Phone app. Android cuts its own shape out of the picture and keeps the middle two thirds,
// so the mark sits smaller there, over the backdrop as a layer of its own.
await png(square, "apps/mobile/assets/icon.png", 1024);
await png(backdrop, "apps/mobile/assets/icon-background.png", 1024);
await padded(mark, "apps/mobile/assets/adaptive-icon.png", 1024, 640);
await padded(mono, "apps/mobile/assets/monochrome-icon.png", 1024, 640);
// The splash shows the rounded icon, since the mark's dark ink would vanish on a dark splash.
await padded(rounded, "apps/mobile/assets/splash-icon.png", 1024, 460);
await png(rounded, "apps/mobile/assets/favicon.png", 128);
await png(square, "apps/mobile/assets/app-mark.png", 192);
await png(square, "apps/mobile/ios-widgets/Assets.xcassets/AppMark.imageset/app-mark.png", 180);
// Android notification icons must be white alpha silhouettes, with transparent eyes.
await silhouette(mono, "apps/mobile/assets/notification-icon.png", 72, "white");

// Desktop shell. The menu bar takes a black template picture, which macOS tints itself.
await png(square, "apps/desktop/assets/icon.png", 1024);
await png(plate, "apps/desktop/assets/icon-macos.png", 1024);
await ico(rounded, "apps/desktop/assets/icon.ico", [16, 32, 48, 64, 128, 256]);
await silhouette(mono, "apps/desktop/assets/app-icons/QuickAskTemplate.png", 18, "black");
await silhouette(mono, "apps/desktop/assets/app-icons/QuickAskTemplate@2x.png", 36, "black");

await png(square, "apps/exact/assets/icon.png", 1024);
await png(square, "apps/exact/assets/logo.png", 160);
await padded(rounded, "apps/exact/assets/splash.png", 600, 300);

await png(rounded, "apps/chrome/icon.png", 32);

// The layer Apple's Icon Composer file wraps for macOS and iOS.
await png(square, "packages/ui-tokens/assets/Boro.icon/Assets/boro.png", 1024);
