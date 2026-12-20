// `uxdsl/next`: lets a Next.js app import `.uxdsl` files the way it imports
// `.scss` — a global stylesheet from the root layout (or `pages/_app`), CSS
// Modules (`*.module.uxdsl`) from any component — through `uxdsl/webpack`, the
// loader that runs compile().
//
//   // next.config.js
//   const { withUxdsl } = require('uxdsl/next');
//   module.exports = withUxdsl({ /* the app's own Next config */ });
//
// webpack (Next 13.5 and later; `--webpack` on Next 16): each of Next's own
// rules for `.scss` gets a `.uxdsl` twin. A rule that runs sass-loader is
// copied with `uxdsl/webpack` in sass-loader's place (and without
// resolve-url-loader, which rewrites Sass's output); a rule that only names
// `.scss` (the server's global-stylesheet rule, the error a global stylesheet
// imported from a component gets) names `.uxdsl` too. So a `.uxdsl` file goes
// through Next's own CSS pipeline: its PostCSS config, css-loader, CSS Modules
// and CSS extraction. The App Router recognizes a stylesheet by its path when
// it collects a server component's CSS for the browser (`regexCSS`:
// `.css`/`.scss`/`.sass`, a query allowed), so each `.uxdsl` request gets the
// query `?uxdsl.css`; without it the module builds and no CSS reaches the page.
//
// Turbopack (`turbopack.rules`, Next 15.3 and later; the default bundler of
// Next 16): `*.module.uxdsl` runs the loader as `*.module.css` and every other
// `*.uxdsl` as `*.css`. The first rule whose glob matches a file is the one
// applied, so the module rule comes first. The rules are added only when the
// Next.js the app resolves is 15.3 or later: an earlier Next warns about an
// unknown `turbopack` key.
//
// The theme is emitted where `@uxdsl theme;` is written, as everywhere: in the
// one global `.uxdsl` stylesheet, never in a CSS Module. The project's theme
// file is discovered from Next's project directory, as the CLI does.
import fs from 'fs';
import path from 'path';
import type { CompileConfig } from './compile';

/** Options passed to `uxdsl/webpack` under both bundlers. Turbopack hands
 * loader options to its workers as JSON, so they must be plain data. */
export interface UxdslNextOptions {
  /** A theme object used in place of the discovered theme file. */
  theme?: Record<string, unknown>;
  /** Custom properties provided outside UXDSL that the reference check should accept. */
  references?: Record<string, unknown>;
  /** `false` turns theme-file discovery off. */
  discoverTheme?: boolean;
  /** The directory the theme file is discovered in; Next's project directory by default. */
  configRoot?: string;
  /** Dart Sass options compile() validates: `silenceDeprecations`, `quietDeps`. */
  sass?: CompileConfig['sass'];
}

/** The parts of a Next.js config `withUxdsl` reads and extends. */
export interface NextConfigObject {
  webpack?: ((config: any, context: any) => any) | null;
  turbopack?: { rules?: Record<string, unknown>; [key: string]: unknown };
  [key: string]: unknown;
}
/** A next.config that exports a function of the phase. */
export type NextConfigFunction = (phase: string, context: { defaultConfig: NextConfigObject }) => NextConfigObject | Promise<NextConfigObject>;

/** The query a `.uxdsl` request gets under webpack, so Next's App Router counts it as a stylesheet. */
export const STYLESHEET_QUERY = '?uxdsl.css';

const LOADER = require.resolve('./webpack');

interface WebpackRule {
  test?: unknown;
  use?: unknown;
  oneOf?: WebpackRule[];
  [key: string]: unknown;
}

function loaderName(use: unknown): string {
  if (typeof use === 'string') return use;
  if (use && typeof use === 'object' && typeof (use as { loader?: unknown }).loader === 'string') return (use as { loader: string }).loader;
  return '';
}

// Next's tests for a `.scss` stylesheet read `(scss|sass)`:
// `/\.module\.(scss|sass)$/`, `/(?<!\.module)\.(scss|sass)$/`, alone or in an
// array with their `.css` counterpart. `/\.(css|scss|sass)$/` (the error for a
// stylesheet imported where none may be) does not, and is left as it is.
const SCSS = '(scss|sass)';
const namesScss = (test: unknown): test is RegExp => test instanceof RegExp && test.source.includes(SCSS);
const uxdslTwin = (test: RegExp): RegExp => new RegExp(test.source.replace(SCSS, 'uxdsl'), test.flags);

