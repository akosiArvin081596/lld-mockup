// The official logo (Ryan, Nov 27, 2026): web crops from the client's master PNG.
//
// Source: brand/source/2026-11-27-ryan/liquid-legacy-7-transparent.png
//   (1920x1080, transparent; the crown, laurel and LLD monogram over the
//   "LIQUID LEGACY / DISTRIBUTION" lettering). It replaces the Nov 17 crest.
//
// Run from the project root:  node brand/scripts/build-official-logo.mjs
// `pnpm logos` then builds the favicon, app icons and og-image.jpg from these files.
//
// Writes (public/brand/):
//   logo-full.png          the whole logo, trimmed: hero, age gate, footer, og-image
//   logo-mark.png          crown, laurel and monogram without the lettering: 404 page, app icons
//   logo-lettering.png     the lettering alone
//   logo-mark-88.png       header, 2x render shown 44px tall
//   logo-lettering-64.png  header, 2x render shown 32px tall
import sharp from "sharp";

const ROOT = process.cwd();
const SRC = `${ROOT}/brand/source/2026-11-27-ryan/liquid-legacy-7-transparent.png`;
const OUT = `${ROOT}/public/brand`;
const PAD = 6; // transparent margin kept around each crop, so soft edges are never clipped

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

/** Rows that carry artwork (alpha above a hairline), grouped into bands separated by empty rows. */
function bands() {
  const ink = (y) => {
    for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 16) return true;
    return false;
  };
  const out = [];
  let start = -1;
  for (let y = 0; y <= H; y++) {
    const on = y < H && ink(y);
    if (on && start < 0) start = y;
    if (!on && start >= 0) {
      if (y - start > 4) out.push([start, y - 1]);
      start = -1;
    }
  }
  return out;
}

/** Horizontal extent of the artwork between two rows. */
function columns(y0, y1) {
  let x0 = W, x1 = -1;
  for (let y = y0; y <= y1; y++)
    for (let x = 0; x < W; x++)
      if (data[(y * W + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
      }
  return [x0, x1];
}

function region(y0, y1) {
  const [x0, x1] = columns(y0, y1);
  const left = Math.max(0, x0 - PAD), top = Math.max(0, y0 - PAD);
  return { left, top, width: Math.min(W, x1 + PAD + 1) - left, height: Math.min(H, y1 + PAD + 1) - top };
}

// Expected bands: the mark, then "LIQUID LEGACY", then "DISTRIBUTION".
const b = bands();
if (b.length !== 3) throw new Error(`expected 3 artwork bands in the source, found ${b.length}: ${JSON.stringify(b)}`);
const [mark, line1, line2] = b;

const crop = (r) => sharp(SRC).extract(r);
const png = { compressionLevel: 9, adaptiveFiltering: true };

const full = region(mark[0], line2[1]);
const markR = region(mark[0], mark[1]);
const letterR = region(line1[0], line2[1]);

await crop(full).png(png).toFile(`${OUT}/logo-full.png`);
await crop(markR).png(png).toFile(`${OUT}/logo-mark.png`);
await crop(letterR).png(png).toFile(`${OUT}/logo-lettering.png`);

// Header: pre-sharpened 2x renders, shown at half their pixel size.
const small = (r, height) =>
  crop(r).resize({ height, kernel: "lanczos3" }).sharpen({ sigma: 0.5 }).png(png).toBuffer({ resolveWithObject: true });
const m88 = await small(markR, 88);
const l64 = await small(letterR, 64);
await sharp(m88.data).toFile(`${OUT}/logo-mark-88.png`);
await sharp(l64.data).toFile(`${OUT}/logo-lettering-64.png`);

console.log(
  [
    `logo-full.png ${full.width}x${full.height}`,
    `logo-mark.png ${markR.width}x${markR.height}`,
    `logo-lettering.png ${letterR.width}x${letterR.height}`,
    `logo-mark-88.png ${m88.info.width}x${m88.info.height}`,
    `logo-lettering-64.png ${l64.info.width}x${l64.info.height}`,
  ].join("\n"),
);
