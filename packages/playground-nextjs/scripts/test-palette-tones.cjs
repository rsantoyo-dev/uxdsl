// "Update tones" of the Live theme handler's Palette editor (src/lib/palette-tones.js): the
// tones it makes are checked for what they are for (text readable on main and on hover, hover
// that shows, one hue), and the patches it writes against the real merge, the real validator
// and the contrast gate.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { deepMergeTheme, resolveTheme, checkThemeContrast } = require('uxdsl/theme');
const { contrastRatio, parseLiteralColor } = require('uxdsl/engine');
const exceptions = require('uxdsl/theme/base.contrast-exceptions.json');
const { baseTheme } = require('../themes');
const { checkPatch } = require('../src/lib/theme-patch.js');
const { toOklch, fromOklch } = require('../src/lib/oklch.js');
const { paletteVariables, colorAt } = require('../src/lib/palette-colors.js');
const { isToneFamily, tonesOf, mainFor, tonesPatch, AA } = require('../src/lib/palette-tones.js');

const WHITE = { r: 255, g: 255, b: 255 };
const BLACK = { r: 0, g: 0, b: 0 };
const rgb = (value) => { const c = parseLiteralColor(value); return { r: c.r, g: c.g, b: c.b }; };
const hueApart = (a, b) => { const d = Math.abs(toOklch(a).H - toOklch(b).H); return Math.min(d, 2 * Math.PI - d); };
const pageOf = (isDark) => {
  const variables = paletteVariables(baseTheme, isDark);
  return { isDark, page: colorAt(variables, 'surface.main'), paper: colorAt(variables, 'surface.light') };
};
// A theme whose pages are dimmer than the base's: the light one grayer, the dark one lifted.
// Being readable on these asks more of a color than white and near-black do.
const DIM = {
  light: { isDark: false, page: rgb('#e5e7eb'), paper: rgb('#d1d5db') },
  dark: { isDark: true, page: rgb('#1f2937'), paper: rgb('#374151') },
};
const PAGES = [pageOf(false), pageOf(true), DIM.light, DIM.dark];
const failures = (theme) => checkThemeContrast(resolveTheme(theme), { exceptions }).failures;
const TONES = Object.keys(baseTheme.palette).filter((family) => isToneFamily(baseTheme, family));

// Every hue, from near black to near white, gray to vivid: 12 × 9 × 3 colors.
const SWEEP = [];
for (let hue = 0; hue < 360; hue += 30) {
  for (let lightness = 0.12; lightness < 0.97; lightness += 0.1) {
    for (const chroma of [0.02, 0.12, 0.3]) SWEEP.push(fromOklch({ L: lightness, C: chroma, H: (hue * Math.PI) / 180 }));
  }
}

test('the base theme has tones to make, and the canvas is not one of them', () => {
  for (const family of ['primary', 'secondary', 'success', 'warning', 'error', 'neutral']) assert.ok(TONES.includes(family), family);
  for (const family of ['surface', 'light', 'dark', 'text', 'divider']) assert.equal(isToneFamily(baseTheme, family), false, family);
  assert.equal(isToneFamily(baseTheme, 'nothing'), false);
  assert.equal(isToneFamily(null, 'primary'), false);
});

test('contrast is readable on main and on dark, for any main, on any page', () => {
  for (const context of PAGES) {
    for (const main of SWEEP) {
      const tones = tonesOf(main, context);
      const text = tones.contrast === 'white' ? WHITE : BLACK;
      const label = `${JSON.stringify(main)} on ${JSON.stringify(context.page)}`;
      assert.ok(contrastRatio(text, main) >= AA, `${tones.contrast} on main ${label}: ${contrastRatio(text, main)}`);
      assert.ok(contrastRatio(text, tones.dark) >= AA, `${tones.contrast} on dark ${label}: ${contrastRatio(text, tones.dark)}`);
    }
  }
});

test('white is the text wherever white is readable, black only where it is not', () => {
  for (const main of SWEEP) {
    const { contrast } = tonesOf(main);
    assert.equal(contrast, contrastRatio(WHITE, main) >= AA ? 'white' : 'black');
  }
  assert.equal(tonesOf(rgb('#7e22ce')).contrast, 'white');
  assert.equal(tonesOf(rgb('#fbbf24')).contrast, 'black');
});

