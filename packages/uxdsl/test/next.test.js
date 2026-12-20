'use strict';

// `uxdsl/next`: withUxdsl(nextConfig) on configs shaped like the ones Next.js
// hands its `webpack` function, the Turbopack rules and the version that gates
// them, and the TypeScript declarations of `.uxdsl` imports, checked by the
// TypeScript compiler against the built declaration files. The real builds
// (Next 13.5 and 16, webpack and Turbopack, in Chrome) are fixtures/next-adapter.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { temporaryDirectory } = require('./helpers/temporary-directory');

const PKG_DIR = path.resolve(__dirname, '..');
const next = require('../dist/next');
const { withUxdsl } = require('uxdsl/next');
const LOADER = require.resolve('../dist/webpack');

class FakeReplacementPlugin {
  constructor(test, fn) { this.test = test; this.fn = fn; }
}
const context = { webpack: { NormalModuleReplacementPlugin: FakeReplacementPlugin } };

const loader = (name) => ({ loader: `/app/node_modules/next/dist/${name}`, options: {} });
const EXTRACT = loader('compiled/mini-css-extract-plugin/loader.js');
const CSS = loader('build/webpack/loaders/css-loader/src/index.js');
const POSTCSS = loader('build/webpack/loaders/postcss-loader/src/index.js');
const RESOLVE_URL = loader('build/webpack/loaders/resolve-url-loader/index.js');
const SASS = loader('compiled/sass-loader/cjs.js');
const FLIGHT = loader('build/webpack/loaders/next-flight-css-loader.js');

/** The rules of a Next.js webpack config that decide what a stylesheet import does, in Next 16's shape. */
function nextConfig() {
  return {
    plugins: [{ name: 'existing' }],
    module: {
      rules: [
        { test: /\.m?js$/, use: 'next-swc-loader' },
        {
          oneOf: [
            { test: /\.(css|scss|sass)$/, use: 'error-loader' },
            { test: /\.module\.css$/, issuerLayer: { or: ['rsc'] }, sideEffects: true, use: [FLIGHT, EXTRACT, CSS, POSTCSS] },
            { test: /\.module\.(scss|sass)$/, issuerLayer: { or: ['rsc'] }, sideEffects: true, use: [FLIGHT, EXTRACT, CSS, POSTCSS, RESOLVE_URL, SASS] },
            { test: [/\.module\.css$/, /\.module\.(scss|sass)$/], use: 'error-loader' },
            { test: [/(?<!\.module)\.css$/, /(?<!\.module)\.(scss|sass)$/], use: [FLIGHT] },
            { test: /(?<!\.module)\.(scss|sass)$/, issuerLayer: { not: ['rsc'] }, sideEffects: true, use: [EXTRACT, CSS, POSTCSS, RESOLVE_URL, SASS] },
            { type: 'asset/resource' },
          ],
        },
      ],
    },
  };
}
const oneOf = (config) => config.module.rules[1].oneOf;
const matches = (rule, file) => [].concat(rule.test || []).some((re) => re.test(file));
const names = (use) => use.map((entry) => (typeof entry === 'string' ? entry : entry.loader));

test('webpack: a rule that runs sass-loader gets a .uxdsl twin before it, with uxdsl/webpack in sass-loader\'s place', () => {
  const config = nextConfig();
  withUxdsl({}).webpack(config, context);
  const rules = oneOf(config);
  assert.equal(rules.length, 9, 'two twins added');

  const moduleTwin = rules[2];
  assert.equal(String(moduleTwin.test), String(/\.module\.uxdsl$/));
  assert.deepEqual(names(moduleTwin.use), names([FLIGHT, EXTRACT, CSS, POSTCSS]).concat(LOADER), 'resolve-url-loader and sass-loader gone, the loader last');
  assert.deepEqual(moduleTwin.issuerLayer, { or: ['rsc'] }, 'the rule\'s conditions are kept');
  assert.equal(moduleTwin.sideEffects, true);
  assert.equal(String(rules[3].test), String(/\.module\.(scss|sass)$/), 'the .scss rule itself follows, unchanged');
  assert.equal(names(rules[3].use).at(-1), SASS.loader);

  const globalTwin = rules[6];
  assert.equal(String(globalTwin.test), String(/(?<!\.module)\.uxdsl$/));
  assert.ok(matches(globalTwin, '/app/app/style.uxdsl') && !matches(globalTwin, '/app/app/card.module.uxdsl'));
  assert.deepEqual(names(globalTwin.use), names([EXTRACT, CSS, POSTCSS]).concat(LOADER));
});

