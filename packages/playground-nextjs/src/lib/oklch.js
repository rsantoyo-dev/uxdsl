// Color math the playground shares: sRGB <-> OKLCH (Björn Ottosson,
// https://bottosson.github.io/posts/oklab/), the same conversion scripts/lib/oklch.js used to
// correct the base theme. A color is `{ r, g, b }` in 0–255. Lightness is what callers move;
// a color that leaves the sRGB gamut on the way gives up chroma, not hue.
//
// Used by generated-theme.js (what a language model proposes is repaired in lightness) and
// palette-tones.js (a role's light, dark and contrast are made from its main).
//
// Plain JS, no dependency, so node:test and the browser bundle load the same file.

const toLinear = (channel) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const fromLinear = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function toOklch({ r, g, b }) {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, C: Math.hypot(A, B), H: Math.atan2(B, A) };
}

function linearOf({ L, C, H }) {
  const A = C * Math.cos(H);
  const B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (rgb) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);

/** The 8-bit sRGB color at this lightness and hue, with as much of the chroma as sRGB holds. */
function fromOklch({ L, C, H }) {
  const lightness = Math.min(1, Math.max(0, L));
  let linear = linearOf({ L: lightness, C, H });
  if (!inGamut(linear)) {
    let inside = 0;
    let outside = C;
    for (let step = 0; step < 20; step += 1) {
      const middle = (inside + outside) / 2;
      if (inGamut(linearOf({ L: lightness, C: middle, H }))) inside = middle;
      else outside = middle;
    }
    linear = linearOf({ L: lightness, C: inside, H });
  }
  const [r, g, b] = linear.map((c) => Math.round(Math.min(1, Math.max(0, fromLinear(Math.min(1, Math.max(0, c))))) * 255));
  return { r, g, b };
}

const hexOf = ({ r, g, b }) => `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
const withLightness = (color, L) => fromOklch({ ...toOklch(color), L });

/**
 * `color` when it already satisfies `ok`; otherwise the color nearest to it in lightness,
 * moving toward black (`toward` 0) or white (1), that does. `ok` is asked about the 8-bit
 * color that will be written, so a rounding never undoes it. When not even the end satisfies
 * `ok`, the end is returned: the caller chose thresholds for which that does not happen.
 */
function shift(color, toward, ok) {
  if (ok(color)) return color;
  const { L, C, H } = toOklch(color);
  const at = (lightness) => fromOklch({ L: lightness, C, H });
  let failing = L;
  let passing = toward;
  if (!ok(at(passing))) return at(passing);
  for (let step = 0; step < 22; step += 1) {
    const middle = (failing + passing) / 2;
    if (ok(at(middle))) passing = middle;
    else failing = middle;
  }
  return at(passing);
}

module.exports = { toOklch, fromOklch, withLightness, shift, hexOf };
