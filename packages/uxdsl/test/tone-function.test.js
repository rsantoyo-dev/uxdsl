'use strict';

// Stability phase 1 (audit 2026-09-29, finding T6): `tone(main|dark|contrast)`
// replaces the regex-over-a-magic-literal contract Buttons and Inputs used for
// tone substitution. Until now only a value spelled *exactly*
// `var(--uxdsl__button__tone-X, var(--uxdsl__palette__primary-X))` varied by
// tone; `states.hover.bg: 'palette(primary.dark)'` silently did not. The base
// theme carried that literal 17 times. `tone(X)` compiles to that same chain in
// the untoned variable and to the tone's own variant in the per-tone one, so the
// rewrite of theme/base.json is byte-identical in compiled CSS — proved below by
// compiling the old literal form (kept here as an override) against the new base.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const postcss = require('postcss');

const exported = require('../dist/plugin');
const plugin = exported.default || exported;
const { generateThemeCss, resolveTheme, inspectButtonTheme, inspectInputTheme, buttonDeclarations } = require('./helpers/ds-runtime');
const { toneReferences } = require('../dist/control-engine');
const base = require('../src/theme/base.json');

const compile = (source, theme = {}, options = {}) => postcss([plugin({ theme, discoverTheme: false, ...options })]).process(source, { from: undefined }).css;

/** theme/base.json's buttons/inputs/palette exactly as they were spelled before
 * this phase: the hand-written fallback chains and the compiled palette names.
 * The edge colors are written in the fields that hold them since the roles' borders
 * became Border tokens (`border-color`, `underline-color`); the spelling under test,
 * the fallback chain, is the same. */
const chain = (family, variant) => `var(--uxdsl__${family}__tone-${variant}, var(--uxdsl__palette__primary-${variant}))`;
const LEGACY_FORM = {
  palette: {
    surface: { paper: 'var(--uxdsl__palette__surface-light)', subtle: 'var(--uxdsl__palette__surface-dark)' },
    text: { main: 'var(--uxdsl__palette__text-primary)', primary: 'var(--uxdsl__palette__surface-contrast)', secondary: 'var(--uxdsl__palette__neutral-dark)', disabled: 'var(--uxdsl__palette__tertiary-main)' },
    divider: { main: 'var(--uxdsl__palette__surface-dark)' },
    action: { disabled: 'var(--uxdsl__palette__text-disabled)' },
  },
  buttons: {
    contained: { states: { hover: { bg: chain('button', 'dark'), color: chain('button', 'contrast') }, selected: { bg: chain('button', 'dark'), color: chain('button', 'contrast') } } },
    outlined: { states: { hover: { color: chain('button', 'dark'), 'border-color': chain('button', 'dark') }, selected: { bg: chain('button', 'main'), color: chain('button', 'contrast'), 'border-color': chain('button', 'main') } } },
    flat: { states: { hover: { color: chain('button', 'dark') }, selected: { color: chain('button', 'dark') } } },
  },
  inputs: {
    contained: { base: { caret: chain('input', 'main') }, states: { focus: { 'border-color': chain('input', 'main') } } },
    outlined: { base: { caret: chain('input', 'main') }, states: { focus: { 'border-color': chain('input', 'main') } } },
    underline: { base: { caret: chain('input', 'main') }, states: { focus: { 'underline-color': chain('input', 'main') } } },
  },
};

