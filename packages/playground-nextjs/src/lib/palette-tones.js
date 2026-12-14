// "Update tones" in the Live theme handler's Palette editor: a role's `light`, `dark` and
// `contrast` made from its `main`, so choosing one color is enough to get a whole tone.
//
// What each variant is for decides how it is made (see the base theme and the Button roles):
//
//   * `contrast` is the text on `main` (a contained Button) and on `dark` (its hover). It is
//     white where white is readable on `main` (4.5:1), black otherwise; one of the two always
//     is. It is written as `color(white)` or `color(black)`, the collection's own names.
//   * `dark` is the hover: `main` one step deeper in lightness (OKLCH, same hue), moved as far
//     as it takes for `contrast` to stay readable on it and, where the page allows both, for
//     it to stay readable as text on the page (an outlined or flat Button's hover). When a
//     deeper color cannot hold that, a lighter one is used: hover has to show.
//   * `light` is `main` one step lighter, same hue.
//
// `main` is the visitor's choice and is never moved in the mode being edited. For the other
// mode the same hue is given the lightness a main has there (light on the dark page, deep on
// the light one), moved until it is readable on that page, and its tones are made the same way.
//
// What is not asked for does not move. Dark mode inherits every light value it does not write,
// so a patch for light mode alone also writes, under `modes.dark.palette`, the values dark mode
// was inheriting, as they were written; and a patch from dark mode for both keeps dark's
// inherited `main` the same way. A `main` that follows one of the variants about to be made
// (`palette(primary.dark)`, directly or through another role) is refused: making that variant
// would move the main it is made from.
//
// The canvas families (`surface`, `light`, `dark`) are not tones made this way: their variants
// are the page, its paper and its edge, with their own rules.
//
// Plain JS so scripts/test-palette-tones.cjs can test it with node:test.

const { contrastRatio, parseLiteralColor } = require('uxdsl/engine');
const { toOklch, withLightness, shift, hexOf } = require('./oklch');
const { paletteVariables, colorAt } = require('./palette-colors');
const { classifyValue, paletteFor, isInherited } = require('./palette-editing');

const AA = 4.5; // WCAG AA for text
const AIM = 4.6; // what a made color is moved to: a little past AA, since it is written in 8 bits
const STEP = 0.12; // OKLCH lightness between `main` and its `light` and `dark`
const HOVER = 0.08; // the step taken the other way when a deeper `dark` cannot be used
const APART = 0.04; // least lightness between `main` and `dark`, so hover shows
const MAIN_LIGHTNESS = { light: 0.52, dark: 0.84 }; // where a main of each mode starts

const WHITE = { r: 255, g: 255, b: 255 };
const BLACK = { r: 0, g: 0, b: 0 };
const CANVAS = new Set(['surface', 'light', 'dark']);

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Whether the family is a tone this file can make: it has `main` and `contrast`, and is not the canvas. */
function isToneFamily(theme, family) {
  const entry = theme && theme.palette && theme.palette[family];
  return isObject(entry) && 'main' in entry && 'contrast' in entry && !CANVAS.has(family);
}

/** The first of `targets` that `start` follows through `palette()` links, or null. */
function followed(palette, start, targets) {
  const seen = new Set();
  let key = start;
  while (key && !seen.has(key)) {
    seen.add(key);
    const [family, variant] = key.split('.');
    const link = classifyValue(palette && palette[family] && palette[family][variant]);
    key = link.source === 'role' ? link.key : null;
    if (key && targets.includes(key)) return key;
  }
  return null;
}

/** Readable as text on the page and on its paper, when they are known. */
const readableOn = (page, paper) => (color) =>
  (!page || contrastRatio(color, page) >= AIM) && (!paper || contrastRatio(color, paper) >= AIM);

/**
 * The tones of `main`: `{ light, dark, contrast }`, the first two as `{ r, g, b }` and
 * `contrast` as 'white' or 'black'. `page` and `paper` are the mode's `surface.main` and
 * `surface.light`. `hue` is the color whose hue and chroma the tones take, when `main` is
 * itself a lighter or deeper copy of it that lost chroma to the sRGB gamut on the way.
 */
