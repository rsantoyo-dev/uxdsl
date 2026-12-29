# uxdsl

<p align="center">
  <img src="https://raw.githubusercontent.com/rsantoyo-dev/uxdsl/main/packages/uxdsl/assets/logo-uxdsl.png" alt="UXDSL logo" width="120" />
</p>

> **UXDSL** — a CSS dialect where breakpoints belong to the theme, not to
> components. One package: the compiler (a PostCSS plugin), the CLI, the Vite
> plugin, the Webpack loader and the browser theme runtime.

[![npm version](https://img.shields.io/npm/v/uxdsl.svg)](https://www.npmjs.com/package/uxdsl)
[![License](https://img.shields.io/npm/l/uxdsl.svg)](LICENSE)

<p align="center">
  <a href="https://uxdsl.io/">
    <img src="https://img.shields.io/badge/Read_Full_Documentation-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Read Full Documentation" />
  </a>
</p>

---

## Overview

`uxdsl` compiles `.uxdsl` files to plain CSS. A `.uxdsl` file is SCSS plus a
design-system engine inspired by Material UI's theme engine: Dart Sass
compiles the SCSS, then UXDSL resolves the theme's tokens, responsive values
and component directives in its output. Use it through its CLI
(`uxdsl build`), the Vite plugin (`uxdsl/vite`) or the Webpack loader
(`uxdsl/webpack`), which all run that pipeline, `compile()`. In Next.js,
`withUxdsl` from `uxdsl/next` lets the app import `.uxdsl` files directly
(`import './styles.uxdsl'` in the root layout, CSS Modules in components),
through that loader, under webpack and Turbopack
([guide](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/next.md)).
The PostCSS plugin (`uxdsl/postcss`) compiles CSS plus UXDSL on its own,
without Sass.

## Install

Use Node.js 20.19 or later. UXDSL requires `postcss@^8.4.31` as a peer
dependency. npm 7+ normally installs a compatible version automatically.

**Existing projects with an older PostCSS 8 pin** should update it first.
For example, a Next.js starter on StackBlitz with `"postcss": "8.4.30"` in
`package.json` will hit `ERESOLVE`. Run `npm install "postcss@^8.4.31"`
before the commands below. This allows compatible 8.x updates.

```bash
npm i -D uxdsl
npx uxdsl init
npx uxdsl build
```

If your package manager skips peer dependencies, install PostCSS explicitly
with `npm install -D "postcss@^8.4.31"`. `vite` (`>=4`) and
`webpack` (`^5`) are optional peers: only the adapter you use needs its bundler.
`npm audit` reports 0 vulnerabilities both for a fresh `npm i -D uxdsl` and
for the lockfile this package is built and tested from (release-gate checks
`AUDIT` and `AUDIT-lock`). `sass` (Dart Sass, the pure-JavaScript package)
arrives with `uxdsl` as a regular dependency and is loaded only when a file is
compiled through Dart Sass, never by the PostCSS plugin used alone
(`uxdsl/postcss`).

`init` scaffolds a `uxdsl.config.cjs`, `src/styles.uxdsl` and the generated
entry with its `uxdsl-theme.uxdsl` (no `uxdsl.theme.json`: the default theme is
built in); `build` compiles the entry once
to a plain `.css` file you import from your app like any other stylesheet.
`npx uxdsl build --watch` recompiles as you edit (it follows every entry and
every file Dart Sass loaded, and the config's `watch` globs add paths —
"Watch mode" in the CLI guide). A theme file created, edited or deleted while
it runs is picked up too, under any of its names. See
[the CLI guide](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md) for the full setup
(Next.js/Vite detection, `uxdsl:build`/`uxdsl:watch` scripts, multi-entry
projects).

The CLI prints a compile error at the author's file, line and column, then a
frame of the author's source: Dart Sass's own frame and stack for `UXD_SASS`,
PostCSS's for a UXDSL error. It does so in a one-shot build and under
`--watch`, where every failed build of the session, the first one included,
prints `[uxdsl] build failed:` and leaves the last good CSS on disk (on
Windows, a build whose output file another process is reading at that moment
fails as `build failed: EPERM: operation not permitted, rename …`, and the
next change builds again). Every
`compile()` warning (Dart Sass's deprecations and `@warn`,
`UXD_FUNCTION_SHADOWED`, `UXD_MODULE_ISOLATION`, the plugin's) prints once per build as
`[uxdsl] Warning: <file>:<line>:<column>: <text>` (one without a position,
such as Dart Sass's summary of the deprecations it omitted, once for each
entry that reports it), and the build config's
`sass` key (`{ silenceDeprecations?, quietDeps? }`, checked when the config
loads) passes Dart Sass options to every entry. `--watch` starts from the
first build's dependency graph and follows every entry and every file Dart
Sass loaded (a `.scss` partial, a file outside the entry's directory or in
`node_modules`), so a change rebuilds only the entries that load the file,
once (a save that makes an entry start loading a file too, unless that file
was written within moments of the save), and restoring such a file, or a
directory of them, after deleting it rebuilds them; a
partial a build could not find is noticed when it appears only where a
`watch` pattern matches it. `init` and `generate-entry` write an entry that
loads each `.uxdsl` file with its own
`@use '<path>.uxdsl' as <namespace>;` (a `%`,
`#`, `?`, `'` or `\` in the path percent-encoded), every namespace unique
(`generate-entry --first a,b` lists those files first), so
each file is its own Sass module and `@use`s what it reads from another, `as *`
or with each member written through the namespace (under a namespaced `@use`
a function called by its bare name stays in the CSS, with no error but a
`UXD_MODULE_ISOLATION` warning);
`generate-entry` warns once when it replaces an entry that listed its files
with `@import`. `uxdsl/vite` and `uxdsl/webpack` take the same `sass` option,
which `compile()` validates, and report each warning as
`<file>:<line>:<column>: <text>`, the file relative to Vite's root or to
webpack's `rootContext`; after a failed compile, both rebuild the module when the file
at fault, a file the module's last successful compile loaded or the theme file is saved, and
their errors carry the location and the frame (Vite's `loc` and `frame`,
webpack's message); `uxdsl/webpack` hands
css-loader a map whose sources are absolute paths, so the map webpack emits
names each `.uxdsl` file at its path whatever the working directory. The CLI guide's
[`generate-entry`](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md#generate-entry),
[Watch mode](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md#watch-mode)
and [Diagnostics](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md#diagnostics)
sections describe each of these, its
[Next.js section](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md#nextjs-css-modules-written-in-uxdsl)
how to write a CSS Module in `.uxdsl`, and the migration guide's
"Regenerate the entry" item
([beta.9 — Sass inside compile()](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/migration.md#beta9--sass-inside-compile))
what a regenerated entry changes in a project.

`generate-entry` writes each path with its `.uxdsl` extension, so a `.scss`
file of the same name beside it is never the one loaded, makes each namespace
from the file's path relative to `--src`, lists the files by path unless
`--first` names files to load first, leaves out only its own output file and
the `--exclude` names, and records its invocation in the entry's header,
which `generate-entry` with no arguments runs again for each entry of the
build config (for the file the defaults write when no entry of the config
records one), writing an entry only when its content changes; `build --watch`
runs it again when a `.uxdsl` file is added or removed under its `--src`,
before it rebuilds, so a new component needs no command.

`generate-entry` also writes `uxdsl-theme.uxdsl` next to the entry, a file
whose one statement is `@uxdsl theme;` (its comments are Sass's silent ones,
so none reaches the CSS), and loads it as the entry's first `@use`
(`@use './uxdsl-theme.uxdsl' as uxdsl-theme;`, before every `--first` file):
the theme is emitted there, before every listed file. The scan never lists
that path, and the namespace `uxdsl-theme` is its own (a file whose namespace
would be the same takes `uxdsl-theme-2`); a file at that path that
`generate-entry` did not write is refused, and so is a `--first` item naming
it. `--no-theme` writes neither the file nor the line, for an entry whose CSS
reads tokens another entry defines; it is recorded with the invocation, so
`generate-entry` with no arguments and `build --watch` keep it, and it leaves
a generated theme file already there as it is. An entry recorded without it
gains the theme file on its next regeneration. `build --watch` writes the theme
file again when it is deleted, wherever it lies, before it rebuilds once; a
change to it is built as written. `init` writes the pair through
`generate-entry`, and `init --multi` writes `@uxdsl theme;` in its theme entry,
`src/theme.uxdsl`.

## From SCSS: rename and keep building

UXDSL is to SCSS what TypeScript is to JavaScript: every SCSS file is a valid
UXDSL file, except in two cases that
[`compile.md`](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/compile.md#sass-inside-compile)
documents: a `$variable` Sass keeps as written fails as `UXD_SASS_CONTEXT`,
and text Sass prints that is not CSS fails as a parse error. Dart Sass compiles a `.uxdsl` file first, so `@use`,
mixins, functions, maps, nesting and the rest of Sass work as they always
have, and UXDSL's tokens, responsive values and directives are there when you
want them. No name is reserved: a project `@function` named like a UXDSL function
(`space()`, `md()`) keeps working, and the build warns, once per definition,
with `UXD_FUNCTION_SHADOWED`, that it hides the token of that name. Each
`@debug` Sass evaluates is a warning at its rule, `UXD_SASS_WARNING: DEBUG: …`,
and a misspelled function with a dotted key (`palete(primary.main)`) in a
declaration's value names the function meant, as it does through the PostCSS plugin, even in a mixin nothing
includes. Where a file loaded with `@use` does not see another file's
`@function`, the call Dart Sass leaves in the CSS as written warns
`UXD_MODULE_ISOLATION` at the call; `@use` that file `as *` there, or call the
function through its namespace (a private one, whose name starts with `-` or
`_`, renamed first). So does, at its definition, a function named
like a UXDSL function that no call of the build reaches, while a file that
does not see it calls its bare name and gets the token, and, at the
declaration, a module's `!default` that applies although an earlier file of
settings set the variable (configure the module with `@use … with (…)`).

1. **Rename** each `.scss` file to `.uxdsl`. Rename it rather than copy it: a
   `.scss` twin beside a `.uxdsl` file makes `@use './card'` ambiguous (Dart
   Sass's `It's not clear which file to import`).
2. **Build** it with
   `npx uxdsl build --entry src/main.uxdsl --out dist/main.css` (or `entry`
   and `outFile` in `uxdsl.config.cjs`), or import it through `uxdsl/vite` or
   `uxdsl/webpack`. The three run Dart Sass and give Dart Sass's CSS. The PostCSS plugin used alone (`uxdsl/postcss`)
   compiles CSS plus UXDSL and no Sass, so it is not the way in for an SCSS
   project.
3. **Change one value to a token** when you are ready — `$brand` becomes
   `palette(primary.main)` — and go on one value at a time. A token is a
   string to Sass, so a value that went through `darken()` or `rgba()`
   becomes a CSS operation on the token: `palette(primary.main, 0.5)`,
   `color-mix()` or `calc()`.

```scss
// src/card.uxdsl: src/card.scss, renamed
@use 'sass:math';

$gutter: 16px;

.card {
  padding: math.div($gutter, 2);
  color: palette(primary.main); // was $brand: one value is a theme token now

  &__title {
    font-weight: 600;
  }
}
```

compiles to:

<!-- doc-example: output -->
```css
.card {
  padding: 8px;
  color: var(--uxdsl__palette__primary-main);
}
.card__title {
  font-weight: 600;
}
```

Two limits:

- **A `.scss` file that a host compiles with its own Sass cannot carry
  UXDSL's dotted tokens, `color()` tokens or directives.** Next.js compiles
  a `.module.scss` with its own Sass, which stops at `palette(primary.main)`
  (`expected "("`) and at `color(white)` (`$description: white is not a
  string.`), and writes `@ds-surface(contained)` as
  `@ds-surface (contained)`, which `uxdsl/postcss` refuses
  (`UXD_SURFACE_ARGUMENT`). Write the module in `.uxdsl` and let the CLI
  compile it to a `.module.css`
  ([the CLI guide's Next.js section](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md#nextjs-css-modules-written-in-uxdsl)).
- **`~pkg` imports become `pkg:` or a bare path.** `@use '~kit/tokens'` is
  `UXD_SASS: Can't find stylesheet to import.`: write `@use 'pkg:kit/tokens'`
  or `@use 'kit/tokens'`.

Where `compile()` differs from plain Dart Sass — the three things in Dart
Sass's output it does not keep as printed (a `# sourceMappingURL=` comment,
which it removes, and a `$variable` Sass keeps as written or text Sass prints
that is not CSS, which fail), the recorded differences of functions named
like UXDSL's, how files are found, and what each file extension decides — is
in the `compile()` guide's
[Sass inside `compile()`](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/compile.md#sass-inside-compile).

## Entry points

| Import | What it is |
| --- | --- |
| `uxdsl` | `compile()` (the one pipeline every integration runs), `resolveTheme`, `DEFAULT_THEME`, `defineConfig`, and the types (`UxdslTheme`, `UxdslConfig`, `UxdslOptions`, …) |
| `uxdsl/postcss` | the PostCSS plugin: `uxdsl({ theme?, references?, discoverTheme?, configRoot? })` |
| `uxdsl/vite` | the Vite plugin ([guide](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/vite.md)) |
| `uxdsl/webpack` | the Webpack loader ([guide](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/webpack.md)) |
| `uxdsl/next` | `withUxdsl(nextConfig, options?)`: a Next.js app imports `.uxdsl` files, under webpack and Turbopack, and its types declare `*.uxdsl` and `*.module.uxdsl`; from 0.5.0-beta.9.1 ([guide](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/next.md)) |
| `uxdsl/runtime` | the browser theme API — `applyTheme`, `getAppliedTheme`, `resetTheme`, `subscribeTheme`, `loadPersistedTheme`; it does not import PostCSS |
| `uxdsl/theme` | the theme model, isomorphic — `resolveTheme`, `deepMergeTheme`, `validateTheme`, `generateThemeCss`, `checkThemeContrast`, `googleFontsImportUrls`, `KNOWN_THEME_FAMILIES`, `DEFAULT_BREAKPOINTS` |
| `uxdsl/language` | for editors — `resolveResponsiveValue`, `responsiveEntries`, `inspectResponsiveValue`, `validateResponsiveExpression`, `getToneFamilies`, `LANGUAGE_COMPLETIONS`, `KNOWN_CSS_FUNCTIONS`, `DIAGNOSTIC_CODES` |
| `uxdsl/config` | `defineConfig`, theme-file discovery (`discoverThemeAsync`/`Sync`, `findThemeConfigPath`, `THEME_CANDIDATES`) and the config types |
| `uxdsl/engine` | every per-family engine (`generate*Css`, `inspect*Theme`, `*Declarations`, `*ComponentCss`, …), `themeStructure`, `inspectReferences`, the color primitives |
| `uxdsl/theme/base.json`, `uxdsl/theme/base.contrast-exceptions.json`, `uxdsl/schema/theme.schema.json` | the base theme, its contrast exceptions, the theme JSON Schema |

`uxdsl/engine` is a tooling API and is **exempt from semver**: it may change in
a minor release. Everything else in the table follows semver.
`scripts/measure-exports.js` in the UXDSL repository lists every entry's
exports with the files that consume them, and names the ones nothing
consumes. The package's source comments state what
the code does and why; `scripts/no-history-comments.test.js` fails on one that
names a story, a phase, a date or a release instead.

---

## See it in 60 seconds

Everything below is real, verified UXDSL — write it into `src/styles.uxdsl`,
the stylesheet `init` created, and it compiles to the CSS shown (formatted by
Dart Sass).

### Responsive values, without writing a single media query

```css
.card { padding: xs(0.5rem) md(1rem) xl(1.5rem); }
```

compiles to:

```css
.card { padding: 0.5rem; }
@media (min-width: 768px)  { .card { padding: 1rem; } }
@media (min-width: 1280px) { .card { padding: 1.5rem; } }
```

Responsive declarations accept the theme’s breakpoint names (the defaults are `xs sm md lg xl`).
Write the value once per breakpoint you care about, get the media queries
generated for you. `!important` on a responsive value is kept at every
breakpoint, not just the base one — `padding: xs(1rem) md(2rem)
!important;` compiles to `!important` in both the base rule and the
generated `@media` block.

### Theme tokens instead of hex codes

```css
.card { background: palette(primary); color: palette(primary.contrast); }
```

`palette(primary)` resolves to `primary.main` by default —
`palette(primary.contrast)` selects the foreground variant the same way. Both
compile to `var(--uxdsl__palette__primary-main)`/`...-contrast`: every
UXDSL-generated custom property follows the same
`--uxdsl__<family>__<key>` shape, so it's unmistakable in devtools.

### Density: one scale, proportionally airier as the viewport grows

```css
.stack { gap: density(4); }
```

`density(4)` *is* `space(4)` on mobile — and automatically becomes
`space(5)` at the `md` breakpoint, `space(6)` at `xl`, following your own
spacing scale. One token, no manual media queries, spacing that breathes
more on a bigger screen the way a real layout should.

### A full component, one line

```css
.btn { @ds-button(contained primary); }
```

generates padding, radius, background, text color, border, shadow, and
working hover, keyboard focus, selected and disabled states — all wired
to `primary` from your palette. Add a plain CSS declaration below it to override just one
property; everything else stays generated. The host selector can be a
comma-separated list, including one with functional pseudo-classes —
`.btn:is(.a, .b) { @ds-button(...); }` generates
`.btn:is(.a, .b):hover { ... }`, never splitting inside the `:is()`/
`:where()`/`:not()`/`:has()` argument list.

### Live theming — change it with no rebuild at all

```ts
import { applyTheme } from 'uxdsl/runtime';

applyTheme({}, { replace: true });                          // once: the override the project was built with
applyTheme({ palette: { primary: { main: '#e11d48' } } });  // then: any value, any time
```

Every `.btn` and every `palette(primary)` reference above updates
instantly in the browser — no CSS rebuild, no page reload. The compiler
only ever emitted `var(--uxdsl__palette__primary-main)`; `applyTheme`
replaces that one custom property in the stylesheet it manages, and the
cascade does the rest. It is the same JSON the build compiled, so a value
that works in the theme file works here — see
[Applying a theme at run time](#applying-a-theme-at-run-time-applytheme).

<p align="center">
  <a href="https://uxdsl.io/">
    <strong>Explore Smart Mixins, Theming and Component Packs in the full docs & playground &rarr;</strong>
  </a>
</p>

<img src="https://raw.githubusercontent.com/rsantoyo-dev/uxdsl/main/packages/uxdsl/assets/uxdsl-intro-page.png" width="400px" alt="UXDSL Intro" />

---

## Breakpoints (source of truth)

Import the default breakpoint map from the theme entry point.

- `uxdsl/theme` → `DEFAULT_BREAKPOINTS`

Canonical defaults:

```ts
{ xs: 0, sm: 480, md: 768, lg: 1024, xl: 1280 }
```

Use this constant for base defaults. For a customized project, read the resolved
theme’s breakpoints. With `flex-direction: xs(column) md(row)`, the base theme
switches to a row at 768px. Moving `md` to 800px keeps the column at 799px
and switches to a row at 800px. At 1024px, `lg` is active and `md(row)` still
supplies the direction.

**The theme is the only place a breakpoint is configured.** A project changes
or adds a threshold in its theme's `breakpoints` family (`{ "breakpoints":
{ "md": 800, "xxl": 1536 } }`, merged over the base map and validated once as
`UXD_BP_INVALID`); the plugin reads that map and nothing else. The plugin's
options are:

```ts
uxdsl({ theme?, references?, discoverTheme?, configRoot? })
```

Stability phase 1 removed the `breakpoints` option (in the three shapes it
accepted), which replaced the theme's map wholesale and was one of three places
a threshold could come from, and the `themeVar`/`spaceVar`/`colorVar` callbacks,
which let a caller rename the `--uxdsl__<family>__<key>` variables every other
part of the system relies on. `0.5.0-beta.9` removed the theme switch: the
theme is emitted where `@uxdsl theme;` is written (see
[Where the theme goes](#where-the-theme-goes-uxdsl-theme)). A JavaScript caller
that still passes one of these options — to the plugin, `compile()`, the Vite
plugin or the webpack loader — gets one `UXD_OPTION_REMOVED` warning and the
option is ignored (never a throw); in TypeScript it no longer type-checks, and
neither do the `UxDslOptions` alias (use `UxdslOptions`) or
`UxdslBreakpointSpec`.

### Thresholds are compiled, not applied at run time

A threshold is baked into every component's `@media` rule at build time, so
there is no runtime call that moves one: `applyTheme({ breakpoints: { md:
900 } })` is refused with `UXD_THEME_STRUCTURE`, and the fix is to change
`breakpoints` in the theme file and rebuild. (The `breakpoints.update()`
rewriter that used to exist regex-edited the compiled media queries of some
stylesheets and left the theme's own untouched, so the two disagreed; it is
gone.) To ask what a responsive value resolves to at a given width without a
document — an editor, an inspector — use `inspectResponsiveValue` from
`uxdsl/language`.

### Breakpoint blocks: `@media (--<breakpoint>)`

A block that applies from a breakpoint up names the breakpoint in its
`@media` prelude, in the CSS custom-media syntax. `(--lg)` compiles to the
query `lg()` emits, read from the effective theme, so the block moves when
the theme's `lg` moves; only that token changes, and the rest of the prelude
stays as written. It works anywhere an `@media` may be written, on both paths
(`compile()` and `uxdsl/postcss` alone), and combines with other conditions.

```css
@media (--lg) { .nav { display: flex; } }
@media print and (--md) { .nav { display: none; } }
```

Theme names match in any case (`(--LG)` is `lg`). A literal query such as
`@media (min-width: 1024px)` is plain CSS and is never rewritten. The base
breakpoint (`xs`) has no query, so `(--xs)` fails with `UXD_BREAKPOINT_CONTEXT`. Write base rules outside the media block. The same diagnostic applies to `@media (--lg)`
under `@keyframes` (or `@font-face`, `@page`, `@counter-style`), and a
breakpoint name outside parentheses (`@media --lg`, what Sass prints for an
unquoted `$query: (--lg)`; quote it). Only `@media` preludes are rewritten:
`(--lg)` in an `@import` media list or an `@container` prelude is left as
written.

What is written by hand wins: a `@custom-media` at the top level of the
stylesheet that names a theme breakpoint replaces it in that stylesheet,
with one `UXD_BREAKPOINT_SHADOWED` warning located at the definition, which
stays in the output. `lg()` and stylesheets compiled apart keep the theme's
query; to move `lg` everywhere, change `breakpoints.lg` in the theme.

```css
@custom-media --lg (min-width: 900px);
@media (--lg) { .nav { display: flex; } }
```

Inside a compound prelude (`print and (--lg)`) the definition must be a
condition such as `(min-width: 900px)`; one with a media type, a keyword or a
list fails there, and so does a `@custom-media` for a breakpoint the
stylesheet uses written inside a rule. A `@custom-media` for a name that is
not a breakpoint is the author's CSS, left as written with its uses. With
`uxdsl/postcss` alone, each file is compiled on its own, so only the
definitions in that file are seen.

A `(--name)` in an `@media` prelude that is neither a breakpoint of the
theme nor a `@custom-media` of the stylesheet fails with
`UXD_BREAKPOINT_UNKNOWN`, which lists the breakpoints usable in `@media` and
suggests the closest name. It is judged once every plugin of the PostCSS
run has had its turn, so a plugin such as `postcss-custom-media` that
resolves the stylesheet's custom media may be listed before or after
`uxdsl/postcss`.

```css
@media (--lgg) { .nav { display: flex; } }  /* UXD_BREAKPOINT_UNKNOWN: did you mean "(--lg)"? */
```

With `uxdsl/postcss` alone, CSS nesting keeps an `@media (--lg)` block
nested in a rule where it is written, so a responsive value directly inside
such a block fails with `UXD_BREAKPOINT_CONTEXT`: write the value on the
rule, put the rule inside a top-level `@media (--lg)`, or compile the file
with `compile()`, where Dart Sass moves the block out of the rule. On the
same property, the cascade between a block and `lg()` is CSS's: through
`compile()` the one written later wins; with the plugin alone `lg()`'s
`@media` follows the rule, so it wins over a nested block.

This is also a difference from plain Dart Sass for a renamed `.scss` that
uses custom media: Dart Sass keeps `@media (--name)` as written, while
`compile()` rewrites a theme breakpoint, warns on a project `@custom-media`
of a breakpoint name and fails on any other undefined `(--name)`. A dashed
name inside a function in a prelude, `var(--lg)`, is not a media feature and
is left as written.

A directive styles a whole rule, so a role from a breakpoint up is the rule
inside the block, which works on both paths; in a `.uxdsl` file compiled by
`compile()` the block may also be nested in the rule. With `uxdsl/postcss`
alone, a directive in a block nested in its rule is `UXD_DIRECTIVE_CONTEXT`,
whose message shows the form to write.

```css
@media (--md) { .card { @ds-surface(contained); } }
.panel { @media (--md) { @ds-surface(contained); } }  /* UXD_DIRECTIVE_CONTEXT: with uxdsl/postcss alone, put the rule inside the block */
```

In the editor, `uxdsl-vscode` highlights `(--sm)`, `(--md)`, `(--lg)` and
`(--xl)` in an `@media` prelude, at the top level and nested in a rule; the
names come from `LANGUAGE_COMPLETIONS.customMedia` (`uxdsl/language`), the
default breakpoints that have a query, so the base and a project's own
breakpoint names are not highlighted.

In a `.uxdsl` file the block may sit inside the rule it styles: Dart Sass
moves it out around the rule, so a directive in it applies from the
breakpoint up.

```scss
.nav {
  display: none;
  @media (--lg) {
    display: block;
    @ds-surface(flat);
  }
}
```

In a PostCSS chain that also runs `postcss-custom-media` or
`postcss-preset-env`, list `uxdsl/postcss` before them when a project
`@custom-media` redefines a breakpoint name: in the other order they remove
the definition in their `Once`, before `uxdsl/postcss` can see it, and
`(--lg)` compiles to the theme's query with no warning.

At the end of the run only a media feature is judged: once another plugin
has replaced `(--gutter)` in a prelude, a `var(--gutter)` left in the same
prelude does not make it fail.

<p align="center">
  <a href="https://uxdsl.io/docs/introduction">
    <strong>Explore the Full Docs &rarr;</strong>
  </a>
</p>

---

## Where the theme goes: `@uxdsl theme;`

A stylesheet emits the theme — the global token definitions
(`:root { --uxdsl__space__1: ...; --uxdsl__surface__contained-padding: ...; }`)
and the theme's Google Fonts `@import` — where it writes `@uxdsl theme;`, and
only there. A stylesheet without the marker carries only its own rules: it
**consumes** the tokens (`@ds-surface`, `space()`, `palette()`, ...) and
validates every reference against the same effective theme, but defines
none of them. There is no option to turn the theme on or off: the marker is
the switch.

Write the marker once, at the top level of the one global stylesheet that
should carry the theme. Every other stylesheet — a component sheet, a CSS
Module, a panel — leaves it out, so a CSS Modules loader, which rejects a bare
`:root` as impure, accepts it, and the global block is never repeated:

```css
/* the global stylesheet: defines every token once */
@uxdsl theme;
body { margin: 0; }
```

```css
/* a component stylesheet: uses the tokens, defines none */
.card { @ds-surface(contained); padding: density(2); }
```

The marker can sit in a file the stylesheet loads (`@use` of a partial that
writes it); Sass loads a `@use`d module once per compilation, so it is emitted
once. Every stylesheet that loads such a partial emits the theme, though, so
keep the marker out of a partial several stylesheets load. A component
stylesheet and the global one must share the same effective theme
(breakpoints, tokens, overrides), or the generated variable names can diverge.

`uxdsl generate-entry` writes the marker for you: a file next to the entry,
`uxdsl-theme.uxdsl`, loaded as the entry's first `@use` (`--no-theme` leaves it
out, for an entry whose CSS reads tokens another entry defines). `uxdsl init`
scaffolds it, and `init --multi` writes it in its theme entry.

`compile()` returns `themeEmitted` next to `css`, `map`, `dependencies` and
`warnings`: `true` when that compilation emitted the theme — at
`@uxdsl theme;`, written in the stylesheet or in a file it loads — and `false`
when it did not. A tool that builds several stylesheets counts them from it,
not from its own options or a `:root` search. The CLI does: a build in which
no entry reaches the marker while its CSS references `--uxdsl__` tokens, or in
which more than one entry emits the theme, prints one `UXD_THEME_MARKER`
warning (in `build --watch`, counted over the last result of every entry, and
printed again only when that state changes). For an entry `generate-entry`
wrote, the "no entry" warning's remedy is `generate-entry` with that entry's
options, `--out` included, but not `--no-theme`; a bare re-run replays a
recorded `--no-theme`. A stylesheet whose output is a
`*.module.css` cannot carry the theme, so the marker there is an error.

The bundler adapters count the same way, over a whole build: in a Vite or
webpack app the marker goes in the global `.uxdsl`, and a component module
carries only its own rules. `vite build` (and every rebuild of
`vite build --watch`) warns `UXD_THEME_MARKER` once, at the end of the build,
when no module reaches the marker while the CSS references tokens or when more
than one module emits the theme — a plain import and an `?inline` import of
the same file are two modules. The Vite dev server has no end of build: it
warns only "more than one", when the set of emitting modules changes, so run
`vite build` to check for none. The webpack loader warns once per compilation,
over every module it built or webpack kept (watch mode, the persistent cache);
a `*.module.uxdsl` is a CSS Module and cannot carry the theme. Where the loader
cannot see the end of the build — a child compilation
(`experimentalUseImportModule: false`), `thread-loader`, a new process whose
persistent cache restores every `.uxdsl` module, so the loader never runs — it
says nothing rather than guess.

The former `includeTheme` option, the CLI's `includeTheme` config key and its
`--include-theme`/`--no-include-theme` flags are removed: the option warns
`UXD_OPTION_REMOVED` and is ignored, the key and the flags are errors naming
the marker.

### `@uxdsl theme;` with the PostCSS plugin alone (e.g. Next.js)

With the PostCSS plugin alone — no CLI, no generated stylesheet — one plugin
configuration compiles every CSS file of the app, the global stylesheet and
each CSS Module alike. It takes no option for the theme: write `@uxdsl theme;`
in the one global stylesheet, and the theme is emitted there, at that
position, and nowhere else; no module carries `:root`.

```js
// postcss.config.js (Next.js: its own default plugins first, since a custom
// file replaces them — `uxdsl init` writes the same list)
module.exports = {
  plugins: {
    'next/dist/compiled/postcss-flexbugs-fixes': {},
    'next/dist/compiled/postcss-preset-env': { autoprefixer: { flexbox: 'no-2009' }, stage: 3, features: { 'custom-properties': false } },
    'uxdsl/postcss': {},
  },
};
```

```css
/* app/globals.css — imported once, from the root layout */
@uxdsl theme;

body { margin: 0; }
```

```css
/* card.module.css — tokens only; no :root, so css-loader's pure mode accepts it */
.card { padding: xs(4px) md(16px); background: palette(primary.main); }
```

The theme is the project's `uxdsl.theme.json` (or `uxdsl.theme.js`/`.cjs`),
discovered from the working directory as always. Its Google Fonts `@import`
still leads the stylesheet, since CSS honors an `@import` only before every
other rule; the `:root` blocks take the marker's place. The marker is one
statement, once per stylesheet, at the top level: `@uxdsl them;`, a second
`@uxdsl theme;`, or one inside a rule or `@media` is `UXD_THEME_MARKER`. The
plugin compiles one file at a time and has no end of build, so it cannot tell
that no file of the app wrote the marker: it does not warn, and the tokens
then resolve to nothing. `fixtures/mig02-nextjs-cssmodules/postcss-only.js`
builds exactly this setup with `next build` from the packed tarball and
checks it in Chrome.

---

## Where the theme goes in the compiled output

The theme goes where `@uxdsl theme;` is, and a stylesheet without the marker
has none: it compiles to its prelude and its own rules, nothing inserted. The
theme's Google Fonts `@import`s still lead the output wherever the marker
sits, since CSS honors an `@import` only before every other rule. Write the
marker after the prelude and before the first rule; a stylesheet that does so
compiles to, in order:

1. the author's `@charset`, if any, and leading comments;
2. the theme's Google Fonts `@import`s (from `fonts.google`);
3. the rest of the author's prelude — body-less `@layer` statements and the
   author's own `@import`s, in written order;
4. **the whole generated theme, as one contiguous run**, at the marker — the exact string
   `generateThemeCss` returns for the same theme: foundations (`:root` with
   Palette, Colors, Spacing, then the dark-mode scopes), `fonts.families` and
   Typography, Borders and Radii, Shadows, Surfaces, Buttons, Inputs,
   Densities, each family's `:root` followed by its `@media (min-width)`
   blocks, every block on one line;
5. the author's rules, in written order, with the `@media` blocks the compiler
   creates for their responsive declarations right after each rule.

In a Sass entry the marker comes after the `@use` rules, which Sass requires
first; in an entry `generate-entry` writes, it is the first `@use`'d file.
There, Dart Sass hoists every author CSS `@import` above the theme's blocks,
the entry's own body-less `@layer` statements land after them (the theme is
unlayered, so that order is valid CSS), and a comment that opens the next
listed file follows the theme.

A declaration the grammar does not change is printed exactly as written, with
its spacing and inline comments (`margin: 0 /* c */ auto`, an empty
`--x: ;`); a declaration whose tokens are rewritten keeps its comments too.

So an author's own `:root { --uxdsl__palette__primary-main: … }` comes
**after** the theme's declaration of the same name and wins the cascade, the
way any later declaration of a custom property does. Before stability phase 1
(audit finding T10) only the imports and the density block were placed at
the prelude and every other family was appended *after* the author's rules,
so that override silently lost. The theme JSON is the only source of a
token: a `@theme { … }` block in a stylesheet is `UXD_THEME_BLOCK_REMOVED`
(stability phase 3), naming the family its contents belong to.

`test/theme-insertion.test.js` pins the order, and
`test/build-runtime-parity.test.js` asserts that a theme-only entry compiles
to a string byte-identical to `generateThemeCss(resolveTheme(theme))` — for
the packaged base theme, each playground theme and a synthetic theme using
every token function in every family.

## Reference integrity (`references`)

Every compilation validates that every `var(--token)` it emits resolves
to an actual definition — in this compilation, in a declared dependency
(`references.css`), or in an explicitly declared external token
(`references.externalTokens`). An unresolved reference fails the build by
default:

```text
UXD_REFERENCE_MISSING: color -> --uxdsl__palette__text-secondary has no
definition in the active theme/scope. Define it or declare its external
provider.
```

```js
uxdsl({
  theme,
  references: {
    mode: 'error' | 'warn' | 'off', // default: 'error'
    css: [themeEntryCss],           // already-compiled CSS this entry depends on
    externalTokens: ['--brand-accent'], // custom properties a host guarantees
    onWarning: (issue) => { /* ... */ },
  },
})
```

A stylesheet without `@uxdsl theme;` is already validated against the theme
it would emit — you do not need to pass `references.css` yourself for that
case.

`references.css` is compiled CSS, so only the PostCSS plugin reads it (and
through it `compile()`, `uxdsl build` and the bundler adapters). The theme
paths — `generateThemeCss(theme, references)`, `validateTheme(theme,
{ references })` and `applyTheme` — check the generated theme against itself
without a CSS parser, and refuse `references.css` with `UXD_REFERENCE_CONTEXT`
rather than ignore it; give them `externalTokens` for tokens a stylesheet
outside the theme provides.

**Density and a partial spacing scale:** the shipped default Density scale
(`DEFAULT_DENSITIES`) references `space(1)` through `space(16)`. A theme that
defines only some spacing keys does not break it: the plugin resolves your
theme over the packaged base (`resolveTheme`), so the base's `spacing` 1–16
stay defined unless you override them — `theme: { spacing: { 1: '4px' } }`
compiles with no reference error. The same resolution covers
`border(1..5)`'s `color(gray.*)` dependency (the base defines `colors.gray`).

**Cost:** validation used to grow with the *square* of the stylesheet, so a
large module could spend most of a rebuild in it — 24,000 lines took 63 s on
an M1 Pro, against 1 s with `mode: 'off'`. Since beta.6 the same file takes
0.79 s on that machine (measured for MIG-B6-25, 2026-09-22; reproduce with
`npm run bench:references` from the repository root), and doubling the input
costs about 1.9x rather than up to 6.3x. If
you turned validation off to keep watch mode usable, turn it back on. The
reported issues did not change: the previous implementation is kept as a
frozen fixture and both are required to produce identical output.

---

### One line per missing token

A theme value that does not resolve is referenced by everything built on it —
a dangling `palette.primary.main` is consumed by every Surface, Button and
Input variable that says `palette(primary…)` — so one typo used to come back as
a dozen `UXD_REFERENCE_MISSING` lines naming the same token. Since stability
phase 1 the error message groups them: one line per missing token, listing
its consumers (an author's own declaration first, with its `file:line:column`,
then the theme's), capped at five with `and N more`:

```text
UXD_REFERENCE_MISSING: --uxdsl__color__brand-500 has no definition in the active theme/scope. Define it or declare its external provider. Referenced by 14 definitions: color (src/app.uxdsl:2:3), --uxdsl__palette__primary-main, --uxdsl__button__outlined-selected-bg, --uxdsl__button__outlined-selected-border, --uxdsl__button__outlined-tone-primary-selected-bg and 9 more.
```

A token with a single consumer keeps the full chain
(`color -> --uxdsl__palette__primary-main -> --uxdsl__color__brand-500`) behind
its position, as before; cycles are always one line per issue. The
`ReferenceIntegrityError.issues` array, `references.onWarning` and warn mode
stay one entry per consumer. The `Did you mean "…"?` hint never suggests the
missing name itself — a token defined only in the dark-mode palette used to be
proposed as the fix for its own absence in the light scope.

## Spacing keys

A `theme.spacing` key is the token key itself: `"1"` emits `--uxdsl__space__1`
and is referenced as `space(1)`; `"gutter"` emits `--uxdsl__space__gutter`.
The former `space-`-prefixed spelling of the same key (`"space-1"`) is
`UXD_SPACING_KEY`, with the key path and the bare key to write instead
(stability phase 3); a key that merely contains the word, such as
`"outer-space"`, is an ordinary key.

The base theme's numbered families each have an explicit zero (stability
phase 5 added the last two): `spacing.0` is `0` and `borders.0` is `none`,
next to `densities.0` (`0`), `radii.0` (`0`) and `shadows.0` (`none`), so
`space(0)`, `border(0)`, `density(0)`, `radius(0)` and `shadow(0)` all
resolve with no theme of the project's own and "no edge" stays a token
(`border: border(0)`) rather than a literal. The shipped ranges are
`spacing` 0–16, `densities` 0–15 (zero is literal, levels 1–15 use `spacing` 1–16),
`radii` 0–5, `borders` 0–5, `shadows` 0–5; a key is a position in the
scale, not a pixel count.

---

## Shared box shadows

Define a preset under `shadows` and select it with `box-shadow: shadow(card)`.
For example, this project adds a card shadow without changing the base
`shadow(2)` used by the contained Input on focus.

```json
{
  "shadows": {
    "card": "xs(0 1px 2px color(black, 0.08)) md(0 1px 2px color(black, 0.08), 0 6px 16px color(black, 0.12))",
    "inset": "inset 0 space(1) space(3) color(black, 0.2)"
  }
}
```

```css
.card { box-shadow: shadow(card); }
.well { box-shadow: shadow(card), shadow(inset); }
```

Each breakpoint replaces the entire list. With the base thresholds, the
card has one layer below 768px and two from 768px up. The well adds one
inner layer at both sizes. Commas inside color functions stay inside the
layer. Use `shadow(0)` on its own because the base value `none` invalidates
a comma-separated shadow list.

---

## Independent radius/shadow overrides (`@ds-surface`/`@ds-button`/`@ds-input`)

A numeric `size` argument sets padding and border-radius together
(`@ds-surface(contained 2)`). To adjust radius or shadow without also
changing padding — or without touching padding's size at all — add an
explicit `radius(key)` / `shadow(key)` argument; `key` is the same kind of
token key the standalone `radius()`/`shadow()` value functions accept:

```text
@ds-surface(contained 2 radius(4));
@ds-surface(contained primary 2 radius(pill) shadow(3));
@ds-button(outlined 2 radius(1));
@ds-input(contained 2 shadow(0));
```

A numeric size requires a key shared by Density and Radius, even when
the directive also supplies a radius override. The base theme includes
`density(6)` and ends its numbered radii at 5. Using size 6 on a Surface
therefore triggers `UXD_SURFACE_SIZE`. For independent padding, omit
the size and set the padding after the directive.

```css
.panel {
  @ds-surface(outlined radius(2));
  padding: density(6);
}
```

A radius or shadow argument changes only its own property. Each may
appear once: a repeated `radius()` or `shadow()` fails as
`UXD_SURFACE_ARGUMENT`/`UXD_BUTTON_ARGUMENT`/`UXD_INPUT_ARGUMENT`, and an
undefined key as `UXD_SURFACE_REFERENCE` (the standalone functions report
`UXD_EDGE_REFERENCE`/`UXD_SHADOW_REFERENCE` instead). A later plain CSS
declaration in the same rule still wins last, as always. See
[`docs/migration.md`](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/migration.md)
for the full precedence rules and a codemod that folds an existing manual
`border-radius: radius(N);` override into this syntax
(`npm run codemod:size-overrides`). The codemod skips (and reports for
manual review) a case where folding would change which declaration wins —
a nearer second mixin call, an interleaved corner longhand, an
interleaved `all` reset, or an interleaved nested rule/at-rule such as
`@media` — rather than guessing; see the linked guide for the full list.

---

## The canonical grammar (token functions and directives)

Stability phase 3 (audit decision DE-5) left exactly one spelling for each
construct. Everything the compiler accepts is listed here; anything else is a
located `UXD_*` error naming the grammar — never text that reaches CSS.

**Token functions**, in a declaration or a theme value:

```text
space(k)   density(k)   radius(k | pill | circle)   border(k)   shadow(k)
palette(family[.variant][, alpha])      color(family[.shade][, alpha])
```

- Exactly one argument. `border(1, red, dashed)` is `UXD_EDGE_ARGUMENT` (it used
  to drop the extra arguments quietly); `radius(2, 3)` is `UXD_EDGE_ARGUMENT`,
  `space(4, 0.5)` is `UXD_SPACE_ARGUMENT`, `density(4, 2)` is
  `UXD_DENSITY_ARGUMENT`, `shadow(1, 2)` is `UXD_SHADOW_ARGUMENT`. To change a
  border's color or style locally, write `border: border(1)` and the
  `border-color`/`border-style` longhands after it.
- An optional alpha on `palette()`/`color()` only, a number from 0 to 1
  (`UXD_TOKEN_ALPHA` otherwise); a third argument is `UXD_PALETTE_ARGUMENT`/
  `UXD_COLOR_ARGUMENT`.
- A key is a bare word: `space("1")` is `UXD_TOKEN_KEY`.
- `family.variant` is the one spelling of a Palette or Color entry;
  `palette(primary)` means `palette(primary.main)`. The former dashed spelling
  is `UXD_PALETTE_SYNTAX`/`UXD_COLOR_SYNTAX` with the dotted form to write
  (`palette(primary-main)` → `palette(primary.main)`, `palette(text-primary)` →
  `palette(text.primary)`, `color(gray-300)` → `color(gray.300)`), on both CSS
  paths. A family whose own name contains a dash stays expressible as written:
  with `palette: { "text-primary": { … } }`, `palette(text-primary)` is that
  family's `main`.
- Every reference is checked when the declaration is rewritten, against the
  effective theme (plus `references.externalTokens` and the tokens declared by
  `references.css`), with the family's own code and a "did you mean":
  `UXD_SPACE_REFERENCE`, `UXD_DENSITY_REFERENCE`, `UXD_EDGE_REFERENCE`,
  `UXD_SHADOW_REFERENCE`, `UXD_PALETTE_REFERENCE` ("`primary` has: main, light,
  dark, contrast. Did you mean "main"?"), `UXD_COLOR_REFERENCE`. This holds
  whatever `references.mode` says; the reference pass over the emitted
  stylesheet (`UXD_REFERENCE_MISSING`) is the second net, for a `var()` an
  author wrote by hand next to a token and for theme values.
- Names are case-insensitive and normalized: `Space(1)`, `PALETTE(primary)`,
  `MD(2rem)` and `RADIUS(PILL)` compile exactly like their lowercase forms;
  they no longer pass through as unknown functions.
- One spelling per function, and a near-miss is an error, not CSS: a name
  within a couple of edits of a token function, of `tone()` or of a breakpoint
  of the effective theme (`palete(primary.main)`, `densty(2)`, `colr(gray.300)`),
  or one of the spellings people write for one (`spacing(2)` for `space(2)`,
  `colour()`, `pallete()`/`pallet()`, `radii()`, `borders()`, `shadows()`), is
  `UXD_FUNCTION_UNKNOWN`, located at the declaration and naming the function
  meant — in a stylesheet and in a theme value alike (`densities: { "x":
  "xs(spacing(2))" }` fails the same way). A real CSS function is never
  flagged: every name in `KNOWN_CSS_FUNCTIONS` (`log()`, `rem()`, `mod()`,
  `shape()`, `color-mix()`, …), every breakpoint the theme defines (a custom
  `xxl()` included) and every vendor-prefixed `-webkit-…()` pass through, and
  so does a name far from any UXDSL name (`foo(1)`): CSS keeps adding
  functions. A top-level name one edit from a breakpoint (`xd(1rem)`) stays
  `UXD_BREAKPOINT_UNKNOWN`, which lists the configured names.

  ```css
  .card { padding: spacing(2); }  /* UXD_FUNCTION_UNKNOWN: spacing() is not a function CSS or UXDSL knows; did you mean space()? */
  .card { padding: space(2); }    /* var(--uxdsl__space__2) */
  .card { width: shape(from 0 0, line to 10px 10px); }
  ```

- A missing numeric key is suggested by position on the scale, not by
  spelling: `space(17)` offers `16`, `color(gray.350)` offers `340` or `400`
  (the nearest lower and higher keys that exist), while a named key keeps the
  closest spelling (`palette(primary.mian)` → `main`).

**Directives**, each a direct child of the rule it styles:

```text
@ds-surface(role [tone] [size] [radius(k)] [shadow(k)])
@ds-button(role [tone] [size] [radius(k)] [shadow(k)])
@ds-input(role [tone] [size] [radius(k)] [shadow(k)])
@ds-typo(role)
```

- Parentheses directly after the name, arguments separated by whitespace, the
  role first. `@ds-surface (contained)`, `@ds-surface contained;`,
  `@ds-surface(contained, primary, 2)`, `@ds-surface("contained")`,
  `@ds-surface(2 primary contained)`, a second tone, a second size, a repeated
  `radius()`/`shadow()`, `density(0)` as an argument, or `!important` on the
  directive are `UXD_SURFACE_ARGUMENT`/`UXD_BUTTON_ARGUMENT`/
  `UXD_INPUT_ARGUMENT`/`UXD_TYPO_ARGUMENT`, each message quoting the grammar.
  Letter case and the whitespace inside the parentheses do not matter.
- The role must exist (`UXD_SURFACE_REFERENCE`, `UXD_BUTTON_ROLE`,
  `UXD_INPUT_ROLE`, `UXD_TYPO_REFERENCE`, each listing the roles that do). A
  tone written in the role's position says so: "`light` is a tone, not a role;
  the role comes first".
- A tone is validated with `getToneFamilies`: `@ds-surface(contained text)` is
  `UXD_SURFACE_TONE: "text" is not a tone; a tone is a Palette family with
  main, dark and contrast: primary, secondary, …`.
- A second `@ds-button` or `@ds-input` in the same rule — the two would emit
  competing sets of states — is `UXD_DIRECTIVE_DUPLICATE`, located at the second
  one. A repeated `@ds-surface` or `@ds-typo`, like a plain declaration after a
  directive, is ordinary cascade: the later one wins.

### Codemod: `scripts/codemod-canonical-grammar.js`

The package ships a codemod that rewrites the removed spellings to the
canonical ones — `rounded()`/`elevation()`/`radius(full)`, dashed
`palette()`/`color()` arguments, and the lax directive forms (a space before
the parentheses, missing parentheses, commas, quotes):

```sh
node node_modules/uxdsl/scripts/codemod-canonical-grammar.js --theme uxdsl.theme.json src
node node_modules/uxdsl/scripts/codemod-canonical-grammar.js --write --theme uxdsl.theme.json src
```

Without `--write` it only reports. A dashed Palette/Color argument is rewritten
only when the split is unambiguous against the theme (the packaged base merged
with `--theme`); a family whose own name contains a dash, an ambiguous split and
`densities(…)` are reported for a decision by hand. It also renames a former
typography variable (`--uxdsl__typography__h1-size` →
`--uxdsl__typography__h1-font-size`) and leaves a name already called after
its CSS property as it is, so a second run changes nothing; a name a theme
role makes ambiguous (`--uxdsl__typography__body-text-transform`, when the
theme defines a `body-text` role) is left and reported, once per occurrence.
A directive's arguments are rewritten in one run, a function argument
(`@ds-surface(contained, radius(2), shadow(1))`, with or without the
parentheses), a quoted `palette()`/`color()` argument, a dashed one with an
alpha (also before an interpolation, `${…}` or `#{…}`) and a quoted
`radius("full")` included, and an escaped quote inside a JSON or JavaScript
string (`@ds-button(\"outlined\")`) is removed with its backslash, so the
string stays valid.
It walks `.uxdsl`, `.css`, `.scss`, `.ts`, `.tsx`, `.js`, `.jsx`, `.mdx`,
`.md` and `.json` files and skips `node_modules`, `dist` and `.next`. It
rewrites prose too, so review a documentation file it touches.

---

## Theme values: one grammar, both paths (`tokenValueToCss`)

Every string value in the theme JSON — in every family, whichever path compiles
it — is read by one grammar:

- a **literal CSS value**: `1rem`, `#7e22ce`, `0 1px 2px rgba(0, 0, 0, 0.1)`,
  `Inter, sans-serif`, `none`;
- a **token function**: `space(k)`, `density(k)`, `color(family.shade[, alpha])`,
  `palette(family[.variant][, alpha])` (no variant means `.main`),
  `radius(k | pill | circle)`, `border(k)`, `shadow(k)` — one name per concept:
  the former aliases `rounded()`, `elevation()` and `radius(full)` are
  `UXD_SYNTAX_REMOVED`, naming the replacement. Each compiles to its `var(--uxdsl__<family>__<key>)`
  reference; a radius keyword to its literal (`9999px`, `50%`); an alpha, allowed
  on `palette()`/`color()` only, to `color-mix(in srgb, <ref> N%, transparent)`
  (a value outside 0–1 is `UXD_TOKEN_ALPHA`);
- a **responsive expression** over the theme's breakpoints, `xs(…) md(…)`, whose
  groups hold any of the above (Spacing, Colors, Palette and `fonts.families`
  are not responsive; every other family is);
- **`var(--…)`** as the escape hatch, passed through untouched.

So a Palette value may say `palette(surface.contrast)` or `color(gray.300)` just
as a Surface field may say `radius(2)`; the compiled variable name is never
something you have to know to write a theme. Whether a theme value's token
*exists* is the reference pass's question (`UXD_REFERENCE_MISSING`), asked of
the emitted stylesheet on both paths; an author's declaration is checked
earlier, when it is rewritten (see "The canonical grammar" above).

Before stability phase 1 (audit finding T1) only the preset families resolved
these functions; a Palette, Color, Spacing or `fonts.families` value was emitted
raw, and the PostCSS plugin's *final* pass — which rewrote every declaration in
the tree, generated `:root` blocks included — papered over that at build time
only. `radii: { x: 'radius(2)' }` therefore compiled to `var(--uxdsl__radius__2)`
in a build and stayed the literal `radius(2)` in `generateThemeCss` and
`applyTheme`, which reported `ok: true`. Now the engines every path shares
(foundations, typography, densities, the preset engine, Surfaces, Buttons,
Inputs) resolve the grammar themselves through `tokenValueToCss`
(`uxdsl/language`), and the plugin's own value passes run over the
author's declarations only. `test/build-runtime-parity.test.js` pins it: for the
packaged base theme, each of the playground's themes and a synthetic theme that
uses every function in every family, each top-level block of the plugin's theme
CSS is byte-identical to a block of `generateThemeCss(resolveTheme(theme))`.

`presetValueToCss`, `spacingValueToCss` and the per-family `*_ALPHA`/
`UXD_TYPO_TOKEN` codes are deprecated or gone in favour of the one function and
its two codes, `UXD_TOKEN_ALPHA` and `UXD_TOKEN_KEY`.

## Generated variable names (`--uxdsl__<family>__<key>`)

Every custom property this compiler emits or consumes carries the shared
`--uxdsl__<family>__<key>` shape — `--uxdsl__space__1`,
`--uxdsl__density__2`, `--uxdsl__radius__2`/`--uxdsl__border__1`,
`--uxdsl__shadow__1`, `--uxdsl__surface__contained-padding`,
`--uxdsl__button__contained-hover-bg`,
`--uxdsl__input__outlined-focus-border-color`, `--uxdsl__typography__h1-font-size`,
`--uxdsl__font__ui`, `--uxdsl__palette__primary-main`,
`--uxdsl__color__gray-300`. One shared, always-`uxdsl__`-prefixed
namespace is what makes a UXDSL-generated variable unambiguous to spot in
a browser's computed-style/devtools view, in generated CSS, or in a
diagnostic message — nothing else on the page uses it by accident. This
does not change the DSL syntax you write (`palette()`, `space()`,
`@ds-surface`, ...) or the logical keys in your theme JSON — only the CSS
custom property name the compiler produces underneath. There is no
exception: the flat `theme.typography` family, whose keys became
un-namespaced variables (`--font-code`), is gone (stability phase 3) — a
theme that still carries it is `UXD_THEME_INVALID` at `typography`, pointing
at `typography_details` (text roles) and `fonts.families` (font stacks).

`applyTheme` writes only this canonical name too; if you read a Palette
token's CSS variable directly (`getComputedStyle(...).getPropertyValue`),
use `--uxdsl__palette__<token>` — there is no bare `--<token>` alias.

## Naming collisions

Every generated CSS variable name is built from a logical identifier —
a family and a key (`surface.contained.padding`), or a namespace and a key
(`palette.primary-main`). Two different identifiers can concatenate to the
identical name (a palette key literally named `"primary-main"` collides
with the structured `palette.primary.main`; a `colors` key `"gray-300"`
with `colors.gray.300`). When that happens, compiling throws a
`*_NAME_COLLISION` error — `UXD_FOUNDATION_NAME_COLLISION` for Palette/Colors,
`UXD_TYPO_NAME_COLLISION` for Typography, and the preset engines' own
`UXD_EDGE_`/`UXD_SHADOW_`/`UXD_SURFACE_`/`UXD_BUTTON_`/`UXD_INPUT_NAME_COLLISION`
— naming both
identifiers and the variable they both produce, instead of one silently
overwriting the other. Rename whichever one you didn't intend to share
that variable.

---

## Zero-config defaults (`resolveTheme`)

`theme` can be omitted or partial. An omitted or missing family resolves
against a built-in `DEFAULT_THEME` instead of leaving `var()` references
with no definition:

```js
uxdsl()                    // no options at all — compiles against DEFAULT_THEME
uxdsl({ theme: { palette: { primary: { main: '#123456' } } } })
// -> primary.main overridden; every other palette family, and every other
//    top-level family (fonts, spacing, densities, borders, radii, shadows,
//    surfaces, buttons, inputs, typography_details), keeps its default
```

**MIG-B6-29 (FEAT-008): `DEFAULT_THEME` is `uxdsl/theme/base.json`
itself** — the reviewed base theme, not a "deliberately minimal" 4-family
stub kept just to avoid a crash. It defines a full 14-family Palette
(`primary`/`secondary`/`surface`/`tertiary`/`success`/`info`/`warning`/
`error`/`dark`/`neutral`/`light`/`text`/`divider`/`action`), font families
`ui`/`code` (no built-in `ui-2`), the full 1-16 Spacing scale, and every
Density/Border/Radius/Shadow/Surface/Button/Input default those engines
already shipped — extracted into this same file instead of staying
hardcoded separately in each one.

Two of its fields change what a zero-config project actually renders,
compared to any earlier beta:

- **`fonts.google: ["Inter:wght@400;500;600;700"]`** — every project
  with no theme of its own now emits a real
  `@import url('https://fonts.googleapis.com/css2?family=Inter...')`, a
  request to Google's servers. Opt out with an empty array in your own
  override — arrays replace whole, so this genuinely means "none", not
  "append nothing":
  ```json
  { "fonts": { "google": [] } }
  ```
- **`modes.dark`** — every project with no theme of its own now follows
  the OS `prefers-color-scheme: dark` preference automatically (11 of the
  14 palette families redefine at least `main`/`contrast` for dark). Pin
  light mode regardless of OS preference with `data-theme="light"` on
  `<html>` (the generated dark-mode selector already excludes it —
  `:root:not([data-theme='light'])` — no override theme needed just for
  this); pin dark mode the same way with `data-theme="dark"`. An override
  of `modes: {}` does **not** disable dark mode — like every other family,
  objects merge by key, so an empty object changes nothing.

Both gaps that used to exist here are closed (MIG-B6-29 phase 4): the
Google Fonts URL is now built by a shared, tested encoder
(`encodeGoogleFontFamily`/`googleFontsImportUrls`, `uxdsl/engine`)
that safely handles a family name with a space (`"Open Sans:wght@400;700"`
→ `family=Open+Sans:wght@400;700`) or any other character outside css2's
own syntax, instead of a bare, unescaped template interpolation; and
`generateThemeCss()` (the runtime/SSR path) now emits the identical
`@import` the PostCSS plugin does, for the same theme — an app calling
`generateThemeCss` directly for SSR no longer needs to add its own Google
Fonts `<link>`/`@import` to match. See "Google Fonts URL encoding" below
for the exact rules and how to reuse the encoder for a hand-rolled
`<link>`, e.g. a client-side theme switcher managing its own tag. The
theme's colors have
been run through the accessibility contrast gate and corrected where an
automated, minimal, hue-preserving fix existed (MIG-B6-29 phase 3 — see
below); the findings still open are listed under
"Current status against `theme/base.json`" below.

Merge rules: object keys merge recursively; arrays and scalars (including
`null`) replace the previous value whole; `undefined` never overwrites a
default. A `theme` that isn't an object (and isn't `undefined`/`null`)
throws `UXD_THEME_INVALID` rather than being silently ignored. `generateThemeCss`
(`uxdsl/theme`) and the PostCSS plugin resolve through the
exact same `resolveTheme` — `uxdsl/theme` also exports
`DEFAULT_THEME` directly, for an app that needs to build the same effective
theme during SSR (`resolveTheme()` with no override returns a fresh, mutable
copy of it; the former `getDefaultTheme()` did the same and is removed).

`DEFAULT_THEME` is deep-frozen, but only an internal clone of
`theme/base.json` — never the module object that path itself resolves to.
If your own bundler aliases `uxdsl/*` straight to this package's
source (rather than its published `dist/`, e.g. for a monorepo dev setup),
importing `uxdsl/theme/base.json` directly still gives you a plain,
mutable object, safe to `deepMergeTheme` and pass around without it being
affected by anything this package itself froze.

### The default theme's Colors (`colors` → `palette`)

Stability phase 5 (audit DE-11): the base theme demonstrates the model the
agent guide teaches instead of contradicting it. `theme/base.json`'s
`colors` holds `white`, `black` and every shade its palette uses —
`gray` (the slate scale, `50`…`950`, with the in-between shades the
corrected palette needs: `320`, `340`, `450`, `470`, `480`, `490`, `550`),
`purple`, `pink`, `red`, `amber`, `green` and `sky` — and every palette
leaf, in `palette` and in `modes.dark.palette`, is a `color(family.shade)`
reference (or a `palette(…)` alias): `primary.main` is `color(purple.700)`,
`warning.contrast` is `color(white)`, dark mode's `surface.main` is
`color(gray.950)`. A shade key is a position in the family's lightness
order, not a promise about the value (`gray.450` sits between `400` and
`500`). This is values only: every resolved palette custom property, light
and dark, is byte-identical to what the literals resolved to before
(`test/base-theme-colors.test.js` pins all 104), the contrast gate's
result is unchanged, and the compiled theme block grows by the 45 color
declarations the collection adds. What changes is the dependency graph:
editing `colors.purple["700"]` now moves `primary.main`, as the guide says
it should, and `color(white, 0.5)` or `color(black)` work with no theme of
the project's own. The four `gray` shades the borders use are the same
colors, written in lowercase hex now (`#cbd5e1`, not `#CBD5E1`).

### Dark mode (`modes`) — the public contract

Stability phase 5 (audit DE-8 / T7) freezes what has been shipping since
`0.5.0-beta.6` as the API it already was, without changing the engine:

- The `modes` family is exactly `{ "dark": { "palette": { … } } }`. `dark`
  is the only mode and `palette` the only family it can carry (the validator
  refuses anything else as `UXD_THEME_INVALID`); every other family —
  spacing, radii, shadows, surfaces, typography — has one value for both
  modes. A variant uses its light definition only if neither the project
  nor the base theme defines a dark override. Overrides merge by key, so `modes: {}` changes nothing and there is no
  "disable dark mode" override; a project that wants one look in both modes
  repeats its light values under `modes.dark.palette`. Generalizing to
  `modes.<name>` later is additive and not promised.
- A dark palette value is written in the same grammar as a light one: a
  literal, `color(family.shade)` or `palette(role.variant)`; the base theme
  references its Colors collection in both.
- **The switch is `data-theme` on `<html>`, over `prefers-color-scheme`.**
  The compiled output has the dark palette twice: under
  `@media (prefers-color-scheme: dark)` for `:root:not([data-theme='light'])`,
  and unconditionally for `:root[data-theme='dark']`. So with no attribute
  the OS preference decides; `<html data-theme="light">` pins light whatever
  the OS says; `<html data-theme="dark">` pins dark. Nothing else toggles it,
  and neither value is set by the library — a theme switcher writes the
  attribute (and persists it) itself.

```json
{
  "palette": { "primary": { "main": "color(purple.700)", "contrast": "color(white)" } },
  "modes": { "dark": { "palette": { "primary": { "main": "color(purple.200)", "contrast": "color(black)" } } } }
}
```

```css
.cta { background: palette(primary.main); color: palette(primary.contrast); }  /* var(--uxdsl__palette__primary-main) */
```

<!-- doc-example: output -->
```css
:root { --uxdsl__palette__primary-main: var(--uxdsl__color__purple-700); --uxdsl__palette__primary-contrast: var(--uxdsl__color__white); /* … */ }
@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { --uxdsl__palette__primary-main: var(--uxdsl__color__purple-200); --uxdsl__palette__primary-contrast: var(--uxdsl__color__black); } }
:root[data-theme='dark'] { --uxdsl__palette__primary-main: var(--uxdsl__color__purple-200); --uxdsl__palette__primary-contrast: var(--uxdsl__color__black); }
.cta { background: var(--uxdsl__palette__primary-main); color: var(--uxdsl__palette__primary-contrast); }
```

To override a dark value in a project, write only the keys that change,
under `modes.dark.palette`, in the theme file (`uxdsl.theme.json`), the
`theme` option or an `applyTheme` patch — all three go through the same
merge:

```json
{ "modes": { "dark": { "palette": { "surface": { "main": "#000000" }, "neutral": { "dark": "color(gray.400)" } } } } }
```

`applyTheme` applies a dark value change as an ordinary value (no rebuild);
`checkThemeContrast` evaluates every pair in both modes, and `uxdsl theme`
prints the effective `modes.dark.palette` after the merge.

### Recognized theme families

`uxdsl/theme` exports `KNOWN_THEME_FAMILIES`, the shared registry
used by theme validation. Nested Palette, font-family and Typography role names
remain open. For example, this partial theme introduces no unknown-family warnings:

```json
{
  "modes": { "dark": { "palette": { "primary": { "main": "#000000" } } } },
  "typography_details": { "lead": { "fontSize": "1.25rem" } },
  "palette": { "brand": { "main": "#ff5722" } },
  "fonts": { "families": { "display": "Poppins" } }
}
```

### Palette tone families (internal: `getToneFamilies`)

`src/language.ts` exports `getToneFamilies(palette)`, the predicate
Buttons/Inputs use to decide which Palette roles are valid "tones": a role
qualifies only when it defines all three of `main`, `dark` and `contrast`. A
partial semantic group (e.g. a `divider`-only role) does not qualify. This
was previously duplicated inline inside `control-engine.ts`; both now import
the single implementation from `language.ts` (chosen to avoid a circular
import, since `default-theme.ts`/`surfaces.ts`/`control-engine.ts` already
import from `language.ts`). It is exported by the public
`uxdsl/language` entry (the package `exports` map); the repository's own
`scripts/generate-language-artifacts.js` (which builds the VS Code
extension's completion metadata) already reaches into compiled `dist/*`
modules directly for several such internals, `getToneFamilies` among them.

### `tone()` in Button and Input values

A Button or Input theme value says "the tone the component asks for" with
`tone(main)`, `tone(dark)` or `tone(contrast)`:

```json
{ "buttons": { "cta": { "surface": "contained", "states": { "hover": { "bg": "tone(dark)", "color": "tone(contrast)" } } } } }
```

```css
.cta { @ds-button(cta); }            /* hover: primary's dark and contrast */
.save { @ds-button(cta success); }   /* hover: success's dark and contrast */
```

`tone(dark)` compiles to the fallback chain the components already consume —
`var(--uxdsl__button__tone-dark, var(--uxdsl__palette__primary-dark))` in the
role's own variable (`--uxdsl__button__cta-hover-bg`), and to the family's own
variant, `var(--uxdsl__palette__success-dark)`, in the per-tone variable
(`--uxdsl__button__cta-tone-success-hover-bg`) that `@ds-button(cta success)`
references first. An explicit Palette reference keeps its configured meaning:
`"bg": "palette(primary.dark)"` is primary's dark whichever tone the component
asks for. `tone()` is valid only inside `buttons`/`inputs` values (a Surface,
Palette or Typography value, or an author's own declaration, has no tone to
supply it: `UXD_TONE_CONTEXT`); a variant other than the three is
`UXD_BUTTON_TONE`/`UXD_INPUT_TONE`.

Before stability phase 1 (audit finding T6) the substitution was a regex over
that exact literal chain, which the base theme spelled out by hand 17 times, and
nothing else varied by tone. `theme/base.json` now says `tone(…)`, and its
palette aliases say `palette(surface.light)` rather than the compiled
`var(--uxdsl__palette__surface-light)`; its compiled CSS is byte-identical
before and after (`test/tone-function.test.js` compiles the former spelling as
an override and compares). **Deprecated:** the literal chain is still recognised
in a theme value for one release and will stop being substituted in the next
minor — write `tone(…)`.

A per-tone variable is emitted only when the tone changes the value: a field
that says `tone(…)` gets one per tone family, a field that says
`palette(error.main)`, `0.6` or `shadow(2)` gets none, and the component's
reference — always `var(<per-tone>, var(<role's own>))` — falls back to the
role's own variable. That halves the size of the theme block for the base
theme (745 → 591 declarations; the 154 dropped ones were byte-identical
copies). Read a component's value through that fallback, never by looking
up the per-tone name alone. When a patch drops a variant the project's
compiled theme defines, `applyTheme` resets it to `initial` so the fallback
applies: its managed stylesheet then ends with a rule such as
`:root { --uxdsl__button__contained-tone-primary-hover-bg: initial; }`.

### What the base Button and Input roles ship as states

Stability phase 5 (audit T15): every base Button role (`contained`,
`outlined`, `flat`) now ships four states — `hover` and `selected` as
before, plus `focusvisible` (`outline: 2px solid tone(main)`,
`outline-offset: 2px`: a keyboard focus ring in the requested tone,
`primary` when none is given) and `disabled` (`opacity: 0.6`, `cursor:
not-allowed`). `active` and `focus` are left to the project. Every
`@ds-button` therefore emits a `:focus-visible` rule and a
`:disabled, [aria-disabled="true"]` rule; the Input roles already had
`focus` (border or underline in the tone) and `disabled` (`opacity: 0.6`),
which gains the same `cursor`. Measured on one `.btn { @ds-button(contained); }`
compiled with no theme of the project's own: 42,768 → 47,664 bytes and
662 → 718 declarations in all (the theme block 640 → 690: 4 untoned
declarations per Button role, 33 per-tone `focusvisible` outlines, 3 Input
cursors, the two zero keys below); the component itself 3 → 5 rules,
10 → 14 declarations. Adding these later would have been structural under
`applyTheme` (a rebuild for every consumer), which is why they are in the
base before the contract freezes.

One disclosed limitation, a property of the state selectors rather than of
these values: a disabled button that is hovered still receives the hover
colors under its dimming, because `.btn:hover` does not exclude
`:disabled`. Values cannot close it — a `disabled` state restating base
colors would say `tone(main)`, which is `primary` for an untoned button
whose real base is the Surface — so it is left to the engine
(`test/base-theme-states.test.js` pins the current selectors so the change
is a conscious one).

### Accessibility contrast gate (`checkThemeContrast`)

**MIG-B6-29 (FEAT-008), phase 2/4 (the gate) and phase 3/4 (color
correction).** `uxdsl/theme` exports
`checkThemeContrast(theme, { exceptions? })`, which MIG-B6-16 uses for
`uxdsl theme --contrast`. It checks every text/placeholder color and every
border/underline color this theme's Surface/Button/Input engines actually
define — for every role, every tone `getToneFamilies` recognizes, every
state (including the implicit base), in light mode and (since `modes.dark`
is now a real default — see above) dark mode, at every configured
breakpoint — against WCAG's normal-text ratio (4.5:1) and non-text ratio
(3:1, WCAG 1.4.11 — the threshold a border needs to stay visible against
its surroundings).

```js
const { checkThemeContrast, resolveTheme } = require('uxdsl/theme');
const exceptions = require('uxdsl/theme/base.contrast-exceptions.json')

const report = checkThemeContrast(resolveTheme(myTheme), { exceptions })
report.passed    // false if any non-excepted pair fails, or any exception is stale/duplicated/invalid
report.failures  // { mode, family, component, tone, state, pair, against, ratio, required, reason, ... }[]
report.excepted  // the same shape plus `exception`: failing pairs an exception covers — listed, never counted as passing
report.checked   // every pair actually evaluated, including passes and exempt ones
```

Every check is derived from the same functions the real compiler calls
(`surfaceDeclarations`, `buttonDeclarations`, `inputDeclarations`,
`inspectSurfaceTheme`/`inspectButtonTheme`/`inspectInputTheme`) — never a
hand-written list of pairs, and never a second color parser independent of
what PostCSS/the runtime actually emit. An unresolvable color reference
always fails the check (never a silent pass, never treated as a 0 ratio).
A `disabled` state is still computed and listed in `report.checked`, but
never blocks `report.passed` on its own (`exempt: true`) — WCAG itself
does not hold inactive controls to the normative threshold. A role's
`border-color` that names its sides apart (`#ffffff #000000`) is one
`border` pair per distinct color, each against the page; an Input's bottom
edge reads the bottom side.

**Exceptions** (`uxdsl/theme/base.contrast-exceptions.json`) cover
a finding that is unsupported *by the nature of the role* — never a color
the theme could reasonably fix instead. Two kinds of record exist:

- An **exact record** names one (mode, family, component, tone, state,
  pair) and the resolved foreground/background hex it was written against,
  and stops applying the moment either color changes for any reason (a
  theme override, a future color correction) — it can never silently keep
  "covering" a color that is not the one it was reviewed for.
- A **pattern** (stability phase 5) names a structural class instead:
  `{ "tone": "<palette family>", "reason": "…" }`, optionally narrowed by
  `mode`, `family`, `component`, `state`, `pair` and `against` (`"own"`:
  the role's own background; `"ambient"`: the page background,
  `palette.surface.main` — every border, and the text of a role whose own
  background is transparent). `tone` and `reason` are required; a pattern
  is never "every failure". A misspelled or unknown key, a bad enum or a
  missing reason makes the record invalid, reported and not applied — a
  typo must not quietly widen a pattern to a whole tone. An explicit `id`
  is optional; a pattern without one is reported as `tone:<family>[,key=value…]`.

The shipped file is three patterns, one per **canvas-identity family**:
`surface`, `light` and `dark`, narrowed to `against: "ambient"`. Used as a
tone on `outlined`, `flat` or `underline` (or as a contained Input's focus
border), those families draw the page's own color on the page — about 1:1,
whatever hex they hold — so no value can fix it without giving the family a
second, contradictory meaning. **Use `surface`, `light` and `dark` as a tone
only on `contained`**, where they are a fill with their own `contrast` on
top; that text pair is measured against the fill, not the page, and the
patterns do not reach it.

Excepted is not passing. `report.excepted` lists every pair an exception
covers — the same shape as a failure, plus the `exception` id — with its
real ratio; `report.exceptions[i]` reports `{ id, kind, record, matched,
covered }`; and `uxdsl theme --contrast` prints all of it. A duplicate
`id`, an invalid record, an exact record whose colors no longer occur or a
pattern that matches no failing pair fails the gate (`report.exceptionIssues`),
so a stale entry can't quietly accumulate. A `disabled` state is exempt
(computed, listed, never blocking) and is therefore never excepted.

**What this does not check**: it is a compiled-output check, not a DOM or
browser certification — no real layout, no stacking context, no
`filter`/`mix-blend-mode`, no arbitrary CSS a project layers on top of
what these engines emit. Border contrast is only checked against the
theme's ambient page background (`palette.surface.main`), not also against
each component's own inner background — a component's border touches both,
and only the outer, more common failure mode is verified here. Passing
this gate is not, by itself, an accessibility certification for a real
page.

**Current status against `theme/base.json`**: phase 3 corrected 16 colors
(hue and chroma held fixed, only lightness moved, in both directions,
smallest valid step — see the CHANGELOG's "phase 3 of 4" entry for the
full before/after table), and `report.passed` stayed honestly `false` for a
while: 123 failing pairs in `0.5.0-beta.8`. MIG-B7-01 (FEAT-009) closed one
of phase 3's three findings — `inputs.*.base.placeholder` follows the
requested tone on `contained`, the only Input role whose background
actually tints — and stability phase 5 (`0.5.0-beta.9`) closed
the rest: `checkThemeContrast(resolveTheme(), { exceptions })` with the
shipped exceptions file reports **`passed: true` — 1032 pairs checked, 0
failing, 116 excepted, no exception issue** (824/0/98 before the same phase
added the Button `focusvisible`/`disabled` states; 1004/0/111 before the
underline Input's bottom edge was checked), and `uxdsl theme --contrast` in
a project with no theme override exits 0 with the same report. What
changed: `warning` was re-chosen for light mode (`main` `#b45309`, `dark`
`#92400e`, `contrast` `#ffffff`) and given its own dark-mode `dark`
(`#f59e0b`); dark mode's `neutral.dark` (`#94a3b8`, the untoned placeholder
and hover gray) and `light.dark` (`#334155`) were corrected — the
CHANGELOG's "Visual changes" table has every before/after; and the
canvas-identity families (`light`/`dark`/`surface` used as a tone, drawing
their own color on the page) are excepted as the structural class they are,
three patterns, every covered pair still listed. The 116 excepted pairs are
all of that class; reverting any corrected value makes the gate fail again,
not through an exception (`test/base-theme-contrast.test.js`).

**Input placeholder tone (MIG-B7-01, FEAT-009 — published in `0.5.0-beta.8`;
`0.5.0-beta.6` still uses `palette(neutral.dark)` here):**

```css
.field { @ds-input(contained error); }
```

compiles `.field::placeholder`'s color to `palette(error.contrast)` —
varying with whichever tone is requested — instead of the fixed
`palette(neutral.dark)` every role used before this story. `contained` is
the only role affected, since it is the only one whose background actually
tints; `@ds-input(outlined error)` and `@ds-input(underline error)` keep the
plain gray placeholder unchanged, and any role used with no tone at all is
also unchanged.

### Google Fonts URL encoding (`encodeGoogleFontFamily`, `googleFontsImportUrls`)

**MIG-B6-29 (FEAT-008), phase 4/4.** Both the PostCSS plugin and
`generateThemeCss` build a theme's `fonts.google` entries into
`@import url('https://fonts.googleapis.com/css2?family=...&display=swap')`
through this one shared, pure encoder — never a second, independently
hand-rolled URL builder — so a build-time compile and a runtime/SSR call
for the same theme always emit byte-identical imports.

**Placement (MIG-B7-14, FEAT-009).** CSS only honors an `@import` that comes
before every other rule (and an `@charset` only as the very first thing);
a browser silently discards one that follows a style rule. Through
`0.5.0-beta.6` compiled output — the CLI, `compile()`, the plugin — put the
theme's `:root` block above every import, so the font request was never made.
From `0.5.0-beta.8` the theme's imports come first (after your `@charset`, if you have one),
then any `@import` you wrote yourself in the order you wrote it, then the
theme's `:root`. Through `compile()`, Dart Sass also moves an `@import` you
wrote after another rule up with them (the PostCSS plugin used alone leaves
it where it is); nothing else you wrote is reordered. Two consequences worth
knowing: Inter is actually requested (and your visitors' browsers contact
`fonts.googleapis.com`), and an `@import` of your own that used to be silently
dropped applies. `fonts: { google: [] }` still opts out of the theme's.

```js
const { googleFontsImportUrls } = require('uxdsl/theme');
const { encodeGoogleFontFamily } = require('uxdsl/engine');

encodeGoogleFontFamily('Open Sans:wght@400;700') // 'Open+Sans:wght@400;700'
googleFontsImportUrls(['Inter:wght@400;700', 'Playfair Display'])
// ['https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap',
//  'https://fonts.googleapis.com/css2?family=Playfair+Display&display=swap']

// Variable fonts keep their axis syntax intact — the commas separating axis
// tags and the `..` ranges are structural, not characters to escape:
encodeGoogleFontFamily('Roboto Flex:opsz,wght@8..144,100..1000')
// 'Roboto+Flex:opsz,wght@8..144,100..1000'
encodeGoogleFontFamily('Nunito Sans:ital,wght@0,400;1,400')
// 'Nunito+Sans:ital,wght@0,400;1,400'
```

A space becomes `+` (css2's own convention, not `%20`); `:`, `@`, `;` and
`,` — the characters css2's own syntax depends on for the family name /
axis-tag / value-list structure — pass through unescaped; anything else is
percent-encoded one character at a time. This is stricter than
`encodeURIComponent` alone: that leaves `' ( ) ! ~ *` unescaped by spec,
and the result is embedded in a single-quoted `url('...')` CSS string by
both callers, where an unescaped `'` would close the string early and
corrupt the generated CSS, not just misencode a character — this module
explicitly re-escapes all six regardless of what `encodeURIComponent`
itself considers safe. `googleFontsImportUrls([])` (or `undefined`)
returns `[]`, matching `fonts: { google: [] }` emitting no import at all.
Neither function performs the request itself, and neither imports
anything Node-only — both are exported from the same browser-safe
`uxdsl/theme` entry as `checkThemeContrast` and
`generateThemeCss`, so a project managing its own font `<link>` (a
client-side theme switcher, for example) can reuse the exact same
encoding instead of drifting from what the compiler itself emits.

### What `@ds-typo` emits

Choose HTML headings for the document hierarchy. A section heading can
use a different visual role, for example `<h2 class="delivery-title">`
styled with `.delivery-title { @ds-typo(h1); }`.

UXDSL merges a project override into the base role field by field, then
fills missing fields from `typography_details.default`. Each field replaces
its entire progression. For example, this override keeps the base `h1`
weight of 700 and replaces its responsive line height with 1.25 at every width.

```json
{
  "typography_details": {
    "h1": { "lineHeight": "1.25" }
  }
}
```

`@ds-typo(role)` emits one declaration per field of the resolved role.
Every declaration is a bare `var(--uxdsl__typography__<role>-<suffix>)`
with **no literal fallback**, so the directive can never apply a value your
theme did not ask for:

```css
/* theme/base.json defines fontFamily, fontSize, lineHeight, fontWeight,
   letterSpacing, marginBlockStart and marginBlockEnd for `caption`. */
.eyebrow { margin: 0; @ds-typo(caption); }
```

```css
.eyebrow {
  margin: 0;
  font-family: var(--uxdsl__typography__caption-font-family);
  font-size: var(--uxdsl__typography__caption-font-size);
  line-height: var(--uxdsl__typography__caption-line-height);
  font-weight: var(--uxdsl__typography__caption-font-weight);
  letter-spacing: var(--uxdsl__typography__caption-letter-spacing);
  margin-block-start: var(--uxdsl__typography__caption-margin-block-start);
  margin-block-end: var(--uxdsl__typography__caption-margin-block-end);
}
```

Fields absent from both the role and `default` follow the normal CSS cascade.
For example, the base `caption` leaves `text-transform`, `font-style` and
`text-decoration` untouched. Typography rejects `opacity` as an unknown field.
For muted text, add `color: palette(text.secondary);` to the component.

**Precedence** follows the directive's position in the rule, like any other
declaration: `.a { @ds-typo(h1); font-size: 3rem; }` keeps `3rem`, while
`.a { font-size: 3rem; @ds-typo(h1); }` lets the role's size win.

A role the effective theme does not define fails as `UXD_TYPO_REFERENCE`,
pointing at the directive and listing the roles that do exist — it never
silently falls back to `default`.

### The theme files the package ships

Exactly two, both explicit exports: `uxdsl/theme/base.json`
(`DEFAULT_THEME`) and `uxdsl/theme/base.contrast-exceptions.json`.
Every built-in preset reads its defaults from the base JSON directly — no
import is needed for `density()`/`border()`/`radius()`/`shadow()`/
`@ds-surface`/`@ds-button`/`@ds-input`/`@ds-typo` to work out of the box.
The legacy opt-in packs (`theme/default-*.uxdsl`, `theme/default-*.css`) and
`theme/theme-manifest.json` were removed in stability phase 3: they defined
every token a second time, in `@theme { … }` blocks the compiler no longer
accepts. A project that imported `default-colors.css` for its color
collection declares those colors under its own theme's `colors` family instead
(`color(blue.500)` keeps resolving).

### Theme discovery (`discoverTheme`, `configRoot`)

When `theme` is omitted (and `discoverTheme` isn't `false`), the plugin looks
for the project's theme file — `uxdsl.theme.json`, or
`uxdsl.theme.js`/`.cjs` exporting the theme object — in `configRoot`
(default `process.cwd()`) — the exact same discovery the `uxdsl` CLI does,
available with the plugin used directly since 0.5.0-beta.6, e.g. from a
project's own `postcss.config.js`:

```js
// postcss.config.js — no `theme` option needed at all; discovered from cwd.
module.exports = { plugins: { 'uxdsl/postcss': {} } };
```

```js
uxdsl({ theme: {...} })                    // explicit theme always wins — discovery never runs
uxdsl({ discoverTheme: false })            // opt out — validates against DEFAULT_THEME, as before this feature
uxdsl({ configRoot: '/path/to/project' })  // search a directory other than process.cwd()
```

A theme file exports the theme itself and nothing else — `breakpoints`
included, since thresholds are a theme family. `references` is the plugin
option (or the build config's key), never something the theme file carries:
a file exporting the former `{ theme, references }` wrapper is refused with a
message saying where each half goes. The loader, the factory-export support
and the "looks like a build config" warning are exactly the CLI's own —
both share `uxdsl/config`, so they can never quietly disagree. One
difference: discovery inside the plugin is **synchronous** (the plugin
factory and its compilation pass both are), so an `uxdsl.theme.cjs`
exporting an async factory function (`module.exports = async () => ({...})`)
throws a clear error naming the file — pass a resolved `theme` object to the
plugin directly instead, or use an integration that supports async config:
the `uxdsl` CLI (which reads the theme file next to its build config) or
`compile()`, which `uxdsl/vite` and `uxdsl/webpack` run and which discovers
the theme once per compilation, asynchronously, in its `configRoot`. Used
alone, the plugin reports the theme file it discovered (and anything it
locally `require()`s) as a PostCSS `dependency` message, so a bundler's own
watcher picks up an edit to it; `compile()` lists those files in its
`dependencies`.

### Diagnostics

Every code is in `DIAGNOSTIC_CATALOG` (exported from `uxdsl/language` and as a
property of the `uxdsl/postcss` plugin): code → one line of meaning → one line of fix, and
its owner (`compiler`, `theme`, `runtime`, `core`). The compiler refuses to
produce a code the catalog does not list, and a test keeps the catalog exact in
both directions; https://uxdsl.io/docs/diagnostics renders it.

Compiler diagnostics start with a stable `UXD_*` code. CSS value functions and
`@ds-typo`, `@ds-surface`, `@ds-button`, and `@ds-input` directives are reported
with their stylesheet location; direct expansion failures are PostCSS
`CssSyntaxError`s, while post-expansion reference failures retain
`ReferenceIntegrityError` and its issues. Imported partials retain their own
source location. A theme error names a key path (`.keyPath`, e.g.
`palette.primary.main`, `surfaces.contained.bogus`, `densities.x`, `radii.1`,
`breakpoints.md`, `typography_details.h1.fontSize`) where the validator
provides one — the CLI prepends the theme file's own path when it resolved
one, so `uxdsl build` names both the file and the exact key. Every structural
problem is `UXD_THEME_INVALID` with a key path (see "One theme validator"
below); a breakpoint-map problem is `UXD_BP_INVALID`, reported once.
Button/Input closed-set errors (`UXD_BUTTON_*`/`UXD_INPUT_*`) do not carry a
key path yet; they still preserve their code and message.

The per-family default constants (`DEFAULT_RADII`, `DEFAULT_SHADOWS`,
`DEFAULT_BORDERS`/`DEFAULT_BORDER_COLORS`, `DEFAULT_SURFACES`,
`DEFAULT_BUTTONS`, `DEFAULT_INPUTS`) are read from the same
`theme/base.json` as `DEFAULT_THEME`, not maintained separately.

A disabled control does not react to the pointer: the Button `hover`/`active`
and Input `hover` rules are `:hover:not(:where(:disabled, [aria-disabled="true"]))`
(`NOT_DISABLED`), with the same specificity as a plain `:hover`, so an author's
`.btn:hover` after the directive still wins.

### Zero silent output: leftover directives and unknown breakpoints (MIG-B6-14)

A directive at-rule (`@ds-typo`, `@ds-surface`, `@ds-button`, `@ds-input`) is
only recognized as a **direct child of the rule it styles**:

```css
.card { @ds-surface(contained); }              /* recognized */
@ds-surface(contained);                        /* UXD_DIRECTIVE_CONTEXT: at the document root */
.card { @media (min-width: 10px) { @ds-surface(contained); } }  /* UXD_DIRECTIVE_CONTEXT: nested under @media */
```

Directives style a whole rule and are not themselves responsive — put
responsive values on the individual properties instead
(`padding: xs(1rem) md(2rem);`). Any at-rule in the reserved `ds`/`ds-*`
namespace that isn't one of the four names above — a typo, or an alias that
was never implemented (`@ds-h1`, `@ds(h1)`) — fails as `UXD_DIRECTIVE_UNKNOWN`
with a "did you mean" suggestion when a configured directive is one edit away.
Previously an at-rule like this compiled through untouched, and a browser
silently discarded it along with every declaration inside it.

A responsive value's top-level function that is neither a configured
breakpoint nor a known CSS function fails as `UXD_BREAKPOINT_UNKNOWN` when it
appears next to a real breakpoint function in the same value, or is one edit
away from a configured breakpoint name:

```css
.a { padding: xs(1rem) xxl(2rem); }  /* UXD_BREAKPOINT_UNKNOWN: xxl is not configured */
.a { padding: xd(1rem); }            /* UXD_BREAKPOINT_UNKNOWN: one edit from "xs" */
.a { width: log(1, 2); }             /* fine — a known CSS function, not a typo of "lg" */
```

The known-function list (math, color, gradients, transforms, filters, and
UXDSL's own value functions) is `KNOWN_CSS_FUNCTIONS` from `uxdsl/language` —
consulted before any edit-distance check, so a real `log(...)` next to
`lg(...)` is never misread as a typo of it.

`color()` is a token reference only when its first argument looks like one
(`color(gray.300)`, `color(white)`); native CSS forms — relative color syntax,
an explicit color space — pass through untouched. The token must exist: the
default theme's `colors` holds `white`, `black` and the families its palette
uses (`gray`, `purple`, `pink`, `red`, `amber`, `green`, `sky`; see "The
default theme's Colors" below), so `color(brand.500)` fails as
`UXD_COLOR_REFERENCE` until your theme's `colors` defines `brand`:

```css
.a { color: color(from red srgb r g b / 0.5); }  /* untouched */
.a { color: color(display-p3 1 0 0); }           /* untouched */
.a { color: color(gray.300); }                   /* var(--uxdsl__color__gray-300) */
.a { background: color(white, 0.5); }            /* color-mix(in srgb, var(--uxdsl__color__white) 50%, transparent) */
.a { color: color(brand.500); }                  /* UXD_COLOR_REFERENCE: not in the default theme */
```

A `$var` holding a responsive expression expands like the expression written
inline: through `compile()` (the CLI and the adapters), Dart Sass substitutes
`$gap` in `$gap: xs(1rem) md(2rem); .a { gap: $gap; }`, and the plugin then
splits the value into the same base value plus `@media` block. The plugin on
its own reads no `$var`: it compiles CSS plus UXDSL, and Sass syntax there is
`UXD_SASS_CONTEXT` (see below).

### The structure of a responsive expression (stability phase 3)

A responsive expression is read before anything is rewritten, and four shapes
that used to reach CSS as text, or leave something invalid behind, are
located errors:

```css
.a { width: calc(100% - xs(1rem) md(2rem)); }   /* UXD_BREAKPOINT_CONTEXT: nested in calc(); write xs(calc(100% - 1rem)) md(calc(100% - 2rem)) */
.a { padding: xs(md(1rem)); }                     /* UXD_BREAKPOINT_CONTEXT: a breakpoint cannot nest in a breakpoint */
.a { padding: xs(); }                             /* UXD_BREAKPOINT_EMPTY */
.a { padding: xs(1px !important) md(2px); }       /* UXD_BREAKPOINT_IMPORTANT: write xs(1px) md(2px) !important */
.a { padding: xs(1px) 5px md(2px); }              /* UXD_BREAKPOINT_BASE: md(2px) has no xs() value, so md would get three parts */
```

The same `UXD_BREAKPOINT_CONTEXT` refuses a responsive value under
`@keyframes`, `@font-face`, `@page` or `@counter-style`, where a media query
cannot be nested (set the responsive value on a custom property outside, and
read `var()` inside). Tokens are still fine there: `@keyframes pulse { from {
padding: space(1); } }` compiles.

A rule the split emptied is removed with its last declaration: `.a { padding:
md(2rem); }` compiles to the `@media` block alone, not to an empty `.a {}`
followed by it. An empty rule the author wrote stays.

`!important` after the groups applies at every breakpoint; a lone group may
start at any breakpoint (`padding: md(2rem)` is "from md up"); when a value
has other parts next to a group, every group needs a base so the value keeps
the same number of parts at every width.

`analyzeResponsiveValue(value, breakpoints)` (`uxdsl/language`) reports the
same structure — groups, bases, nesting, empties — for an editor.

The PostCSS plugin on its own (`uxdsl/postcss`) compiles CSS plus UXDSL, and
no Sass (FEAT-010, DEC-05). A Sass construct reaching it — a `$variable`
declaration or reference, `@use`, `@forward`, `@mixin`/`@include`,
`@function`, `@extend`, `@if`/`@each`/`@for`/`@while` and the other Sass
at-rules, `#{…}` interpolation, an `&`-suffix selector such as `&__title`, a
`%placeholder` anywhere in a compound (`%base`, `a%primary`), a nested property
such as `font: { family: x; }`, a namespaced call such as `math.div()` or a
`//` comment (before a rule, or after a block's last declaration, which
PostCSS reads into that declaration's value) — fails as `UXD_SASS_CONTEXT` at
the construct's line and column, naming the fix: name the file `.uxdsl` and
compile it with `uxdsl build`, `compile()` or an adapter, where Dart Sass runs
first, or remove the Sass. PostCSS's own parser rejects a `#{…}` in a selector,
in a property name or bare in a value, and a `//` comment after a `;`, on a
line of its own inside a block or after the last rule, before any plugin runs:
those fail as its located `Unknown word` error. In a PostCSS chain, a Sass
construct none of the plugin's own steps read or change is held until the end
of the run (the plugin's `OnceExit`, after every plugin's `Once` and visitors)
and fails only if it is still there, so a plugin that resolves `&` selectors
or `$variables` in its visitors or in its own `Once` — postcss-nested's
`&_title`, `tailwindcss/nesting`'s, postcss-simple-vars' `$gap` — may be
listed before or after `uxdsl/postcss`: for a stylesheet that plugin in a
PostCSS pass of its own, then `uxdsl/postcss`, compiles, the run gives what
those two passes give. When the stylesheet also holds another UXDSL mistake
(an unknown token, a second `@ds-button` in a rule), the run reports the first
Sass construct instead, as the plugin alone does; run the two passes to see
that mistake. A construct the plugin's steps read still fails as
`UXD_SASS_CONTEXT` in a chain, in either order: a token's `$variable` argument
(`space($n)`), or a `$variable` holding a token or a responsive value
(`$pad: space(2)`, `$pad: xs(1rem) md(2rem)`). In a root of a PostCSS Document
(postcss-html and similar syntaxes), a construct still there when
`uxdsl/postcss`'s `Once` runs fails as `UXD_SASS_CONTEXT`: those roots are
checked there, before any plugin's visitors, so only a plugin listed first
that resolves the construct in its own `Once` (`tailwindcss/nesting`) chains
with it. For those, run the other plugin in a PostCSS pass of its own before
`uxdsl/postcss`, or move the file to `.uxdsl` and compile it with
`compile()`, where Dart Sass resolves them. A construct the other plugin
leaves fails as `UXD_SASS_CONTEXT` when the run ends, and an error that
plugin gives itself (postcss-simple-vars' undefined variable) is reported as
it gives it. The plugin alone reports the first Sass construct, and no
warning of its later steps. CSS that looks similar passes: native nesting (`&:hover`, `& .x`, `&.y`, a nested
`a:hover`), `0%` keyframe selectors, escaped selectors such as Tailwind's
`.\[\&_p\]\:mt-4`, `$` in a string, `url($img)` where Sass evaluates the call
(on a property that is not custom, as an `@import`'s URL), `--price: $5`, a
dotted call in `expression()`, whose argument is script, and CSS's own
`@function --name` and `@mixin --name`. Dart Sass keeps a `$variable` as
written, in a `url()` too, in a custom property (`--gap: $gap`,
`--bg: url($image)`), in the prelude of a plain-CSS at-rule it does not
evaluate (`@container`, `@layer`, `@keyframes`, `@property`, an unknown
at-rule, …), in a supports condition — in `@supports` or in an `@import`'s
`supports()` — except a declaration's name and a value on a property that is
not custom (it keeps `selector(.a-$gap)`, `font-tech($gap)` and
`(--x: $gap)`, and evaluates `(width: $gap)`), in an `@import`'s `layer()`, in
a `progid:` value, in a CSS `@function` body and in the arguments of
`expression()`, `element()`, `type()` and a vendor-prefixed `calc()` such as
`-webkit-calc()`, so there `compile()` reports `UXD_SASS_CONTEXT` too, with
the fix Sass needs: write `#{$gap}`.

`compile()` — what the CLI, `uxdsl/vite` and `uxdsl/webpack` run — compiles a
`.uxdsl` file with real Dart Sass (FEAT-010), so that a `.scss` file renamed to
`.uxdsl` compiles to the CSS Dart Sass produces for it (Bootstrap 5.3.8, renamed,
is byte-identical: `fixtures/sass-corpus`). It runs four stages, and each
changes only what it names:

1. **protect** (`src/sass/protect.ts`): in a `.uxdsl` file, UXDSL's own syntax
   that Sass would read differently — dotted keys such as
   `palette(primary.main)`, `$var` inside `@ds-*(…)` — is rewritten so that
   Dart Sass passes it through, with a column map back to the author's text.
   A `.scss`, `.sass` or `.css` file is served as written (a `$variable` or
   `palette(primary.main)` in a `.css` file is Sass's error, so UXDSL syntax
   goes in a `.uxdsl` partial).
2. **Dart Sass** (`src/sass/compile-sass.ts`): the entry is compiled exactly
   as Dart Sass compiles it — expanded style, nesting flattened (`&__title`
   concatenates), `@use`/`@forward`/`@import`, mixins, functions, control
   rules, maps and math — with `.uxdsl` resolved as a third Sass extension
   beside `.scss` and `.sass` (by Sass's own rules, and through the
   `node_modules` load paths and the directories of `SASS_PATH`, each kept as
   written and searched as Sass searches a load path, so a package can ship
   `.uxdsl` partials, and a `../x` that misses beside its file can still be
   found through a load path that exists (`<root>/node_modules/../x` is
   `<root>/x`), as in plain Dart Sass; in a package loaded through `pkg:`,
   Sass's own `.sass`, `.scss` and `.css` files answer a relative URL before
   a `.uxdsl` partial does). On macOS and Windows each loaded file is spelled
   in its on-disk case, read from its real path, except that a name stored in
   NFD and written in NFC, or one in a directory that cannot be listed, keeps
   the spelling it is written in, and that on Windows a component written as
   an 8.3 short name (`RUNNER~1`) keeps that spelling, and a file Dart Sass
   loads itself through `pkg:` is named as Dart Sass names it there, in lower
   case, in `loadedFiles`, the source map and `compile()`'s `dependencies`;
   a directory is listed only to spell a symlink's own name, so a build slows
   down with the number of entries in a directory above the project only
   where that directory holds a symlink on a loaded file's path. The
   package's own suites run on Windows in CI as well as on Linux, where
   `test/cli/watch-mode.test.js` runs and is reported outside the job's
   pass/fail, because on Windows one save can reach `build --watch` as two
   change events, and so two builds, the second finding its output
   unchanged; the file returns to that pass/fail once one save builds once
   there. On Windows
   a `../x` searched under a load path that does not exist can still be
   found, since Windows reads the `..` without the directory before it, as
   Dart Sass does there.
   Sass's import rules apply: `@import "x.css"`, and an `@import` with a media
   query, `layer()`, `supports()` or `url()`, stays a plain CSS `@import` (`@use`
   or `meta.load-css()` inlines a file), a file `@import`ed twice is included
   twice, `@import` reports Sass's `[import]` deprecation, and a loop or a
   missing file is `UXD_SASS`. A Sass failure is `UXD_SASS` at the author's
   file, line and column (Sass's code frame redrawn with the author's text and
   columns, a CRLF file's included), a Sass warning `UXD_SASS_WARNING`, and a
   project `@function` named like a UXDSL function (`space`, `tone`, or a
   breakpoint of the effective theme such as `md`, a project's own breakpoints
   included) wins where Dart Sass calls its bare name, with one
   `UXD_FUNCTION_SHADOWED` warning at the declaration (FEAT-010, DEC-17); a
   function reached under such a name only through `@forward … as <prefix>*`
   is not found, so its calls keep the token.
3. **restore**: `@ds-surface (contained)`, as Sass writes an unknown at-rule,
   is `@ds-surface(contained)` again.
4. **The UXDSL plugin**, on Dart Sass's output with PostCSS's default parser:
   the theme, the directives, responsive values, token functions and the
   reference check; nothing else in Sass's output changes. It runs the theme's
   engines once, inside `validateTheme`, and serializes the theme from their
   outputs; its reference check inspects nothing when there is nothing to
   check (no theme emitted, no directive or token function used, no
   `references.css` or `references.externalTokens` entry), and its responsive
   pass does not parse a value with no `(`. A rule nested after
   `@ds-button` or `@ds-input` therefore follows the directive's generated
   state rules. `compile()` also removes a top-level comment whose text starts
   with `# sourceMappingURL=` (Dart Sass keeps `/* # sourceMappingURL=… */`),
   in every `sourceMap` mode, as PostCSS removes it when it writes no map.
   Text Dart Sass prints from a string (`string.unquote()`, `#{…}`) that is
   not CSS fails at the author's position. PostCSS's parser rejects it as its
   own error, with no UXD code: a `;` or a brace, an unclosed comment or
   string, an unclosed bracket in a declaration, and a colon outside
   parentheses and strings in the value of a property that is not custom
   (`b: a:b`, which Sass prints for `string.unquote("a:b")`, `#{"a:b"}` or
   `selector.nest(".a", "&:hover")` in a value, is `Missed semicolon`; a
   custom property or a `progid:` filter with such a colon is read). The
   plugin reads a `//` printed in a value, outside a string, a `url()` and a
   custom property, as a `//` comment: `UXD_SASS_CONTEXT`, with the message
   it gives on its own, which suggests `compile()`.

Every position in Dart Sass's output that `compile()` reports — an error, a
warning, a reference issue, an `onWarning` issue — becomes the author's file,
line and column, found through the Sass stage's source map: the start of the
declaration or at-rule Dart Sass mapped (`heavy.uxdsl:18:66`), or, for a value
Sass copied, where it was written (a `$variable`'s definition, an `@include`
argument), the same on every PostCSS of the peer range; `error.showSourceCode()`
frames the author's line, one over 160 characters included (an error's
`endLine` and `endColumn` are its start). On a line the map does not cover,
the diagnostic names the entry with no line or column. A parse error in CSS
the plugin parses itself — the theme it generates (from a theme value with an
unclosed comment, say) or a `references.css` entry — keeps PostCSS's position
in that CSS, `<css input>:line:column`, under no file. A requested source map (`sourceMap: 'inline' | 'external'`) chains the
stage's map with PostCSS's and names only the author's files, as PostCSS names
a file — relative to `to` (to the working directory without it) and
URL-encoded — with their text; the CSS is identical in the three modes, and,
like Dart Sass's own output, it does not end with a newline. `warnings` lists
Dart Sass's warnings, then the plugin's; a warning with no position, such as
an unknown theme family's, is `{ text }` alone; an error `compile()` rejects
with carries, as `warnings`, those that came before it, and the CLI, the Vite
plugin and the webpack loader show them before the error. `dependencies` is every file
Dart Sass loaded (the entry, or `from`, first), then the theme file
`compile()` discovered and the local modules it requires. The `sass` option
(`{ silenceDeprecations?: string[], quietDeps?: boolean }`) is passed to Dart
Sass — `quietDeps: true` silences the deprecations of the files it loads
through a load path or `pkg:`, never those of the project's own files — and
any other key, or a wrong type, is an error. `compile({ source, from })`
compiles `source` as the file `from`, which need not exist and whose extension
decides how the text is read (`.scss`, `.sass` and `.css` as written, anything
else as `.uxdsl`); without `from`, `source` is an anonymous `.uxdsl` file in
the working directory, named `<css input>` in positions and maps.

The tests that pin the pipeline run on `sass` (Dart Sass, the current 1.x), a
regular dependency of this package (FEAT-010, DEC-04):
`test/core/sass-matrix.test.js` holds the 110-case matrix, every Sass-valid
source recorded from the `sass` package itself (`node
test/core/sass-matrix.record.js --update`) and compared with live Dart Sass,
`compile()`'s output included, byte for byte; `test/core/protect.test.js` runs
the 63 protect/restore cases through the `sass` package directly and through
`compile()`; `test/core/sass-source-maps.test.js` pins positions and the final
map through both stages, `test/core/sass-pipeline.test.js` the pipeline's
behaviors, and `test/core/compile-sass.test.js` checks the Sass stage against
Dart Sass on the same project written as `.scss`. The `compile()` guide's
[Sass inside `compile()`](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/compile.md#sass-inside-compile)
has all of this in one place, with compiled examples: the importer and import
rules, tokens as strings to Sass, functions named like UXDSL's, errors and
warnings.


### One theme validator (`validateTheme`)

There is one answer to "is this theme valid?", and every path asks the same
function for it: the PostCSS plugin (on the effective theme, before any engine
reads it), `generateThemeCss`, `applyTheme` and the CLI all call
`validateTheme(theme, { references? })` from `uxdsl/theme`. The
packaged JSON Schema is generated from the validator's own patterns, so an
editor rejects the same names and leaves. The result is
`{ ok, theme, errors, warnings }`; each issue is `{ code, path, message }`, and
`theme` is a deep copy of the input, **unchanged** — nothing is normalized or
coerced.

What it checks, in order:

- **Structure — `UXD_THEME_INVALID`, with the key path.** Every leaf is a
  nonempty string; a number, boolean, `null`, array or object where a string
  belongs is an error (`spacing.1: 8`, `fontWeight: 700`, `palette.primary.light:
  null` all fail — none of them is coerced, and none reaches CSS as `8`, `null`
  or `[object Object]`). A `breakpoints` value is a finite number, never
  `"768"`. `fonts` is closed to `families` and `google` (`google` is an array of
  nonempty Google Fonts specs); `modes` is closed to `dark`, and `modes.dark` to
  `palette`. A palette family is an object of variants, never a single color.
  Role, family and breakpoint names (typography roles, surfaces, buttons,
  inputs, palette and color families, `fonts.families`, breakpoints) match
  `^[a-z][a-z0-9-]*$`; token keys (spacing, densities, radii, borders, shadows,
  color shades, palette variants) may also start with a digit. A value cannot
  contain `;`, `{` or `}`, and its parentheses must balance — a theme string is
  compiled into a stylesheet, so a value carrying `; } .hack {` used to inject
  a rule.
- **Breakpoints, once — `UXD_BP_INVALID`.** The effective map (the base theme's
  plus yours) needs a zero-width base and distinct, finite, non-negative widths.
  The engines no longer restate this under their own family (`UXD_TYPO_BP`,
  `UXD_EDGE_BP`, … are gone); a theme value naming a breakpoint the map does not
  have is that family's `_VALUE` error.
- **Engines.** The same `compile*Rules` the CSS paths run: closed field sets
  (`fontsize` is `UXD_TYPO_FIELD`, `focusVisible` is `UXD_BUTTON_STATE`),
  Surface references, responsive expressions — each judged by its owner, with
  its own code.
- **References**, unless `references: false`: the generated theme's `var()`
  graph, as `UXD_REFERENCE_MISSING`/`UXD_REFERENCE_CYCLE`. The plugin passes
  `false` here because it checks the references of the exact stylesheet it
  emits, once at the end.

An unknown **top-level** family is a warning (`UXD_THEME_FAMILY`), never an
error: nothing compiles it into CSS, so this catches a typo (`color` instead of
`colors`) or a stray field from copy-pasting the wrong file — but the validator
cannot tell a typo from a family a newer version knows about. The PostCSS plugin
reports it through `result.warn`, the CLI prints it, `applyTheme` returns it
in `warnings`. The recognized families are `KNOWN_THEME_FAMILIES`
(`breakpoints`, `spacing`, `palette`, `fonts`, `colors`, `typography_details`,
`densities`, `inputs`, `buttons`, `surfaces`, `shadows`, `borders`, `radii`,
`modes`, `typography`); `$schema` is metadata and is ignored.

The families whose own design is a registry of named entries —
`typography_details` (roles), `palette` (families), `fonts.families`, and the
Surface/Button/Input roles — are **open**: every name your theme declares is
compiled, whether or not it appears in this package's own defaults, so
`palette.brand`, `fonts.families.marketing` or `typography_details.display-xl`
are ordinary valid names. Only their *shape* (the pattern above) is checked.

`validateTheme` replaces the former `validateAndNormalizeTheme`, which is removed.
Nothing is normalized: multi-word font families are emitted exactly as written by both the
plugin and `generateThemeCss` (`Inter Tight, sans-serif` stays unquoted, which is
valid CSS), and its former `requireXsForResponsive` option — dead since a base
value became mandatory — is ignored.

---

## What a partial override actually inherits

A theme is the packaged base plus your override, merged key by key. That is the
product's design, not an accident — you write only what differs. What is easy to
miss is that "key by key" reaches all the way down:

```json
{ "palette": { "primary": { "main": "color(green.700)" } } }
```

In light mode you now have a green `primary.main` **and the base theme's purple
`primary.dark`, `primary.light` and white `primary.contrast`.** Nothing is
wrong, and nothing warns: your button is green, and its `:hover` — which uses
`primary.dark` — is purple. To change the hover too, override `dark` as well:

```json
{ "palette": { "primary": { "main": "color(green.700)", "dark": "color(green.900)", "contrast": "color(white)" } } }
```

Dark mode still uses the base theme’s `color(purple.200)` for `primary.main`.
Change `modes.dark.palette.primary` to adjust that mode too.

The same applies to a `typography_details` role: setting `h1.fontSize` keeps the
base's `fontWeight` and `lineHeight` for that role.

Two commands make this visible rather than surprising:

```bash
uxdsl theme --diff       # every value, labeled "project" or "default"
uxdsl theme --contrast   # do the resulting pairs meet WCAG?
```

`--diff` prints a one-line summary on **stderr** for each entry that mixes both
sources, leaving stdout a clean JSON document:

```text
[uxdsl] palette.primary mixes your values (main) with base values (light, dark, contrast)
```

`--contrast` answers the question that actually matters after a partial
override. The green above against the inherited white `contrast` is about
3.11:1 — below WCAG's 4.5:1 for text — and the report names the pair, its mode,
state, breakpoint and ratio. It exits 1 when anything fails, and it is
deliberately **not** part of `build`.

With no override the packaged base theme passes its own gate (since
stability phase 5 — before it, 123 pairs failed and the command exited 1
for everyone; see "Current status against `theme/base.json`" above), so a
failure is a pair *your* override introduced. The report still lists the
pairs the packaged exceptions cover under `excepted` — the canvas-identity
families `surface`, `light` and `dark` used as a tone — and a clean exit
says how many on stderr; they are not counted as passing.

---

## Applying a theme at run time (`applyTheme`)

Your theme is JSON: a base plus your override. A build compiles that JSON;
`applyTheme` applies the *same* JSON in the browser, so changing a value needs
no rebuild. It is synchronous — when it returns `ok: true`, the stylesheet and
the reported state already agree; when it returns `ok: false`, nothing moved.

```ts
import { applyTheme, getAppliedTheme, resetTheme, subscribeTheme } from 'uxdsl/runtime';

// Once, at startup: hand it the override your project was built with.
applyTheme(projectOverride, { replace: true, styleId: 'uxdsl-ssr-theme' });

// Later: a patch merges over what is applied.
const result = applyTheme({ palette: { primary: { main: '#0ea5e9' } } });
if (!result.ok) console.error(result.error.message);
```

`uxdsl/runtime` does not load PostCSS. It validates and generates with the same
engines as the build, which build the theme as blocks of declarations and
serialize them once (`src/css-blocks.ts`); the reference check reads those
blocks rather than parsing the CSS it just wrote. A browser bundle of the five
functions is about 95 KB minified, 30 KB gzip (it was 159 KB / 51 KB, PostCSS
included) — `test/runtime-bundle.test.js` bundles it with esbuild, fails if a
PostCSS module is in it, and holds it under a 110 KB budget. `uxdsl/theme` is
held to the same rule.

The first call has to be the override the project actually compiled with (`{}`
for a zero-config project). The library cannot infer it: reading compiled CSS
back does not reconstruct your JSON. That call also fixes the managed
`<style>` — an element with that id is *adopted*, which is how a
server-rendered theme tag is taken over without a second one appearing at
hydration.

| Call | Does |
| --- | --- |
| `applyTheme(patch, opts?)` | Merges `patch` over the applied override, or replaces it with `replace: true` |
| `getAppliedTheme()` | The applied override, as a copy. `{}` before initialization |
| `resetTheme({ clearPersist? })` | Restores the override you initialized with — not the packaged base |
| `loadPersistedTheme({ key? })` | Applies a stored override, validated like any other patch |
| `subscribeTheme(listener)` | Notified after each success; returns the unsubscribe function |

`persist` is per call: persisting once does not make later calls persist.
Saving happens *after* the visual commit, so a storage failure comes back as
`ok: true` with an explicit warning rather than pretending the theme did not
apply — or pretending it was saved.

### One runtime API

`applyTheme`, `getAppliedTheme`, `resetTheme`, `subscribeTheme` and
`loadPersistedTheme` are the whole browser API. The per-token setters that
predated it (`updatePalette`, `updateColor`, `updateSpacing`, the
`breakpoints`/`spacing`/`colors` objects, `link`/`subscribe`) are removed:
they wrote inline styles on `<html>`, which beat any stylesheet, so a page
that used both could call `applyTheme`, get `ok: true`, and see nothing
change. Every value they could set is one `applyTheme` patch — the mapping is
in the CHANGELOG under "Removed" — and `loadPersistedTheme({ key })` reads
exactly that one key: it no longer converts the four keys the old setters
persisted under.

### What it will refuse, and why

`applyTheme` replaces a stylesheet of custom properties. It cannot rewrite the
rules your **build** already compiled: the declarations a `@ds-button` expanded
into, or the `@media` queries baked into a component's responsive declaration.
So a patch that changes *which declarations a directive would emit* is rejected
with `UXD_THEME_STRUCTURE`, naming what changed and telling you to rebuild:

| Rejected — rebuild required | Allowed — applied immediately |
| --- | --- |
| Changing which fields an existing typography role emits | Changing any token's value |
| Introducing a state a role does not emit (`active`, say) | Responsive expressions over the same thresholds |
| Changing the Surface a Button or Input composes from | Dark-mode (`modes.dark`) colors |
| Moving an existing breakpoint threshold | Adding a new token or breakpoint name |
| A palette family losing `main`/`dark`/`contrast` | A field a role already emits |

The distinction is derived from the engines themselves — the same
`buttonDeclarations`, `inputDeclarations`, `surfaceDeclarations` and
`resolveTypographyRole` the compiler emits with — so a field added to an engine
is accounted for without anyone updating a list.

On the server there is no state to share: call `generateThemeCss(theme)` and
render the result. `applyTheme` reports `UXD_THEME_ENVIRONMENT` where there is
no document rather than silently doing nothing.

---

## Typed config and theme (`defineConfig`, `$schema`)

Most UXDSL mistakes are typos, and they are made while writing configuration —
where nothing used to help. `sourceMaps` and `palete` compile to *nothing at
all*, with no compile error, because an unknown key is simply not read (only
the theme validator's unknown-family warning flags `palete`); `fontsize` and
`focusVisible` do fail (`UXD_TYPO_FIELD`, `UXD_BUTTON_STATE`), but only once
you build. Since beta.6 the editor catches all four as you type.

Setting this up in a consuming app — which of these `uxdsl init` already writes,
the `$schema` path in a monorepo, and the VS Code extension for `.uxdsl` files —
is covered from the start in
[the CLI guide's "Editor support"](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md#editor-support).

**In a plain `uxdsl.config.cjs`**, with no TypeScript in the project — the form
`uxdsl init` writes since `0.5.0-beta.8` (then the `uxdsl-cli` package),
type-only, nothing loaded at run time:

```js
// @ts-check
/** @type {import('uxdsl/config').UxdslConfig} */
const config = {
  entry: './src/app.uxdsl',
  outFile: './dist/app.css',
  sourcemap: 'external',
};

module.exports = config;
```

`// @ts-check` is what makes the editor report errors in plain JavaScript, and
the type has to sit on the `const`: placed directly above `module.exports = {…}`
it checks nothing. Or, with a run-time `require` that needs `uxdsl`
resolvable from the config's directory (a project dependency, not an `npx`-run CLI):

```js
// @ts-check
const { defineConfig } = require('uxdsl/config');

module.exports = defineConfig({
  entry: './src/app.uxdsl',
  outFile: './dist/app.css',
  sourcemap: 'external',
});
```

`defineConfig` returns its argument unchanged — it exists so the object literal
is checked against `UxdslConfig`. It is deliberately **not** generic: a
`defineConfig<T extends UxdslConfig>` infers `T` from the literal, extra keys
and all, which would accept the typo it is supposed to catch.

The check applies to a *fresh object literal*. For a config assembled
beforehand, annotate it where it is defined, or use
`satisfies UxdslConfig` — passing an already-widened variable through
`defineConfig` cannot recover what the earlier assignment discarded.

**In TypeScript**, the types are exported from the package root:

```ts
import type { UxdslTheme, UxdslThemeOverride, UxdslOptions, UxdslConfig } from 'uxdsl';
```

`UxdslTheme` is a complete theme; `UxdslThemeOverride` is the partial patch
`resolveTheme` merges over the base, with arrays replaced rather than merged.
The former `UxDslOptions` alias was removed in stability phase 1; the type is `UxdslOptions`.

**In a `uxdsl.theme.json`**, point `$schema` at the packaged JSON Schema:

```json
{
  "$schema": "./node_modules/uxdsl/schema/theme.schema.json",
  "palette": { "primary": { "main": "#7e22ce", "contrast": "#ffffff" } }
}
```

What is closed and what is open is the same split the compiler makes, because
the schema and the types are both generated from the engine constants rather
than hand-written beside them:

| Closed — a typo is an error | Open — a project extends it |
| --- | --- |
| Theme family names (`KNOWN_THEME_FAMILIES`) | Palette family names (`palette.brand`) |
| `typography_details` field names | `typography_details` role names |
| Surface / Button / Input field names | Surface / Button / Input role names |
| Button and Input state names | `fonts.families` role names |
| `modes` (only `dark` is compiled) | Spacing, density, shadow, border, radius keys |

A family that gains a field in a future release appears in both without anyone
remembering to copy it; one that is removed stops type-checking.

Note that `$schema` itself is metadata, not a family: it compiles to nothing by
design, and the theme validator does not report it as an unknown family.

---

## Source maps

This plugin has no source-map option of its own — it works with PostCSS's
own `map`, so a project that already asks for maps in its
`postcss.config.js` gets them with no extra configuration:

```js
postcss([require('uxdsl/postcss')()]).process(css, {
  from: 'src/panel.uxdsl',
  to: 'dist/panel.css',
  map: { inline: false },
});
```

Positions point at the `.uxdsl` you wrote, not at the compiled CSS:

| Output | Maps back to |
| --- | --- |
| A declaration the plugin rewrote (`density()`, `palette()`, …) | That declaration's own line |
| A responsive declaration split into `@media` rules | The single original declaration |
| Every declaration `@ds-button`/`@ds-surface`/`@ds-input`/`@ds-typo` expands into | The directive's own line |
| A declaration from an `@import`-ed partial | That partial, at its own line |

The theme CSS `@uxdsl theme;` emits (the `:root` custom-property blocks,
the `@media` mode blocks, the generated component classes) is deliberately
**not** mapped: it is built from your theme JSON and has no origin in any
`.uxdsl` file, so it lands under PostCSS's own `<no source>` placeholder
with no `sourcesContent`. Through beta.5 each generated block instead
became an invented `<input css …>` source with its entire body inlined in
the map — a handful of authored lines could produce a map several times the
size of the CSS, listing eight "files" that do not exist. Since 0.5.0-beta.6 `sources` is
limited to files you can actually open.

Compiling through the `uxdsl` CLI instead? It exposes this as
`--sourcemap`/`--no-sourcemap` and a `sourcemap` config option (spelled like
the flag), and writes the `.map` file next to the CSS — see
[the CLI guide](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md).

---

## Verified from a real install

`fixtures/mig07-consumer/` (in the monorepo, `npm run
verify:consumer-fixture`) installs this package from an actual `npm pack`
tarball — never the monorepo's TypeScript source — and compiles a theme
entry plus four CSS-Module-style panel entries against it. That check is
what caught `package.json`'s `exports` map missing `"./package.json"`,
which broke `require("…/package.json")` for any consumer that
reads a dependency's own version that way; fixed in 0.5.0-beta.1.

The package's own test files run in parallel against the built `dist/`, so
none of them may rebuild it: the one test that inspects the packed file list
runs `npm pack --dry-run --ignore-scripts`, since `prepack` would recompile
`dist/` under the others. Each removes the temporary directories it makes:
those made through `test/helpers/temporary-directory.js` when the tests pass,
keeping them and printing each path when they fail, and the others when the
test or file that made them ends, whatever the outcome. The repository's
`npm test` runs its steps in a temporary directory of its own and fails,
naming each entry, when a passing step leaves one there.

`fixtures/release-1.0/` (`npm run verify:1.0`) does the same from the one
tarball, and among its checks exercises the CLI's
`builds` array end to end: a theme entry and four component entries built
from one `uxdsl.config.cjs`, a partial theme with `externalTokens` and a
theme-file-only `breakpoints.xl`, exactly one entry defining `:root`
across the five outputs, and both negative controls (an unknown token still
fails; without the marker no entry defines `:root` and the build warns
`UXD_THEME_MARKER` once).

## Guide for AI agents

Since `0.5.0-beta.8` (then `postcss-uxdsl`), the package ships the UXDSL
agent guide at `docs/agent-guide.md`, generated from
the repository's `AGENTS.md` for this exact version. Point a consuming project's
agent instructions at `node_modules/uxdsl/docs/agent-guide.md` rather
than keeping a copy that ages with each upgrade.

---

## License

MIT © [Ricardo Santoyo](https://github.com/rsantoyo-dev)