test('hover shows: dark is never main, and is the deeper of the two wherever a deeper one can be used', () => {
  let deeper = 0;
  for (const isDark of [false, true]) {
    for (const main of SWEEP) {
      const { dark } = tonesOf(main, pageOf(isDark));
      const step = toOklch(main).L - toOklch(dark).L;
      assert.ok(Math.abs(step) >= 0.035, `dark too close to main ${JSON.stringify(main)} ${isDark}: ${step}`);
      if (step > 0) deeper += 1;
    }
  }
  // Lighter is the exception (a main too dark to deepen, or black text that would stop being readable).
  assert.ok(deeper / (2 * SWEEP.length) > 0.6, `deeper in ${deeper} of ${2 * SWEEP.length}`);
});

test('where the page allows it, dark is also readable as text on the page', () => {
  // The page allows it where its text and the role's text go opposite ways: white text in
  // light mode, black text in dark mode, an accent as the base theme has them.
  let checked = 0;
  for (const context of PAGES) {
    for (const main of SWEEP) {
      const { dark, contrast } = tonesOf(main, context);
      if ((contrast === 'black') !== context.isDark) continue;
      checked += 1;
      const label = `${JSON.stringify(main)} on ${JSON.stringify(context.page)}`;
      assert.ok(contrastRatio(dark, context.page) >= AA, `dark on the page, ${label}: ${contrastRatio(dark, context.page)}`);
      assert.ok(contrastRatio(dark, context.paper) >= AA, `dark on paper, ${label}: ${contrastRatio(dark, context.paper)}`);
    }
  }
  assert.ok(checked > SWEEP.length, `${checked} checked`);
});

test('light is lighter than main, and every tone keeps the hue', () => {
  for (const main of SWEEP) {
    const tones = tonesOf(main, pageOf(false));
    assert.ok(toOklch(tones.light).L >= toOklch(main).L - 0.005, `light of ${JSON.stringify(main)}`);
    // A hue is only defined for a color with some chroma left after 8-bit rounding.
    for (const tone of [tones.light, tones.dark]) {
      if (toOklch(main).C > 0.08 && toOklch(tone).C > 0.04) assert.ok(hueApart(main, tone) < 0.12, `hue of ${JSON.stringify(main)} -> ${JSON.stringify(tone)}: ${hueApart(main, tone)}`);
    }
  }
});

test('the main of the other mode is the same hue, readable on that page', () => {
  for (const context of PAGES) {
    for (const main of SWEEP) {
      const made = mainFor(main, context);
      assert.ok(contrastRatio(made, context.page) >= AA, `on the page ${JSON.stringify(main)} ${JSON.stringify(context.page)}`);
      assert.ok(contrastRatio(made, context.paper) >= AA, `on paper ${JSON.stringify(main)} ${JSON.stringify(context.page)}`);
      if (toOklch(main).C > 0.08 && toOklch(made).C > 0.04) assert.ok(hueApart(main, made) < 0.12);
    }
  }
});

// Every variant of a role as the color it resolves to in one mode.
const resolved = (theme, family, isDark) => {
  const variables = paletteVariables(theme, isDark);
  return Object.fromEntries(Object.keys(theme.palette[family]).map((variant) => [variant, colorAt(variables, `${family}.${variant}`)]));
};

test('the patch of one mode writes that mode only, and never its main', () => {
  const light = tonesPatch(baseTheme, 'primary', { mode: 'light' });
  assert.equal(light.ok, true);
  assert.deepEqual(Object.keys(light.patch), ['palette']);
  assert.deepEqual(Object.keys(light.patch.palette.primary), ['light', 'dark', 'contrast']);
  assert.equal(light.patch.palette.primary.contrast, 'color(white)');
  assert.deepEqual(light.written.map((entry) => entry.path), ['palette.primary.light', 'palette.primary.dark', 'palette.primary.contrast']);

  const dark = tonesPatch(baseTheme, 'primary', { mode: 'dark' });
  assert.deepEqual(Object.keys(dark.patch), ['modes']);
  assert.deepEqual(Object.keys(dark.patch.modes.dark.palette.primary), ['light', 'dark', 'contrast']);
  assert.equal(dark.patch.modes.dark.palette.primary.contrast, 'color(black)');
  // The mode it was not asked for is as it was.
  assert.deepEqual(deepMergeTheme(baseTheme, dark.patch).palette, baseTheme.palette);
  assert.deepEqual(deepMergeTheme(baseTheme, light.patch).modes, baseTheme.modes);
});

