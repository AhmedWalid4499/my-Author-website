/**
 * Cuts the moving parts out of the shopfront painting, so the home page can
 * swing its sign and blink its cat. Nothing is drawn from outside: every piece is the painting's
 * own pixels, except the cat's eyelids.
 *
 *   node build-scene.mjs   ->  assets/img/scene/*.webp
 *
 * Coordinates are in the 1672x941 painting. assets/js/scene.js places the
 * pieces from the same numbers; change one and you must change the other.
 */
import sharp from 'sharp';
import { mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'assets/img/promo/blue-bookmark-bookshop-1672.jpg');
const OUT = path.join(ROOT, 'assets/img/scene');
mkdirSync(OUT, { recursive: true });

const cut = (left, top, width, height) => sharp(SRC).extract({ left, top, width, height });
const svg = (w, h, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
const save = (img, name) => img.webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(OUT, `${name}.webp`));

/* Paint something out: each pixel inside the boxes relaxes to the mean of its
   neighbours, so the hole fills in from its own edges. */
async function heal(img, boxes) {
  const { data, info } = await img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, px = Float32Array.from(data);
  for (const [x0, y0, w, h] of boxes) {
    const edge = [0, 0, 0]; let n = 0;
    const each = (f) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) f((y * W + x) * 3); };
    for (let x = x0; x < x0 + w; x++) for (const y of [y0 - 1, y0 + h]) { n++; for (let c = 0; c < 3; c++) edge[c] += px[(y * W + x) * 3 + c]; }
    each((i) => { for (let c = 0; c < 3; c++) px[i + c] = edge[c] / n; });
    for (let k = 0; k < 2500; k++) each((i) => {
      for (let c = i; c < i + 3; c++) px[c] = (px[c - 3] + px[c + 3] + px[c - W * 3] + px[c + W * 3]) / 4;
    });
  }
  return sharp(Buffer.from(px.map(Math.round)), { raw: { width: W, height: info.height, channels: 3 } });
}

/* The sign, 1009,231 187x79, and the wall behind it. The wall is never seen
   except as a sliver when the sign swings, so it is healed over. */
await save(cut(1009, 231, 187, 79).composite([{
  input: svg(187, 79, '<path fill="#fff" d="M2 5 L183 0 187 40 185 77 3 78 0 40Z"/>'), blend: 'dest-in',
}]), 'sign');

// Stops at 309, the top of the doorway.
const wall = await (await heal(cut(1003, 225, 199, 91), [[4, 4, 191, 83]])).png().toBuffer();
await save(sharp(wall).extract({ left: 0, top: 0, width: 199, height: 84 }), 'wall');

/* The cat's eyes, shut. 876,660 48x24, drawn at 4x and reduced. */
const lid = (x, y, tilt, fur) => `<g transform="translate(${x} ${y}) rotate(${tilt})">
  <ellipse rx="6.4" ry="4.7" fill="${fur}"/>
  <path d="M-5.2 .8 Q0 4.6 5.2 .8" fill="none" stroke="#3a2f2e" stroke-width="1.25" stroke-linecap="round"/></g>`;
await save(sharp(svg(192, 96, `<g transform="scale(4)">${lid(12.6, 11.4, 6, '#877673')}${lid(32.8, 11.4, -6, '#8a7975')}</g>`)), 'lids');

/* The same street after dark, for the foot of the page. The painting under
   navy, except the two panes of glass, which keep their own light and spill a
   little of it. */
const FW = 1672, FH = 941;
const panes = (blur, fill) => svg(FW, FH, `<defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}"/></filter></defs>
  <g filter="url(#b)" fill="${fill}"><rect x="532" y="273" width="388" height="320"/><rect x="1005" y="338" width="134" height="210"/></g>`);
const lit = await sharp(SRC).modulate({ brightness: 1.12, saturation: 1.1 }).ensureAlpha()
  .composite([{ input: panes(3, '#fff'), blend: 'dest-in' }]).png().toBuffer();
const night = await sharp(SRC).modulate({ saturation: .55 })
  .composite([
    { input: { create: { width: FW, height: FH, channels: 3, background: '#2f4f7c' } }, blend: 'multiply' },
    { input: panes(70, '#8a5a24'), blend: 'screen' },
    { input: lit },
  ]).png().toBuffer();
await save(sharp(night).resize(1200), 'night');

console.log('scene pieces written to assets/img/scene');