/** In one `oneOf` list: a `.uxdsl` twin before each rule that runs sass-loader, `.uxdsl` added to each other rule that names `.scss`. */
function twinScssRules(oneOf: WebpackRule[], loader: unknown): void {
  for (let i = oneOf.length - 1; i >= 0; i--) {
    const rule = oneOf[i];
    if (!rule || typeof rule !== 'object') continue;
    const tests = ([] as unknown[]).concat(rule.test ?? []);
    const scss = tests.filter(namesScss);
    if (!scss.length) continue;
    const use = ([] as unknown[]).concat(rule.use ?? []);
    if (use.some((entry) => /sass-loader/.test(loaderName(entry)))) {
      const css = use.filter((entry) => !/sass-loader|resolve-url-loader/.test(loaderName(entry)));
      const twin: WebpackRule = { ...rule, test: scss.length === 1 ? uxdslTwin(scss[0]) : scss.map(uxdslTwin), use: [...css, loader] };
      oneOf.splice(i, 0, twin);
    } else {
      rule.test = [...tests, ...scss.map(uxdslTwin)];
    }
  }
}

/** Adds `.uxdsl` to one of Next's webpack configs (client, server or edge). */
export function addUxdslWebpackRules(config: { module?: { rules?: unknown[] }; plugins?: unknown[] }, webpack: { NormalModuleReplacementPlugin: new (test: RegExp, fn: (resource: { request: string }) => void) => unknown }, options: UxdslNextOptions = {}): void {
  const loader = Object.keys(options).length ? { loader: LOADER, options } : LOADER;
  config.plugins = config.plugins || [];
  config.plugins.push(new webpack.NormalModuleReplacementPlugin(/\.uxdsl$/, (resource) => {
    resource.request += STYLESHEET_QUERY;
  }));
  for (const rule of config.module?.rules ?? []) {
    const oneOf = rule && typeof rule === 'object' ? (rule as WebpackRule).oneOf : undefined;
    if (Array.isArray(oneOf)) twinScssRules(oneOf, loader);
  }
}

/** The `turbopack.rules` entries for `.uxdsl`: CSS Modules first, then every other `.uxdsl` file as global CSS. */
export function uxdslTurbopackRules(options: UxdslNextOptions = {}): Record<string, { loaders: unknown[]; as: string }> {
  const loader = Object.keys(options).length ? { loader: LOADER, options } : LOADER;
  return {
    '*.module.uxdsl': { loaders: [loader], as: '*.module.css' },
    '*.uxdsl': { loaders: [loader], as: '*.css' },
  };
}

/** The version of the Next.js the app in `cwd` resolves, or null. */
export function resolvedNextVersion(cwd: string = process.cwd()): string | null {
  try {
    const file = require.resolve('next/package.json', { paths: [cwd] });
    const version = JSON.parse(fs.readFileSync(file, 'utf8')).version;
    return typeof version === 'string' ? version : null;
  } catch {
    return null;
  }
}

/** Whether a Next.js version reads `turbopack.rules`: 15.3 and later. */
export function supportsTurbopackRules(version: string | null): boolean {
  const match = version && /^(\d+)\.(\d+)/.exec(version);
  if (!match) return false;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return major > 15 || (major === 15 && minor >= 3);
}

function extend(nextConfig: NextConfigObject, options: UxdslNextOptions): NextConfigObject {
  const own = nextConfig.webpack;
  const extended: NextConfigObject = {
    ...nextConfig,
    webpack(config: any, context: any) {
      addUxdslWebpackRules(config, context.webpack, options);
      return typeof own === 'function' ? own(config, context) : config;
    },
  };
  if (supportsTurbopackRules(resolvedNextVersion(path.resolve(process.cwd())))) {
    const turbopack = nextConfig.turbopack || {};
    extended.turbopack = { ...turbopack, rules: { ...uxdslTurbopackRules(options), ...(turbopack.rules || {}) } };
  }
  return extended;
}

/**
 * The app's Next.js config, able to import `.uxdsl` files: a global stylesheet
 * (`import './styles.uxdsl'` in the root layout) and CSS Modules
 * (`import styles from './card.module.uxdsl'`), under webpack and Turbopack.
 * Takes the config object or a config function, and keeps the app's own
 * `webpack` function and `turbopack.rules` (a rule of the app's for the same
 * glob wins).
 */
export function withUxdsl(nextConfig?: NextConfigObject, options?: UxdslNextOptions): NextConfigObject;
export function withUxdsl(nextConfig: NextConfigFunction, options?: UxdslNextOptions): NextConfigFunction;
export function withUxdsl(nextConfig: NextConfigObject | NextConfigFunction = {}, options: UxdslNextOptions = {}): NextConfigObject | NextConfigFunction {
  if (typeof nextConfig === 'function') {
    return async (phase, context) => extend(await nextConfig(phase, context), options);
  }
  return extend(nextConfig, options);
}