test('one mode only: the other mode renders as it did, for every tone, inherited values included', () => {
  for (const family of TONES) {
    const light = deepMergeTheme(baseTheme, tonesPatch(baseTheme, family, { mode: 'light' }).patch);
    assert.deepEqual(resolved(light, family, true), resolved(baseTheme, family, true), `${family}: dark mode after a light-only update`);
    const dark = deepMergeTheme(baseTheme, tonesPatch(baseTheme, family, { mode: 'dark' }).patch);
    assert.deepEqual(resolved(dark, family, false), resolved(baseTheme, family, false), `${family}: light mode after a dark-only update`);
  }
  // secondary writes no `light` for dark mode: a light-only update keeps it by writing it there, as it was written.
  const made = tonesPatch(baseTheme, 'secondary', { mode: 'light' });
  assert.deepEqual(made.patch.modes.dark.palette.secondary, { light: baseTheme.palette.secondary.light });
  assert.equal('modes' in tonesPatch(baseTheme, 'primary', { mode: 'light' }).patch, false);
});

test('from dark mode, for both: a main dark mode was inheriting is kept as it was', () => {
  const theme = deepMergeTheme(baseTheme, {});
  theme.modes = { dark: { palette: { ...theme.modes.dark.palette, primary: { contrast: 'color(white)' } } } };
  const made = tonesPatch(theme, 'primary', { mode: 'dark', both: true });
  assert.equal(made.patch.modes.dark.palette.primary.main, baseTheme.palette.primary.main);
  const after = deepMergeTheme(theme, made.patch);
  assert.deepEqual(resolved(after, 'primary', true).main, resolved(theme, 'primary', true).main);
  assert.notDeepEqual(resolved(after, 'primary', false).main, resolved(theme, 'primary', false).main);
});

test('a main that follows a variant about to be made is refused, directly or through another role', () => {
  const direct = deepMergeTheme(baseTheme, { palette: { primary: { main: 'palette(primary.dark)' } } });
  const refused = tonesPatch(direct, 'primary');
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /primary\.main follows primary\.dark/);

  const through = deepMergeTheme(baseTheme, { palette: { primary: { main: 'palette(secondary.main)' }, secondary: { main: 'palette(primary.light)' } } });
  assert.match(tonesPatch(through, 'primary').reason, /follows primary\.light/);
  // secondary's own tones are not what its main follows.
  assert.equal(tonesPatch(through, 'secondary').ok, true);

  // Only in the mode where the link is: dark mode writes its own main here.
  assert.equal(tonesPatch(direct, 'primary', { mode: 'dark' }).ok, true);
  // A link to another role is a main like any other.
  const linked = deepMergeTheme(baseTheme, { palette: { primary: { main: 'palette(secondary.main)' } } });
  assert.equal(tonesPatch(linked, 'primary').ok, true);
});

test('both modes: the edited one keeps its main, the other gets one of the same hue', () => {
  const fromLight = tonesPatch(baseTheme, 'primary', { mode: 'light', both: true });
  assert.equal('main' in fromLight.patch.palette.primary, false);
  assert.deepEqual(Object.keys(fromLight.patch.modes.dark.palette.primary), ['main', 'light', 'dark', 'contrast']);
  assert.ok(hueApart(rgb('#7e22ce'), rgb(fromLight.patch.modes.dark.palette.primary.main)) < 0.12);

  const fromDark = tonesPatch(baseTheme, 'primary', { mode: 'dark', both: true });
  assert.equal('main' in fromDark.patch.modes.dark.palette.primary, false);
  assert.deepEqual(Object.keys(fromDark.patch.palette.primary), ['main', 'light', 'dark', 'contrast']);
  // Listed light first, as the theme file is read.
  assert.equal(fromDark.written[0].path, 'palette.primary.main');
});

