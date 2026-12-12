// A role's edge is drawn by the Border system: `border` names a Border token
// (width, style and that token's own color) and `border-color`, when the role
// defines it, is the color the edge is painted in. An Input's `underline` and
// `underline-color` are the same pair for the bottom edge. The base theme's
// roles used to spell their edges as literals (`1px solid palette(…)`), which
// a change to `borders` could not reach.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const postcss = require('postcss');
const exported = require('../dist/plugin');
const plugin = exported.default || exported;
const { resolveTheme } = require('../dist/default-theme');
const { surfaceDeclarations, inspectSurfaceTheme } = require('../dist/surfaces');
const { generateThemeCss } = require('../dist/ds-runtime/theme-generator');
const { checkThemeContrast } = require('../dist/ds-runtime/contrast');
const runtime = require('./helpers/ds-runtime');

const compile = (source, theme) => postcss([plugin(theme ? { theme } : {})]).process(source, { from: undefined });
/** The declarations of the one rule `selector` names, as [property, value] in emitted order. */
function ruleOf(css, selector) {
  const found = [];
  postcss.parse(css).walkRules((rule) => { if (rule.selector === selector) rule.walkDecls((d) => found.push([d.prop, d.value])); });
  return found;
}
const rootValue = (css, name) => {
  let value;
  postcss.parse(css).walkDecls(name, (d) => { if (value === undefined && d.parent.selector === ':root' && d.parent.parent.type === 'root') value = d.value; });
  return value;
};

test('the base roles draw their edge with a Border token and color it with border-color', async () => {
  const css = (await compile('@uxdsl theme;\n.card { @ds-surface(contained); }\n.note { @ds-surface(outlined); }\n.plain { @ds-surface(flat); }')).css;
  const card = ruleOf(css, '.card').map(([prop]) => prop);
  assert.deepEqual(card, ['padding', 'border-radius', 'background', 'color', 'border', 'border-color', 'box-shadow']);
  assert.equal(rootValue(css, '--uxdsl__surface__contained-border'), 'var(--uxdsl__border__1)');
  assert.equal(rootValue(css, '--uxdsl__surface__contained-border-color'), 'var(--uxdsl__palette__surface-dark)');
  assert.equal(rootValue(css, '--uxdsl__surface__outlined-border'), 'var(--uxdsl__border__1)');
  assert.equal(rootValue(css, '--uxdsl__surface__outlined-border-color'), 'var(--uxdsl__palette__neutral-main)');
  // Flat has no edge: `border(0)`, and no color to give it.
  assert.equal(rootValue(css, '--uxdsl__surface__flat-border'), 'var(--uxdsl__border__0)');
  assert.equal(rootValue(css, '--uxdsl__surface__flat-border-color'), undefined);
  assert.equal(ruleOf(css, '.plain').some(([prop]) => prop === 'border-color'), false);
});

