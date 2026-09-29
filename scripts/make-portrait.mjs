// Готовит портрет 4:5 для hero из круглой картинки.
// Внутри круга пиксели настоящие; за пределами круга кадр достраивается
// растяжкой краёв по радиусу и размытием, так что углы выглядят как расфокус.
import sharp from "sharp";

const SRC = process.argv[2];
const OUT = process.argv[3] ?? "public/ulyana.jpg";
const W = 1000, H = 1250;
const CX = 295, CY = 575; // центр круга на исходнике
const CW = 300, CH = 375; // область исходника
const K = W / CW;

const left = Math.round(CX - CW / 2), top = Math.round(CY - CH / 2 + 4);
const base = await sharp(SRC)
  .extract({ left, top, width: CW, height: CH })
  .resize(W, H, { kernel: "lanczos3" })
  .removeAlpha()
  .raw()
  .toBuffer();

const cx = (CX - left) * K, cy = (CY - top) * K;
const R0 = 190 * K;          // радиус настоящих пикселей
const Rc = R0 - 32 * K * 0.6; // радиус, с которого растягиваем край

// слой с растяжкой
const smear = Buffer.from(base);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d <= Rc) continue;
    const s = Rc / d;
    const sx = Math.round(cx + dx * s), sy = Math.round(cy + dy * s);
    const i = (y * W + x) * 3, j = (sy * W + sx) * 3;
    smear[i] = base[j]; smear[i + 1] = base[j + 1]; smear[i + 2] = base[j + 2];
  }
}
const blurred = await sharp(smear, { raw: { width: W, height: H, channels: 3 } })
  .blur(26)
  .raw()
  .toBuffer();

const out = Buffer.alloc(W * H * 3);
const smooth = (t) => t * t * (3 - 2 * t);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - cx, y - cy);
    const t = smooth(Math.min(1, Math.max(0, (d - (R0 - 150)) / 130)));
    const i = (y * W + x) * 3;
    for (let c = 0; c < 3; c++) out[i + c] = base[i + c] * (1 - t) + blurred[i + c] * t;
  }
}

await sharp(out, { raw: { width: W, height: H, channels: 3 } })
  .sharpen({ sigma: 1.0 })
  .jpeg({ quality: 90, mozjpeg: true })
  .toFile(OUT);
console.log("ok", OUT);