test('only the variants the role has are written', () => {
  const theme = deepMergeTheme(baseTheme, {});
  theme.palette = { ...theme.palette, brand: { main: '#1d4ed8', contrast: '#ffffff' } };
  const made = tonesPatch(theme, 'brand', { mode: 'light', both: true });
  assert.deepEqual(Object.keys(made.patch.palette.brand), ['contrast']);
  assert.deepEqual(Object.keys(made.patch.modes.dark.palette.brand), ['main', 'contrast']);
});

test('a role that is not a tone, or whose main is not an opaque color, is refused with the reason', () => {
  for (const family of ['surface', 'light', 'dark', 'text', 'nothing']) {
    const made = tonesPatch(baseTheme, family);
    assert.equal(made.ok, false, family);
    assert.match(made.reason, /not a tone/);
  }
  const translucent = deepMergeTheme(baseTheme, { palette: { primary: { main: 'color(purple.700, 0.5)' } } });
  const made = tonesPatch(translucent, 'primary');
  assert.equal(made.ok, false);
  assert.match(made.reason, /not an opaque color/);
});

test('a theme without the collection names, or whose white is not white, writes the literal', () => {
  const theme = deepMergeTheme(baseTheme, {});
  theme.colors = { ...theme.colors };
  delete theme.colors.white;
  assert.equal(tonesPatch(theme, 'primary').patch.palette.primary.contrast, '#ffffff');

  // The Colors editor can redefine the named colors: the text must still be the white that was measured.
  const redefined = deepMergeTheme(baseTheme, { colors: { white: '#7e22ce', black: '#fde047' }, palette: { primary: { main: '#7e22ce' } } });
  assert.equal(tonesPatch(redefined, 'primary').patch.palette.primary.contrast, '#ffffff');
  const lightMain = deepMergeTheme(redefined, { palette: { primary: { main: '#fde047' } } });
  assert.equal(tonesPatch(lightMain, 'primary').patch.palette.primary.contrast, '#000000');
  // Another spelling of white is still white.
  const spelled = deepMergeTheme(baseTheme, { colors: { white: 'rgb(255, 255, 255)' } });
  assert.equal(tonesPatch(spelled, 'primary').patch.palette.primary.contrast, 'color(white)');
});

test('every tone of the base theme, in each mode and in both: a running page can apply it and the contrast gate passes', () => {
  for (const family of TONES) {
    for (const options of [{ mode: 'light' }, { mode: 'dark' }, { mode: 'light', both: true }, { mode: 'dark', both: true }]) {
      const label = `${family} ${JSON.stringify(options)}`;
      const made = tonesPatch(baseTheme, family, options);
      assert.equal(made.ok, true, label);
      const checked = checkPatch(baseTheme, made.patch);
      assert.equal(checked.ok, true, `${label}: ${checked.message}`);
      assert.deepEqual(failures(deepMergeTheme(baseTheme, made.patch)), [], label);
    }
  }
});

test('a brand color picked as primary, then its tones for both modes: the gate passes', () => {
  for (const main of ['#1d4ed8', '#b91c1c', '#0f766e', '#be185d', '#4338ca', '#166534', '#9a3412', '#111827']) {
    const picked = deepMergeTheme(baseTheme, { palette: { primary: { main } } });
    const made = tonesPatch(picked, 'primary', { mode: 'light', both: true });
    assert.equal(checkPatch(picked, made.patch).ok, true, main);
    assert.deepEqual(failures(deepMergeTheme(picked, made.patch)), [], main);
  }
});

test('the same from dark mode: a light color picked there, tones for both modes', () => {
  for (const main of ['#93c5fd', '#fca5a5', '#86efac', '#fde047', '#f0abfc']) {
    const picked = deepMergeTheme(baseTheme, { modes: { dark: { palette: { primary: { main } } } } });
    const made = tonesPatch(picked, 'primary', { mode: 'dark', both: true });
    assert.equal(checkPatch(picked, made.patch).ok, true, main);
    assert.deepEqual(failures(deepMergeTheme(picked, made.patch)), [], main);
  }
});