test('a change to the Border token reaches every role that names it, at each breakpoint', () => {
  const theme = resolveTheme({ breakpoints: { xs: 0, md: 800 }, borders: { 1: 'xs(2px dashed color(gray.300)) md(4px dashed color(gray.300))' } });
  const css = generateThemeCss(theme);
  assert.equal(rootValue(css, '--uxdsl__border__1'), '2px dashed var(--uxdsl__color__gray-300)');
  // The roles still hold the reference, not a copy of the value.
  for (const width of [799, 800]) {
    const inspected = inspectSurfaceTheme(theme, width);
    assert.equal(inspected['--uxdsl__surface__contained-border'], 'var(--uxdsl__border__1)');
    assert.equal(inspected['--uxdsl__surface__outlined-border'], 'var(--uxdsl__border__1)');
  }
  assert.match(css, /@media[^{]*800px[^{]*\{\s*:root\s*\{[^}]*--uxdsl__border__1: 4px dashed/);
  assert.equal(rootValue(css, '--uxdsl__input__underline-base-underline'), 'var(--uxdsl__border__1)');
});

test('a tone on outlined colors the role\'s own edge; the width and style stay the role\'s', async () => {
  const theme = resolveTheme();
  const toned = surfaceDeclarations(theme, 'outlined', 'primary');
  assert.equal(toned.border, 'var(--uxdsl__surface__outlined-border)');
  assert.equal(toned['border-color'], 'var(--uxdsl__palette__primary-main)');
  const css = (await compile('.x { @ds-surface(outlined primary); }')).css;
  const props = ruleOf(css, '.x');
  const at = (name) => props.findIndex(([prop]) => prop === name);
  assert.ok(at('border') >= 0 && at('border') < at('border-color'), css);
  assert.doesNotMatch(css, /1px solid/);
  // Flat keeps having no edge color under a tone; contained keeps its own.
  assert.equal(surfaceDeclarations(theme, 'flat', 'primary')['border-color'], undefined);
  assert.equal(surfaceDeclarations(theme, 'contained', 'primary')['border-color'], 'var(--uxdsl__surface__contained-border-color)');
});

test('the edge fields are emitted in cascade order, whatever order the theme wrote them in', async () => {
  const theme = resolveTheme({
    buttons: { late: { surface: 'flat', base: { 'border-color': 'palette(primary.main)', bg: 'transparent', border: 'border(2)' }, states: { hover: { 'border-color': 'palette(primary.dark)', border: 'border(3)' } } } },
    inputs: { late: { surface: 'flat', base: { 'underline-color': 'palette(primary.main)', 'border-color': 'palette(error.main)', underline: 'border(2)', border: 'border(1)' } } },
  });
  const css = (await compile('.b { @ds-button(late); }\n.i { @ds-input(late); }', theme)).css;
  const order = (selector, names) => { const props = ruleOf(css, selector).map(([prop]) => prop); return names.map((name) => props.lastIndexOf(name)); };
  const button = order('.b', ['border', 'border-color']);
  assert.ok(button[0] >= 0 && button[0] < button[1], `button: ${button}`);
  // A state rule holds only its own fields: there the theme's key order alone would decide.
  const hover = css.match(/\.b:hover[^{]*\{([^}]*)\}/)[1];
  assert.ok(hover.indexOf('border:') >= 0 && hover.indexOf('border:') < hover.indexOf('border-color:'), hover);
  const input = order('.i', ['border', 'border-color', 'border-bottom', 'border-bottom-color']);
  assert.ok(input.every((index) => index >= 0), `input: ${input}`);
  assert.deepEqual([...input].sort((a, b) => a - b), input, `input: ${input}`);
});

test('a state recolors the edge without restating its width and style', async () => {
  const css = (await compile('.b { @ds-button(outlined); }\n.i { @ds-input(outlined); }\n.u { @ds-input(underline); }')).css;
  const hover = css.match(/\.b:hover[^{]*\{([^}]*)\}/)[1];
  assert.match(hover, /border-color:/);
  assert.doesNotMatch(hover, /border:/);
  const focus = css.match(/\.i:focus\s*\{([^}]*)\}/)[1];
  assert.match(focus, /border-color:/);
  assert.doesNotMatch(focus, /border:/);
  const underlineFocus = css.match(/\.u:focus\s*\{([^}]*)\}/)[1];
  assert.match(underlineFocus, /border-bottom-color:/);
  assert.doesNotMatch(underlineFocus, /border-bottom:|border:/);
});

test('two Surface roles whose fields spell one variable name collide instead of one replacing the other', () => {
  // `card` inherits contained's border-color; `card-border` inherits its color:
  // both would be --uxdsl__surface__card-border-color.
  assert.throws(
    () => generateThemeCss(resolveTheme({ surfaces: { card: { bg: 'transparent' }, 'card-border': { bg: 'transparent' } } })),
    /UXD_SURFACE_NAME_COLLISION: "card-border\.color" and "card\.border-color" both produce card-border-color/,
  );
  // Roles that spell different names are not touched.
  assert.doesNotThrow(() => generateThemeCss(resolveTheme({ surfaces: { card: { bg: 'transparent' }, 'card-edge': { bg: 'transparent' } } })));
});

test('applyTheme: an edge color is a value; a role gaining an edge color is a structural change', () => {
  const byId = new Map();
  const doc = {
    createElement: (tagName) => ({ tagName: tagName.toUpperCase(), id: '', textContent: '', setAttribute() {}, getAttribute: () => null }),
    getElementById: (id) => byId.get(id) || null,
    head: { appendChild(node) { if (node.id) byId.set(node.id, node); return node; } },
  };
  const previous = globalThis.document;
  globalThis.document = doc;
  try {
    assert.equal(runtime.applyTheme({}, { replace: true }).ok, true);
    const value = runtime.applyTheme({ surfaces: { contained: { 'border-color': 'palette(primary.main)' } }, borders: { 1: 'xs(3px solid color(gray.300))' } });
    assert.equal(value.ok, true, value.ok ? '' : value.error.message);
    const css = doc.getElementById(runtime.DEFAULT_THEME_STYLE_ID).textContent;
    assert.match(css, /--uxdsl__surface__contained-border-color: var\(--uxdsl__palette__primary-main\)/);
    assert.match(css, /--uxdsl__border__1: 3px solid/);
    const structure = runtime.applyTheme({ surfaces: { flat: { 'border-color': 'palette(primary.main)' } } });
    assert.equal(structure.ok, false);
    assert.equal(structure.error.code, 'UXD_THEME_STRUCTURE');
  } finally {
    if (previous === undefined) delete globalThis.document; else globalThis.document = previous;
  }
});

test('the contrast check reads the edge the cascade leaves: the color longhand, not the token\'s own color', () => {
  const pairs = (theme, family, component) => checkThemeContrast(theme).checked
    .filter((c) => c.family === family && c.component === component && c.pair === 'border' && c.mode === 'light' && c.tone === null && c.state === 'base');
  // The role's edge color is what is measured…
  const faint = resolveTheme({ surfaces: { outlined: { 'border-color': '#fdfdfd' } } });
  const faintPair = pairs(faint, 'surface', 'outlined')[0];
  assert.ok(faintPair && faintPair.ratio !== null && faintPair.ratio < faintPair.required, JSON.stringify(faintPair));
  // …and the same token with a strong color passes, so the Border token's own color did not decide.
  const strong = resolveTheme({ surfaces: { outlined: { 'border-color': '#000000' } } });
  const strongPair = pairs(strong, 'surface', 'outlined')[0];
  assert.ok(strongPair.ratio >= strongPair.required, JSON.stringify(strongPair));
  // An underline is the bottom edge, with its own color.
  const underline = resolveTheme({ inputs: { underline: { base: { 'underline-color': '#fdfdfd' } } } });
  const underlinePairs = pairs(underline, 'input', 'underline');
  assert.ok(underlinePairs.some((c) => c.ratio !== null && c.ratio < c.required), JSON.stringify(underlinePairs));
  // A role with no edge (`border(0)`) has nothing to fail, whatever color it is given.
  const none = resolveTheme({ surfaces: { flat: { 'border-color': '#fdfdfd' } } });
  assert.equal(checkThemeContrast(none).failures.filter((f) => f.family === 'surface' && f.component === 'flat' && f.pair === 'border').length, 0);
});