function tonesOf(main, { isDark = false, page = null, paper = null, hue = main } = {}) {
  const contrast = contrastRatio(WHITE, main) >= AA ? 'white' : 'black';
  const text = contrast === 'white' ? WHITE : BLACK;
  const { L } = toOklch(main);

  // Text on the page gains contrast toward black in light mode and toward white in dark mode;
  // a background gains it under its text the other way. Both can hold only when those agree.
  const textEnd = contrast === 'white' ? 0 : 1; // where a background goes to be readable under `text`
  const agrees = textEnd === (isDark ? 1 : 0);
  const onPage = agrees ? readableOn(page, paper) : () => true;
  const usable = (color) => contrastRatio(text, color) >= AIM && onPage(color);
  const apart = (color) => Math.abs(toOklch(color).L - L) >= APART;

  const deeper = shift(withLightness(hue, L - STEP), textEnd, usable);
  const lighter = shift(withLightness(hue, L + HOVER), textEnd, usable);
  const dark = usable(deeper) && apart(deeper) ? deeper : usable(lighter) && apart(lighter) ? lighter : deeper;

  return { light: withLightness(hue, Math.min(0.98, L + STEP)), dark, contrast };
}

/** The same hue as a `main` of the given mode: at that mode's lightness, readable on its page. */
function mainFor(main, { isDark = false, page = null, paper = null } = {}) {
  const start = withLightness(main, MAIN_LIGHTNESS[isDark ? 'dark' : 'light']);
  return shift(start, isDark ? 1 : 0, readableOn(page, paper));
}

/**
 * The patch "Update tones" writes for one role.
 *
 * `mode` is the mode being edited; `both` also writes the other mode, whose `main` is made
 * from the same hue. Only variants the role has are written. Returns
 * `{ ok: true, patch, written }` (`written` lists `{ path, value }` in order), or
 * `{ ok: false, reason }` when the role is not a tone or its `main` is not an opaque color.
 */
function tonesPatch(theme, family, { mode = 'light', both = false } = {}) {
  if (!isToneFamily(theme, family)) return { ok: false, reason: `"${family}" is not a tone with main and contrast.` };
  const entry = theme.palette[family];
  // `color(white)` only where the collection's white is white: a theme may have redefined it.
  const named = (name) => {
    const literal = name === 'white' ? '#ffffff' : '#000000';
    const own = theme.colors && typeof theme.colors[name] === 'string' ? parseLiteralColor(theme.colors[name]) : null;
    const wanted = parseLiteralColor(literal);
    return own && own.a === 1 && own.r === wanted.r && own.g === wanted.g && own.b === wanted.b ? `color(${name})` : literal;
  };
  const colorsOf = (isDark) => {
    const variables = paletteVariables(theme, isDark);
    return { isDark, main: colorAt(variables, `${family}.main`), page: colorAt(variables, 'surface.main'), paper: colorAt(variables, 'surface.light') };
  };
  const valuesOf = (context, main, withMain) => {
    const tones = tonesOf(main, { ...context, hue: here.main });
    const values = {};
    if (withMain) values.main = hexOf(main);
    if ('light' in entry) values.light = hexOf(tones.light);
    if ('dark' in entry) values.dark = hexOf(tones.dark);
    values.contrast = named(tones.contrast);
    return values;
  };

  const made = ['light', 'dark', 'contrast'].filter((variant) => variant in entry);
  const link = followed(paletteFor(theme, mode), `${family}.main`, made.map((variant) => `${family}.${variant}`));
  if (link) return { ok: false, reason: `${family}.main follows ${link}, which Update tones would rewrite. Give main a color of its own first.` };

  const here = colorsOf(mode === 'dark');
  if (!here.main) return { ok: false, reason: `${family}.main is not an opaque color, so no tone can be made from it.` };
  const byMode = { [mode]: valuesOf(here, here.main, false) };
  if (both) {
    const other = colorsOf(mode !== 'dark');
    byMode[mode === 'dark' ? 'light' : 'dark'] = valuesOf(other, mainFor(here.main, other), true);
    // Dark's main, where it was the light one: kept as it was written, now that light's changes.
    if (mode === 'dark' && isInherited(theme, family, 'main')) byMode.dark = { main: entry.main, ...byMode.dark };
  } else if (mode === 'light') {
    // Light only: what dark mode was inheriting of these variants stays what it was.
    const kept = Object.fromEntries(made.filter((variant) => isInherited(theme, family, variant)).map((variant) => [variant, entry[variant]]));
    if (Object.keys(kept).length) byMode.dark = kept;
  }

  const patch = {};
  const written = [];
  for (const name of ['light', 'dark']) {
    if (!byMode[name]) continue;
    if (name === 'light') patch.palette = { [family]: byMode.light };
    else patch.modes = { dark: { palette: { [family]: byMode.dark } } };
    const prefix = name === 'light' ? 'palette' : 'modes.dark.palette';
    for (const [variant, value] of Object.entries(byMode[name])) written.push({ path: `${prefix}.${family}.${variant}`, value });
  }
  return { ok: true, patch, written };
}

module.exports = { isToneFamily, tonesOf, mainFor, tonesPatch, AA };