test('webpack: a rule that names .scss without sass-loader names .uxdsl too; every other rule is left as it is', () => {
  const config = nextConfig();
  const before = nextConfig();
  withUxdsl({}).webpack(config, context);
  const rules = oneOf(config);
  const serverGlobal = rules.find((rule) => Array.isArray(rule.test) && names([].concat(rule.use)).includes(FLIGHT.loader) && rule.use.length === 1);
  assert.deepEqual(serverGlobal.test.map(String), ['/(?<!\\.module)\\.css$/', '/(?<!\\.module)\\.(scss|sass)$/', '/(?<!\\.module)\\.uxdsl$/']);
  const moduleError = rules.find((rule) => rule.use === 'error-loader' && Array.isArray(rule.test));
  assert.ok(matches(moduleError, '/app/x.module.uxdsl'), 'a CSS Module imported where none may be gets Next\'s own error');
  assert.equal(String(rules[0].test), String(/\.(css|scss|sass)$/), '/\\.(css|scss|sass)$/ does not read (scss|sass) and is untouched');
  assert.equal(String(rules[1].test), String(/\.module\.css$/));
  assert.deepEqual(config.module.rules[0], before.module.rules[0], 'a rule outside oneOf is untouched');
  assert.deepEqual(rules.at(-1), { type: 'asset/resource' });
});

test('webpack: each .uxdsl request gets the query the App Router recognizes as a stylesheet', () => {
  const config = nextConfig();
  withUxdsl({}).webpack(config, context);
  assert.equal(config.plugins[0].name, 'existing', 'the plugins already there stay');
  const plugin = config.plugins.find((entry) => entry instanceof FakeReplacementPlugin);
  assert.ok(plugin.test.test('./style.uxdsl') && !plugin.test.test('./style.scss') && !plugin.test.test('./style.uxdsl?inline'));
  const resource = { request: './style.uxdsl' };
  plugin.fn(resource);
  assert.equal(resource.request, './style.uxdsl?uxdsl.css');
  assert.match(resource.request, /\.(css|scss|sass)(\?.*)?$/, 'Next\'s regexCSS matches it');
});

test('webpack: the app\'s own webpack function runs after, on the extended config, and decides the result', () => {
  const seen = [];
  const replaced = { replaced: true };
  const config = nextConfig();
  const result = withUxdsl({ webpack(received, ctx) { seen.push(oneOf(received).length, ctx === context); return replaced; } }).webpack(config, context);
  assert.deepEqual(seen, [9, true]);
  assert.equal(result, replaced);
  assert.equal(withUxdsl({ webpack: null }).webpack(nextConfig(), context).module.rules.length, 2, 'webpack: null is no function');
});

test('the app\'s other config keys are kept as they are', () => {
  const images = { unoptimized: true };
  const config = withUxdsl({ output: 'export', images, reactStrictMode: true });
  assert.equal(config.output, 'export');
  assert.equal(config.images, images);
  assert.equal(config.reactStrictMode, true);
  assert.equal(typeof withUxdsl().webpack, 'function', 'no argument is an empty config');
});

test('options reach uxdsl/webpack as its loader options, under webpack and Turbopack', () => {
  const options = { discoverTheme: false, theme: { palette: { primary: { main: '#0055aa' } } } };
  const config = nextConfig();
  withUxdsl({}, options).webpack(config, context);
  const twin = oneOf(config).find((rule) => String(rule.test) === String(/\.module\.uxdsl$/));
  assert.deepEqual(twin.use.at(-1), { loader: LOADER, options });
  assert.deepEqual(next.uxdslTurbopackRules(options)['*.uxdsl'].loaders, [{ loader: LOADER, options }]);
  assert.deepEqual(next.uxdslTurbopackRules()['*.uxdsl'].loaders, [LOADER], 'no options: the bare loader path');
});

test('a config function stays a function of the phase; its result, awaited, is extended', async () => {
  const fn = withUxdsl(async (phase, { defaultConfig }) => ({ output: phase, base: defaultConfig.base }));
  assert.equal(typeof fn, 'function');
  const config = await fn('phase-production-build', { defaultConfig: { base: 1 } });
  assert.equal(config.output, 'phase-production-build');
  assert.equal(config.base, 1);
  assert.equal(typeof config.webpack, 'function');
  const sync = await withUxdsl(() => ({ output: 'export' }))('phase-development-server', { defaultConfig: {} });
  assert.equal(sync.output, 'export');
});