test('tone(): theme/base.json is written with tone() and palette() — no compiled variable names left in it', () => {
  const text = JSON.stringify(base);
  assert.doesNotMatch(text, /var\(--uxdsl__(?:button|input)__tone-/, 'the literal fallback chain is gone from the base theme');
  assert.doesNotMatch(text, /var\(--uxdsl__palette__/, 'palette aliases reference palette(), not the compiled name');
  // 17 former literals, plus the three `focusvisible` outlines stability phase 5 added to the Button roles.
  assert.equal((text.match(/tone\((?:main|dark|contrast)\)/g) || []).length, 20, 'the 17 former literals are now tone(), plus 3 focusvisible outlines');
});

test('tone(): the base theme compiles byte-identically to its former literal spelling, on both paths', () => {
  const rewritten = generateThemeCss(resolveTheme({}));
  const legacy = generateThemeCss(resolveTheme(LEGACY_FORM));
  assert.equal(legacy, rewritten, 'generateThemeCss: the legacy literal form must compile to the same bytes as tone()');
  assert.equal(compile('', LEGACY_FORM), compile('', {}), 'the plugin too');
  // Sanity: the override really restores the old spelling.
  assert.equal(resolveTheme(LEGACY_FORM).buttons.contained.states.hover.bg, chain('button', 'dark'));
  assert.equal(resolveTheme({}).buttons.contained.states.hover.bg, 'tone(dark)');
});

test('tone(): compiles to the fallback chain untoned and to the family variant per tone', () => {
  const theme = { palette: { brand: { main: '#111', dark: '#000', contrast: '#fff' } }, buttons: { cta: { states: { hover: { bg: 'tone(dark)', color: 'tone(contrast)', border: '1px solid tone(main)' } } } } };
  const values = inspectButtonTheme(theme, 0);
  assert.equal(values['--uxdsl__button__cta-hover-bg'], 'var(--uxdsl__button__tone-dark, var(--uxdsl__palette__primary-dark))');
  assert.equal(values['--uxdsl__button__cta-hover-border'], '1px solid var(--uxdsl__button__tone-main, var(--uxdsl__palette__primary-main))');
  assert.equal(values['--uxdsl__button__cta-tone-brand-hover-bg'], 'var(--uxdsl__palette__brand-dark)');
  assert.equal(values['--uxdsl__button__cta-tone-brand-hover-color'], 'var(--uxdsl__palette__brand-contrast)');
  assert.equal(values['--uxdsl__button__cta-tone-brand-hover-border'], '1px solid var(--uxdsl__palette__brand-main)');
  // The component references the tone variant with the untoned fallback, as before.
  assert.equal(buttonDeclarations(theme, 'cta', 'brand').states.hover.background, 'var(--uxdsl__button__cta-tone-brand-hover-bg, var(--uxdsl__button__cta-hover-bg))');
});

test('tone(): works inside a responsive group and in an Input value', () => {
  const theme = { palette: { brand: { main: '#111', dark: '#000', contrast: '#fff' } }, inputs: { search: { base: { caret: 'xs(tone(main)) md(tone(dark))' } } } };
  assert.equal(inspectInputTheme(theme, 0)['--uxdsl__input__search-base-caret'], 'var(--uxdsl__input__tone-main, var(--uxdsl__palette__primary-main))');
  assert.equal(inspectInputTheme(theme, 768)['--uxdsl__input__search-base-caret'], 'var(--uxdsl__input__tone-dark, var(--uxdsl__palette__primary-dark))');
  assert.equal(inspectInputTheme(theme, 768)['--uxdsl__input__search-tone-brand-base-caret'], 'var(--uxdsl__palette__brand-dark)');
});

test('tone(): a value that is not the magic literal now varies by tone when it says tone(), and still does not when it names a family', () => {
  const theme = { palette: { brand: { main: '#111', dark: '#000', contrast: '#fff' } }, buttons: { a: { states: { hover: { bg: 'tone(dark)' } } }, b: { states: { hover: { bg: 'palette(primary.dark)' } } } } };
  const values = inspectButtonTheme(theme, 0);
  assert.equal(values['--uxdsl__button__a-tone-brand-hover-bg'], 'var(--uxdsl__palette__brand-dark)');
  // An explicit Palette reference keeps its configured meaning (the audit's
  // T6 reproduction): it is primary, whichever tone the component asks for.
  assert.equal(values['--uxdsl__button__b-hover-bg'], 'var(--uxdsl__palette__primary-dark)');
  assert.equal(values['--uxdsl__button__b-tone-brand-hover-bg'] ?? values['--uxdsl__button__b-hover-bg'], 'var(--uxdsl__palette__primary-dark)');
});

test('tone() (deprecated literal): the hand-written fallback chain is still substituted for one release', () => {
  assert.equal(toneReferences(chain('button', 'dark'), 'button', 'brand', (m) => new Error(m)), 'var(--uxdsl__palette__brand-dark)');
  assert.equal(toneReferences(chain('button', 'dark'), 'button', null, (m) => new Error(m)), chain('button', 'dark'));
  assert.equal(toneReferences('tone(dark)', 'button', null, (m) => new Error(m)), chain('button', 'dark'));
});

test('tone(): an unknown variant is the family\'s own error', () => {
  assert.throws(() => generateThemeCss({ buttons: { contained: { states: { hover: { bg: 'tone(light)' } } } } }), /UXD_BUTTON_TONE: tone\(light\)/);
  assert.throws(() => generateThemeCss({ inputs: { contained: { base: { caret: 'tone(primary)' } } } }), /UXD_INPUT_TONE: tone\(primary\)/);
  assert.throws(() => compile('.a {}', { buttons: { contained: { states: { hover: { bg: 'tone(light)' } } } } }), /UXD_BUTTON_TONE/);
});

test('tone(): outside buttons/inputs it is UXD_TONE_CONTEXT — in a Surface, a Palette, a Typography field and an author declaration', () => {
  for (const theme of [
    { surfaces: { contained: { bg: 'tone(main)' } } },
    { palette: { brand: { main: 'tone(main)' } } },
    { typography_details: { h1: { letterSpacing: 'tone(main)' } } },
    { radii: { 1: 'tone(main)' } },
  ]) {
    assert.throws(() => generateThemeCss(theme), /UXD_TONE_CONTEXT/, JSON.stringify(theme));
    assert.throws(() => compile('.a {}', theme), /UXD_TONE_CONTEXT/, JSON.stringify(theme));
  }
  let caught;
  try { compile('.a {\n  color: tone(main);\n}'); } catch (error) { caught = error; }
  assert.ok(caught);
  assert.match(caught.reason || caught.message, /UXD_TONE_CONTEXT/);
  assert.equal(caught.line, 2);
});

// --- Audit T8: a per-tone variant only when the tone changes the value --------

test('T8: a per-tone variant is emitted only when the tone changes the value', () => {
  const theme = { palette: { brand: { main: '#111', dark: '#000', contrast: '#fff' } }, buttons: { cta: { base: { opacity: '0.9' }, states: { hover: { bg: 'tone(dark)', opacity: '0.6', border: '1px solid palette(error.main)' } } } } };
  const values = inspectButtonTheme(theme, 0);
  assert.equal(values['--uxdsl__button__cta-tone-brand-hover-bg'], 'var(--uxdsl__palette__brand-dark)');
  for (const name of ['--uxdsl__button__cta-tone-brand-hover-opacity', '--uxdsl__button__cta-tone-brand-hover-border', '--uxdsl__button__cta-tone-brand-base-opacity']) {
    assert.equal(values[name], undefined, `${name} is an identical copy and must not be emitted`);
  }
  assert.equal(values['--uxdsl__button__cta-hover-opacity'], '0.6');
  // The consumer keeps referencing the variant with the untoned fallback, so
  // an omitted variant resolves to the value the copy used to carry.
  const { states } = buttonDeclarations(theme, 'cta', 'brand');
  assert.equal(states.hover.opacity, 'var(--uxdsl__button__cta-tone-brand-hover-opacity, var(--uxdsl__button__cta-hover-opacity))');
});

test('T8: the default output loses every identical tone copy and nothing else', () => {
  const css = generateThemeCss(resolveTheme({}));
  const declarations = css.match(/--[\w-]+\s*:/g) || [];
  const toneDeclarations = declarations.filter((d) => /-tone-/.test(d));
  // Before T8: 745 declarations, 341 of them tone variants, 617 unique names.
  // Stability phase 5 then added two dark-mode palette values to the base
  // theme (`modes.dark.palette.warning.dark`, `modes.dark.palette.light.dark`),
  // each emitted once per dark-mode selector (+4), and populated `colors`
  // with the 49 literals the palette uses, 4 of which the gray scale already
  // held (+45), then added `focusvisible`/`disabled` to the three Button
  // roles (4 untoned each), `cursor` to the three Input disabled states and
  // the zero keys `spacing.0`/`borders.0` (+17 untoned; the 33 per-tone
  // `focusvisible` outlines count as tone variants): 745 + 66 untoned.
  // Stability phase 3 then removed the flat `typography` family (`--font-code`, -1).
  // The roles' borders then became Border tokens with the color in its own field:
  // `border-color` on the contained and outlined Surfaces and `underline-color` on the
  // underline Input (+3 untoned; every other edge color moved field, one for one).
  assert.equal(declarations.length, 814 - 341 - 1 + toneDeclarations.length);
  assert.ok(toneDeclarations.length > 0 && toneDeclarations.length < 341, `expected fewer than 341 tone variants, got ${toneDeclarations.length}`);
  // Every remaining variant differs from its untoned sibling.
  const map = Object.fromEntries([...css.matchAll(/(--uxdsl__(?:button|input)__[\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
  let checked = 0;
  for (const [name, value] of Object.entries(map)) {
    const match = name.match(/^(--uxdsl__(?:button|input)__[a-z0-9]+)-tone-[a-z0-9-]+?-(base|hover|active|focus|focusvisible|disabled|selected|readonly|invalid)-([\w-]+)$/);
    if (!match) continue;
    const untoned = `${match[1]}-${match[2]}-${match[3]}`;
    assert.ok(untoned in map, `${name} has no untoned sibling ${untoned}`);
    assert.notEqual(value, map[untoned], `${name} is identical to ${untoned} and should have been omitted`);
    checked++;
  }
  assert.ok(checked > 0);
});

test('T8: the contrast gate resolves through the fallback, so its verdict on the base theme is unchanged', () => {
  const { checkThemeContrast } = require('./helpers/ds-runtime');
  // Measured with no exceptions, so this pins what the engine resolves and
  // not what the shipped exception list happens to cover (stability phase 5
  // turned that list into patterns). The 111 are exactly the canvas-identity
  // tones drawn on the page (51 Button pairs among them, 13 of those the
  // hover colors re-measured under the `focusvisible` state the phase added);
  // the phase's value fixes removed every other failure (124 before them).
  // 116 since the underline Input's bottom edge is measured (it was not read
  // at all while the role's `border` was `none`): its focus color in the three
  // canvas-identity tones, 2 pairs in light mode and 3 in dark, the same class.
  const report = checkThemeContrast(resolveTheme());
  assert.equal(report.failures.filter((f) => f.family === 'button').length, 51);
  assert.equal(report.failures.length, 116);
  assert.equal(report.failures.filter((f) => f.family === 'input' && f.component === 'underline' && f.pair === 'border').length, 5);
  assert.ok(report.failures.every((f) => ['surface', 'light', 'dark'].includes(f.tone)));
  assert.deepEqual(report.failures.filter((f) => /unresolved/.test(f.reason || '')), []);
});

test('T8: making a value tone-independent at run time is a value change, not a structural one', () => {
  const runtime = require('./helpers/ds-runtime');
  const byId = new Map();
  const previous = globalThis.document;
  globalThis.document = {
    createElement(tag) { const attributes = {}; return { tagName: tag.toUpperCase(), id: '', textContent: '', setAttribute(n, v) { attributes[n] = v; }, getAttribute(n) { return n in attributes ? attributes[n] : null; } }; },
    getElementById(id) { return byId.get(id) || null; },
    head: { appendChild(node) { if (node.id) byId.set(node.id, node); return node; } },
  };
  try {
    require('../dist/ds-runtime/apply-theme').__resetThemeStateForTests();
    assert.equal(runtime.applyTheme({}, { replace: true }).ok, true);
    // contained.hover.bg goes from tone(dark) (a variant per tone family) to
    // a fixed color (none): no variant carries a value any more, and every
    // compiled reference falls back to the role's own variable. Each variant
    // the project's theme defined is reset to `initial`, so a copy of that
    // theme compiled into the CSS (`@uxdsl theme;`) cannot keep the old value.
    const result = runtime.applyTheme({ buttons: { contained: { states: { hover: { bg: '#123456' } } } } });
    assert.equal(result.ok, true, result.ok ? '' : result.error.message);
    const text = byId.get('uxdsl-theme').textContent;
    assert.doesNotMatch(text, /--uxdsl__button__contained-tone-[a-z]+-hover-bg:(?!\s*initial;)/);
    assert.match(text, /--uxdsl__button__contained-tone-primary-hover-bg:\s*initial;/);
  } finally {
    globalThis.document = previous;
  }
});
