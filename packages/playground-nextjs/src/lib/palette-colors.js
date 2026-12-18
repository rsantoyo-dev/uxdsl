// The colors a theme's Palette resolves to, in one mode, read through the engine's own
// generators: `foundationBlocks` writes the custom properties a build would, and
// `resolveExpression` follows them (a `color()` shade, a `palette()` link, a literal) down to
// a color. Nothing here parses a theme value itself.
//
// Used by generated-theme.js (the base palette a proposal is completed with) and
// palette-tones.js (a role's main, and the page it is drawn on).

const { deepMergeTheme } = require('uxdsl/theme');
const { foundationBlocks, resolveExpression } = require('uxdsl/engine');

/** Every custom property of the theme's foundations, with the palette of one mode. */
function paletteVariables(theme, isDark) {
  const dark = theme.modes && theme.modes.dark && theme.modes.dark.palette;
  const palette = isDark && dark ? deepMergeTheme(theme.palette || {}, dark) : theme.palette;
  const variables = {};
  for (const block of foundationBlocks({ ...theme, palette, modes: undefined })) {
    for (const [name, value] of block.declarations) if (name.startsWith('--')) variables[name] = value;
  }
  return variables;
}

/** `family.variant` as an opaque `{ r, g, b }` in 0–255, or null when it is not one. */
function colorAt(variables, key) {
  const resolved = resolveExpression(`var(--uxdsl__palette__${key.replace('.', '-')})`, variables);
  if (!resolved.ok || resolved.color.a !== 1) return null;
  return { r: Math.round(resolved.color.r), g: Math.round(resolved.color.g), b: Math.round(resolved.color.b) };
}

module.exports = { paletteVariables, colorAt };