test('Turbopack rules: the module glob first, as *.module.css; every other .uxdsl as *.css', () => {
  const rules = next.uxdslTurbopackRules();
  assert.deepEqual(Object.keys(rules), ['*.module.uxdsl', '*.uxdsl'], 'the first glob that matches a file wins, so the module rule comes first');
  assert.equal(rules['*.module.uxdsl'].as, '*.module.css');
  assert.equal(rules['*.uxdsl'].as, '*.css');
});

test('Turbopack rules are added only for Next.js 15.3 and later (an earlier Next warns about the key)', () => {
  for (const [version, expected] of [['13.5.1', false], ['14.2.35', false], ['15.2.9', false], ['15.3.0', true], ['15.5.31', true], ['16.5.3', true], ['17.0.0-canary.1', true], [null, false], ['canary', false]]) {
    assert.equal(next.supportsTurbopackRules(version), expected, String(version));
  }
});

test('withUxdsl reads the Next.js version the app resolves; the app\'s own Turbopack rules and keys are kept, its rule for a glob wins', (t) => {
  const appWith = (version) => {
    const dir = temporaryDirectory('uxdsl-next-version-', t);
    fs.mkdirSync(path.join(dir, 'node_modules/next'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'node_modules/next/package.json'), JSON.stringify({ name: 'next', version }));
    return dir;
  };
  const cwd = process.cwd();
  try {
    process.chdir(appWith('14.2.35'));
    assert.equal(next.resolvedNextVersion(), '14.2.35');
    assert.equal(withUxdsl({}).turbopack, undefined, 'Next 14: no turbopack key');

    process.chdir(appWith('16.5.3'));
    const svg = { loaders: ['@svgr/webpack'], as: '*.js' };
    const mine = { loaders: ['my-loader'], as: '*.css' };
    const config = withUxdsl({ turbopack: { resolveAlias: { a: 'b' }, rules: { '*.svg': svg, '*.uxdsl': mine } } });
    assert.deepEqual(config.turbopack.resolveAlias, { a: 'b' });
    assert.equal(config.turbopack.rules['*.svg'], svg);
    assert.equal(config.turbopack.rules['*.uxdsl'], mine, 'the app\'s rule for the same glob wins');
    assert.deepEqual(config.turbopack.rules['*.module.uxdsl'], next.uxdslTurbopackRules()['*.module.uxdsl']);
    assert.deepEqual(withUxdsl({}).turbopack.rules, next.uxdslTurbopackRules());
  } finally {
    process.chdir(cwd);
  }
  assert.equal(next.resolvedNextVersion(path.parse(cwd).root), null, 'no Next.js resolvable: null');
});

/** Type-checks `source` as app/page.ts of a project that installed this package, under TypeScript's strict side-effect import checking. */
function typeCheck(t, source) {
  const dir = temporaryDirectory('uxdsl-next-types-', t);
  fs.mkdirSync(path.join(dir, 'node_modules'));
  fs.symlinkSync(PKG_DIR, path.join(dir, 'node_modules/uxdsl'), 'junction');
  const file = path.join(dir, 'page.ts');
  fs.writeFileSync(file, source);
  const program = ts.createProgram([file], {
    noEmit: true, strict: true, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022, types: [], noUncheckedSideEffectImports: true,
  });
  return ts.getPreEmitDiagnostics(program).map((d) => `TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
}

const PAGE = `import './style.uxdsl';
import styles from './card.module.uxdsl';
export const card: string = styles.card;
`;

test('TypeScript: `/// <reference types="uxdsl/next" />` declares a global .uxdsl import and a CSS Module\'s class names', (t) => {
  assert.deepEqual(typeCheck(t, `/// <reference types="uxdsl/next" />\n${PAGE}`), []);
});

test('TypeScript: importing uxdsl/next (as a next.config.ts does) brings the same declarations', (t) => {
  assert.deepEqual(typeCheck(t, `import { withUxdsl } from 'uxdsl/next';\nexport const config = withUxdsl({});\n${PAGE}`), []);
});

test('TypeScript, control: without uxdsl/next both imports fail (the global stylesheet is TS2307 in TypeScript 5, TS2882 in 7)', (t) => {
  const errors = typeCheck(t, PAGE);
  assert.ok(errors.some((e) => /^TS(2307|2882):.*'\.\/style\.uxdsl'/.test(e)), errors.join('\n'));
  assert.ok(errors.some((e) => /^TS2307:.*'\.\/card\.module\.uxdsl'/.test(e)), errors.join('\n'));
});
