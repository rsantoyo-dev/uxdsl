# Changelog

All notable changes to `uxdsl` are documented here. Up to 0.5.0-beta.6 the
same code shipped as five packages — `postcss-uxdsl`, `uxdsl-core`,
`uxdsl-cli`, `vite-plugin-uxdsl` and `uxdsl-webpack-loader` — and the entries
below that release name them as they were then. Dates are omitted for entries
that have not been published to npm — the package version stays at whatever
`package.json` currently says until a release actually happens. See
[`docs/migration.md`](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/migration.md)
for a narrative migration guide covering the same ground.

## 0.5.0-beta.9.1 — unreleased

The patch after `0.5.0-beta.9` (see `docs/releases/0.5.0-beta.9.1.md`). No
compiled CSS, theme value or diagnostic changes; one entry is added.

### `uxdsl/next`: import `.uxdsl` files in Next.js

`import './styles.uxdsl'` in a Next.js root layout failed: Next reads `.css`,
`.scss` and `.sass` and refuses any other stylesheet (`Module parse failed`
under webpack, `Unknown module type` under Turbopack). The new entry
`uxdsl/next` exports `withUxdsl(nextConfig, options?)`:

```js
// next.config.js
const { withUxdsl } = require('uxdsl/next');

module.exports = withUxdsl({ /* the app's own config */ });
```

- A global `.uxdsl` stylesheet (with `@uxdsl theme;`) imported from the root
  layout or `pages/_app`, and CSS Modules named `*.module.uxdsl` imported from
  components, go through Next's own CSS pipeline with `uxdsl/webpack`
  compiling them first: Dart Sass, then UXDSL, as everywhere else.
- webpack (Next 13.5 and later, `--webpack` on 16): each of Next's `.scss`
  rules gets a `.uxdsl` twin, and each `.uxdsl` request gets the query
  `?uxdsl.css`, the path the App Router recognizes as a stylesheet when it
  collects a server component's CSS. Turbopack (Next 15.3 and later, the
  default of 16): `turbopack.rules` for `*.module.uxdsl` and `*.uxdsl`.
- `next dev` follows the stylesheet, every partial it loads and the theme
  file under both bundlers.
- The entry's types declare `*.uxdsl` (a side-effect import) and
  `*.module.uxdsl` (an object of class names): a `next.config.ts` that imports
  `uxdsl/next` brings them, or `/// <reference types="uxdsl/next" />` in a
  `.d.ts` beside a `next.config.js`.
- The app's own config is kept: every key, its `webpack` function (run after),
  its `turbopack.rules` (its rule for a `.uxdsl` glob wins); a config function
  stays a function.

`fixtures/next-adapter` installs the packed tarball with `next@~13.5` and
`next@^16`, builds and serves the app under each bundler, and reads it in
Chrome (51 checks, including a control without `withUxdsl`). See
[`docs/integrations/next.md`](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/next.md).

## 0.5.0-beta.9 — unreleased

No `0.5.0-beta.7` was ever published. `0.5.0-beta.8` (2026-10-08) was the last
release of the five-package layout, built from `0446d7c` without the stability
work.

The first release of the one package, `uxdsl`: stability phases 0–5, the
dependency replacements (no `braces`, no `postcss@7`), the first half of phase
6 (the playground site) and FEAT-010's beta.9 stories. This section also keeps
the entries of FEAT-009's beta.7 stories (marked "FEAT-009, MIG-B7-…"), which
reached npm first in `0.5.0-beta.8` under the former names; MIG-B9-52 moves
them. See `docs/releases/0.5.0-beta.9.md`.

### What changes for you

- One package: `npm i -D uxdsl` replaces `postcss-uxdsl`, `uxdsl-core`,
  `uxdsl-cli`, `vite-plugin-uxdsl` and `uxdsl-webpack-loader`. Imports move to
  `uxdsl`, `uxdsl/postcss`, `uxdsl/vite`, `uxdsl/webpack`, `uxdsl/runtime` and
  `uxdsl/theme`, and it needs Node 20.19 or later.
- `.uxdsl` files compile with real Dart Sass: variables, maps, mixins,
  functions, `@use` and control rules behave as Sass defines them, and the
  compiled CSS takes Dart Sass's formatting.
- The theme is written only where `@uxdsl theme;` appears: put it once in your
  global stylesheet. The `includeTheme` option and the `--include-theme` flags
  are gone.
- The theme file is `uxdsl.theme.json` or `uxdsl.theme.js`/`.cjs` and exports
  the theme itself; `references` moves to `uxdsl.config.cjs`, and
  `uxdsl watch` becomes `uxdsl build --watch`.
- One spelling per construct: `palette(family.variant)`,
  `color(family.shade)`, `@ds-button(role tone size)`. The shipped codemod
  rewrites the old spellings, and a misspelled function name is an error that
  suggests the right one.
- `@media (--lg) { … }` applies a block from a theme breakpoint up and moves
  with the theme.
- In the browser, `applyTheme` and the rest of `uxdsl/runtime`'s theme API
  replace the per-token setters.
- A role's edge is two fields: `border` names a Border token and
  `border-color` paints it. A theme that wrote a role's color inside its
  `border` writes `border-color` instead.
- Some colors, focus rings and disabled states of the base theme change: read
  the `Visual changes` tables before upgrading.

### Catalog and contrast-exception wording (documentation audit)

No compiled CSS, theme value or contrast result changes. Texts a tool reads:

- `DIAGNOSTIC_CATALOG`: the Surface, Button and Input map entries describe
  role objects; `UXD_SURFACE_FIELD` names its seven fields, `border-color`
  included; `UXD_EDGE_ARGUMENT` and `UXD_SHADOW_ARGUMENT` cover no argument as
  well as more than one; `UXD_THEME_PERSIST` says which failures are a warning
  and which return `ok: false`; `UXD_EDGE_MAP`, `UXD_DENSITY_KEY`,
  `UXD_SURFACE_REFERENCE` and `UXD_DIRECTIVE_UNKNOWN` are reworded.
- `theme/base.contrast-exceptions.json`: the `surface` pattern's reason gives
  the ratios its `dark` reaches as hover and selected text (3.13:1, 3.21:1).
  Its id, pattern and the pairs it covers are unchanged.

### `applyTheme` and per-tone variants

#### Fixed

- A patch that makes a Button/Input state value tone-independent
  (`hover.bg: "palette(error.main)"`) now reaches toned components. Its
  per-tone variants left the managed stylesheet, but a theme compiled into
  the CSS (`@uxdsl theme;`) kept them with the old value, beating the
  fallback. The managed stylesheet now resets each variant the project's
  theme defines and the applied one does not (`initial`).

#### Visual changes

- None at build time.

### A role's edge is a Border token and a color: `border-color`, `underline-color`

Surfaces, Buttons and Inputs gain the field `border-color`, and Inputs
`underline-color`. In a role, `border` names a Border token, which gives the
edge its width and style at every breakpoint, and `border-color` paints it; a
role that defines no `border-color` shows the token's own color. `underline`
and `underline-color` are the same pair for an Input's bottom edge. The base
roles are written that way, so the edges of `@ds-surface`, `@ds-button` and
`@ds-input` follow the theme's `borders` instead of a `1px solid` written
into each role.

| Base role | Before | Now |
| --- | --- | --- |
| `surfaces.contained` | `border: 1px solid palette(surface.dark)` | `border: border(1)`, `border-color: palette(surface.dark)` |
| `surfaces.outlined` | `border: 1px solid palette(neutral.main)` | `border: border(1)`, `border-color: palette(neutral.main)` |
| `surfaces.flat` | `border: none` | `border: border(0)` |
| `buttons.outlined` `hover`, `selected` | `border: 1px solid tone(dark)`, `1px solid tone(main)` | `border-color: tone(dark)`, `tone(main)` |
| `inputs.contained`, `inputs.outlined` `focus`, `invalid` | `border: 1px solid tone(main)`, `1px solid palette(error.main)` | `border-color: tone(main)`, `palette(error.main)` |
| `inputs.underline` | `border: none`, `underline: 1px solid palette(neutral.dark)` | `border: border(0)`, `underline: border(1)`, `underline-color: palette(neutral.dark)` |
| `inputs.underline` `focus`, `invalid` | `underline: 1px solid tone(main)`, `1px solid palette(error.main)` | `underline-color: tone(main)`, `palette(error.main)` |

A toned `outlined` Surface keeps its `border` token and takes the tone's
`main` as `border-color` (it used to write `1px solid` itself).
`checkThemeContrast` reads the color longhand and now checks an Input's
bottom edge too: the base theme reports 1032 pairs checked, 0 failing, 116
excepted (1004/0/111 before). The 5 new excepted pairs are the `underline`
Input's focus edge in the canvas-identity tones, the class the three shipped
patterns already cover. A `border-color` that names its sides apart
(`#ffffff #000000`) is checked side by side, each color against the page,
instead of by its last color alone.

#### Breaking

- **A `border` written alone keeps the color the role already has.** The
  directive emits `border` and then `border-color`, so a theme that set
  `surfaces.contained.border: "2px solid palette(brand.dark)"` now gets a
  2px edge in `palette(surface.dark)`. Write the color where it belongs:
  `"border": "border(2)", "border-color": "palette(brand.dark)"`. The same
  holds for a custom Surface role (it inherits `contained`'s `border-color`),
  for the `outlined` Button's `hover` and `selected` states, for the
  `contained` and `outlined` Inputs' `focus` and `invalid` states, and for
  `underline`/`underline-color` on the `underline` Input. A state the base
  role gives no `border-color` (a `contained` Button's `hover`) still takes
  a whole `border` value, color included. A `border` declaration written in
  a stylesheet after the directive is unchanged: it resets all three.
- **The variables of those states are renamed with their field.**
  `--uxdsl__button__outlined-hover-border` and `-selected-border`,
  `--uxdsl__input__contained-focus-border`, `-invalid-border` (and
  `outlined`'s) are now `…-border-color` and hold a color;
  `--uxdsl__input__underline-focus-underline` and `-invalid-underline` are
  `…-underline-color`. `--uxdsl__surface__contained-border` and
  `--uxdsl__surface__outlined-border` now hold `var(--uxdsl__border__1)`,
  next to the new `--uxdsl__surface__contained-border-color` and
  `--uxdsl__surface__outlined-border-color`. A stylesheet that reads one of
  the old names directly has to follow.
- **Surface roles named `x` and `x-border` collide**:
  `UXD_SURFACE_NAME_COLLISION`, because `x.border-color` and
  `x-border.color` produce the same variable. Rename one of the two.
- **At run time, a `border-color` on a role or state that has none is a
  structural change.** `applyTheme({ surfaces: { flat: { "border-color": … } } })`
  is refused with `UXD_THEME_STRUCTURE`, like any field a build did not
  compile; changing a `border-color` that exists, or `borders.1`, applies
  live.

#### Visual changes

- None with the base theme's own `borders`: `border(1)` is `1px solid`, and
  each role paints it with the color it had.
- **A theme that changed `borders.0` or `borders.1` now sees it on every
  role.** With `"borders": { "1": "xs(1px solid …) md(2px solid …)" }`, the
  `contained` and `outlined` Surfaces, every Button and Input built on them
  and the `underline` Input's bottom edge are 2px from `md` up; they stayed
  1px before. The color is still each role's `border-color`, not the
  token's.
- **`flat` and the `underline` Input follow `borders.0`** where they wrote
  `none`; the base value of `borders.0` is `none`.

### The release candidate: Node 20.19 or later, and the release gate (MIG-B9-91)

#### Breaking

- **`uxdsl` declares `"engines": { "node": ">=20.19" }`.** It is the range
  its dependencies already required: `sass` 1.107 and the `chokidar` 5 and
  `readdirp` 5 that `sass` installs declare `>=20.19.0`. On an older Node,
  npm now warns when it installs `uxdsl` (and refuses with `engine-strict`),
  where before it installed and the first compile could fail inside `sass`.
- **The object `uxdsl/postcss` returns has `prepare`, not `Once`.** PostCSS
  calls `prepare(result)` for each run and uses the `Once` and `OnceExit`
  listeners it returns, so a plugin listed in `postcss.config.js` is
  unaffected. A plugin of your own that wraps `uxdsl/postcss` and called its
  `Once(root, helpers)` itself fails with `plugin.Once is not a function`:
  call `plugin.prepare(result)` in your own `prepare(result)` and forward
  both listeners, `OnceExit` included (it judges what `Once` held). This
  changed with "uxdsl/postcss in a PostCSS chain" below; the release
  candidate's check of a real project found it.

#### Changed

- **The two earlier passages of this section that describe `includeTheme`
  as current are superseded** by "The theme is emitted only at
  `@uxdsl theme;`; `includeTheme` is removed" below: the bullet "`init`'s
  entry" in "The CLI, Vite and webpack on the Sass pipeline", and "Added:
  `@uxdsl theme;`". The Next.js setup is `'uxdsl/postcss': {}` in
  `postcss.config.js` plus `@uxdsl theme;` once in the global stylesheet.
- **`npm run verify:1.0`** (the release gate, in this repository) checks the
  `engines` field against every installed package's, checks that the
  playground's lockfile records the package's dependencies, measures its
  near-linearity check on the fastest of five interleaved rounds of 1600 and
  3200 blocks (at 400 and 800, the theme's own declarations hid work
  quadratic in the declarations), gives the playground walk a free port, and
  removes its temporary directories when it passes.
- **A theme file under a former name** (`uxdsl.theme.config.*`) fails with a
  message that also says what a file exporting `{ theme, references }` does:
  export the theme itself and move `references` to `uxdsl.config.cjs`.
  Before, it said "the contents stay the same", which is not so for that
  file.

#### Visual changes

None: no compiled output changes.

### Breakpoint media queries: @media (--<breakpoint>) (MIG-B9-30)

#### Added

- **`@media (--<breakpoint>)`.** In an `@media` prelude, `(--<bp>)` names a
  breakpoint of the effective theme and compiles to the query `<bp>()` emits,
  `(min-width: <px>px)`, on both paths: `@media (--lg) { … }` applies from
  `lg` up and moves with the theme. Only that token changes; the rest of the
  prelude (media types, `and`/`not`/`only`, other features, lists, comments)
  stays as written, at any depth. Names match in any case, as the functions
  do. Through `compile()`, Dart Sass bubbles a nested
  `.nav { @media (--lg) { @ds-surface(flat); } }` out of its rule, so the
  directive applies from `lg` up; Sass's merge of nested queries
  (`@media print { .a { @media (--lg) {…} } }` → `print and (min-width: 1024px)`)
  is pinned by a test. A literal query is never rewritten, and every
  stylesheet whose `@media` preludes hold no `--` compiles to the same bytes
  as before (a breakpoint name without its parentheses, `@media --lg`, is now
  `UXD_BREAKPOINT_CONTEXT`; a dashed name inside a function, `var(--lg)`, is
  left as written).
- **`UXD_BREAKPOINT_CONTEXT` for a breakpoint where it cannot apply:**
  `(--xs)`, the base breakpoint, which has no query; `@media (--bp)` under
  `@keyframes`, `@font-face`, `@page` or `@counter-style`; and a breakpoint
  name outside parentheses in an `@media` prelude (`@media --lg`, what Dart
  Sass prints for an unquoted `$q: (--lg); @media #{$q}`).
- **`UXD_BREAKPOINT_SHADOWED`, a warning.** A `@custom-media --<bp> <query>;`
  at the top level of the stylesheet, for a theme breakpoint's name in any
  case, replaces that breakpoint in every `(--<bp>)` of the compilation:
  wherever it is written (after its use, or in a `@use`d partial through
  `compile()`), the last definition of a name winning, each definition
  warning once, located at it. The `@custom-media` stays in the output, and
  `<bp>()` and stylesheets compiled apart keep the theme's query. Its query
  replaces a token that is a whole item of the prelude's list as written
  (`true` → `all`, `false` → `not all`), and is wrapped in parentheses inside
  a compound item when it is a condition; a query with a media type, a
  keyword or a list there is `UXD_BREAKPOINT_CONTEXT`, and so is a
  `@custom-media` for a breakpoint the stylesheet uses written inside a rule
  or an at-rule. A `@custom-media` for any other name is left as written,
  with its uses.
- **`UXD_BREAKPOINT_CONTEXT` for a responsive value directly in an
  `@media (--bp)` block nested in a rule, with `uxdsl/postcss` alone.** CSS
  nesting keeps such a block inside its rule, and the media block each
  breakpoint of the value would get has no selector to carry. The message
  shows the prelude as written and the three forms that work (the value on
  the rule, the rule inside a top-level block, or `compile()`, where Dart
  Sass moves the block out of the rule). A literal nested `@media` with a
  responsive value compiles to the same bytes as before. The cascade
  between a block and `<bp>()` on the same property is pinned by a test:
  through `compile()` the one written later wins; with the plugin alone
  `<bp>()`'s `@media` follows the rule and wins.
- **`LANGUAGE_COMPLETIONS.customMedia`** (`uxdsl/language`): the default
  breakpoints an `@media` prelude can name, derived from
  `DEFAULT_BREAKPOINTS` without the zero-width base,
  `['--sm', '--md', '--lg', '--xl']`. `.functions` and `.directives` are
  unchanged, and so are the entries' export lists.
- **Highlighting of `(--<breakpoint>)` in `uxdsl-vscode`.** The generated
  grammar gains a `breakpointMedia` entry (scope
  `support.constant.breakpoint.uxdsl`, any case) and `injections` into VS
  Code's CSS `@media` header and rule body, so `(--lg)` is highlighted in a
  top-level `@media` and in one nested in a rule; `var(--lg)`, `--lg: 1px`,
  `@container (--lg)`, `(--xs)` and a name that is not a default breakpoint
  are not.

#### Changed

- **An unknown `(--name)` in an `@media` prelude fails.** One that is
  neither a breakpoint of the theme nor a top-level `@custom-media` of the
  stylesheet, which passed through as written (a block no browser applies),
  is now `UXD_BREAKPOINT_UNKNOWN`, listing the breakpoints usable in `@media`
  and, when one is close, `Did you mean "(--lg)"?`. It is judged at the
  plugin's `OnceExit`, after every plugin's visitors, so a plugin that
  resolves custom media in the same PostCSS run (`postcss-custom-media`,
  `postcss-preset-env`) may be listed before or after `uxdsl/postcss`. With
  `uxdsl/postcss` alone each file is compiled on its own: a custom media
  defined in another file is unknown there. The function form's message is
  unchanged.
- **`UXD_DIRECTIVE_CONTEXT`'s message, meaning and fix.** The message said
  directives "are not responsive"; it now names the directive, says it must
  be a direct child of the rule it styles, and shows the form that applies
  a role from a breakpoint up on both paths,
  `@media (--md) { .card { @ds-surface(…); } }` (in a `.uxdsl` file compiled
  by `compile()` the block may also be nested in the rule), next to a
  responsive value for one property. The code and when it is raised are
  unchanged.
- **A project `@custom-media` named like a breakpoint is applied, with a
  warning.** One that passed through as written (and that no browser
  applies) now replaces the theme's breakpoint for `(--<bp>)` in that
  stylesheet, with `UXD_BREAKPOINT_SHADOWED`. In a PostCSS chain with
  `postcss-custom-media` or `postcss-preset-env`, list `uxdsl/postcss` before
  them for that: in the other order they remove the definition first and
  `(--<bp>)` gets the theme's query with no warning (pinned by a test).

#### Visual changes

- None in the package. Every stylesheet whose `@media` preludes hold no
  `--` compiles to the same bytes, and so do the Bootstrap corpus and
  the theme CSS. In the playground, SideNav's `@media (min-width: 1024px)`
  became `@media (--lg)` and compiles to the same query; `/docs/breakpoints`
  gains a live block-form demo.

### CI on Windows (MIG-B9-28)

#### Changed

- **The package's own suites run on Windows.** CI has a third job, `npm test
  (uxdsl, Windows)`, on `windows-latest`, beside the unchanged `npm test` and
  `verify:1.0` jobs. It checks the tree out with LF line endings (a step
  prints `files checked out with CRLF: <n>` and fails when `n` is not 0),
  runs npm 11 with bash as npm's script shell, runs the package's six groups
  inside `scripts/tmpdir-guard.js`, so a run that leaves anything in its
  temporary directory fails, and then runs each test file alone in a fresh
  temporary directory, failing on a file that exits non-zero or leaves an
  entry. One file is a named exclusion from that job's pass/fail:
  `test/cli/watch-mode.test.js` runs in both places, with its whole output,
  the line `excluded from the Windows gate: …`, its exit and what it leaves
  printed, because on Windows one save can reach `build --watch` as two
  change events, and so two builds, which its tests count; MIG-B9-06 is to
  build once for one save and return the file to the gate. The tests start
  npm, compare paths and read the CLI's output the same way on every
  platform; nothing under `src` or `bin` changed.
- **What Windows shows, recorded.** On Windows the Sass stage keeps a path
  component written as an 8.3 short name (`C:\Users\RUNNER~1`) as written in
  `loadedFiles` and `compile()`'s `dependencies`, and keeps a junction's own
  name. A file Dart Sass loads itself through `pkg:` is named as Dart Sass
  names it there, in lower case, in the stage's source map, `loadedFiles`
  and `dependencies`, where macOS names it in its on-disk case; MIG-B9-102
  is to spell it in its on-disk case. Windows reads a load path's `..`
  without the directory before it, so a `../x` is found through a load path
  that does not exist, and `missing/../real` is `real`, for Dart Sass and
  the stage alike. A name in a directory whose ACL denies listing is not
  observed on the hosted runner, whose administrator lists the directory
  through the deny: the README's statement for that case (the name keeps
  the spelling it is written in) stands as written, unobserved on Windows.
  In `build --watch`, a rename onto an output file another process is
  reading at that moment is refused with `EPERM` on Windows: that build
  fails as `build failed: EPERM: operation not permitted, rename …`, the
  previous output stays whole and the next change builds again; MIG-B9-103
  is to retry such a rename.

#### Visual changes

- None. No product file changed.

### The plugin's fixed per-build costs (MIG-B9-24)

#### Changed

- **A compilation runs the theme's engines once.** `uxdsl/postcss` (and so
  `compile()`, the CLI and the adapters) validated the effective theme with
  `validateTheme`, which runs every engine, and then ran the six engines of
  Surfaces, Buttons, Inputs, Shadows, Borders/Radii and Densities again to
  render the theme it emits at `@uxdsl theme;` or checks references against.
  It now serializes the theme stylesheet from the outputs of the validator's
  own run: the same bytes `renderThemeCss` and `generateThemeCss` return, and
  the same errors and warnings, in the same order. `compile()`'s second
  plugin run, which names a near-miss Sass left in an unincluded mixin, runs
  each engine once more, as it runs the plugin once more.
- **The reference pass inspects nothing when it can report nothing.** With
  no declaration to check (none generated by the theme or a directive, none
  of the author's using a token function), no `references.css` entry and no
  `references.externalTokens` entry, no declaration is inspected. The
  rendered theme is still parsed, before `references.externalTokens` is read,
  so a theme value PostCSS cannot parse fails as before; an unparsable `references.css` entry, an invalid external token
  and `references: { mode: 'off' }` behave as before.
- **The responsive pass does not parse a value with no `(`.** Such a value
  holds no token, breakpoint group or near-miss, and is kept as written,
  comments and spacing included, as before; it was parsed four times.
- On a one-rule module, `compile()` takes about 9 ms less (21 → 12 ms); on
  the Bootstrap corpus, the PostCSS pass takes about 24 ms less (69 → 45 ms)
  and `compile()` about 20 ms less (455 → 436 ms). These are medians on a
  machine that was never quiet, recorded and not asserted; MIG-B9-24 §14 has
  the runs. `validateTheme`'s, `generateThemeCss`'s,
  `renderThemeCss`'s and `applyTheme`'s own results are unchanged, and so is
  the order in which `renderThemeCss` runs its engines.

#### Visual changes

- None. Every output, warning and error of the plugin alone and of
  `compile()`, the Bootstrap corpus and the theme CSS are byte-identical.

### uxdsl/postcss in a PostCSS chain (MIG-B9-27)

#### Changed

- **Sass another plugin resolves compiles in one PostCSS run, in either
  plugin order.** `uxdsl/postcss` still checks the stylesheet for Sass in its
  `Once` listener, before its own steps, but a construct none of those steps
  reads or changes is now held until the plugin's `OnceExit`, which PostCSS
  runs after every plugin's `Once` and visitors, and fails only if it is
  still there. postcss-nested 7.0.2's `&_title`, postcss-simple-vars 7.0.1's
  `$gap` and `tailwindcss/nesting` (tailwindcss 3.4.19) therefore compile in
  one run, listed before or after `uxdsl/postcss`, to what the two passes
  (that plugin in a PostCSS pass of its own, then `uxdsl/postcss`) give,
  where they failed as `UXD_SASS_CONTEXT`; `tailwindcss/nesting` listed
  first, which flattens the stylesheet in its own `Once`, already compiled.
  `fixtures/mig-b9-27-postcss-chain` runs the real plugins.
- **What still fails.** A construct the steps read — a token's `$variable`
  argument (`space($n)`), a `$variable` holding a token or a responsive value
  (`$pad: space(2)`, `$pad: xs(1rem) md(2rem)`) — fails as
  `UXD_SASS_CONTEXT` in a chain, in either order, as before. In a root of a
  PostCSS Document (postcss-html and similar syntaxes), a construct still
  there when `uxdsl/postcss`'s `Once` runs fails as `UXD_SASS_CONTEXT`, as
  before: those roots are checked there, before any plugin's visitors, so
  only a plugin listed first that resolves it in its own `Once`
  (`tailwindcss/nesting`) chains with it. A construct the other plugin leaves
  fails as `UXD_SASS_CONTEXT` when the run ends; an error that plugin gives
  itself (postcss-simple-vars' undefined variable) is reported as it gives
  it. A stylesheet the two passes would fail on another UXDSL mistake (an
  unknown token, a second `@ds-button` in a rule) reports the first Sass
  construct in one run, as the plugin alone does; the two passes show that
  mistake.
- **The plugin alone and `compile()` are unchanged.** For a stylesheet
  holding Sass, the plugin alone reports the same first construct, at the same
  position, even when the stylesheet holds another mistake, and none of the
  warnings, `references.onWarning` calls or `uxdsl-theme` message of its later
  steps; `compile()`, the CLI and the adapters return what they returned.
  Every PostCSS run that includes the plugin walks the stylesheet once more
  for the `OnceExit` listener (about 5 ms on a 332 KB stylesheet).
- MIG-B9-13's PostCSS-chain item under "Breaking", below, now names only what
  still fails.

#### Visual changes

- None. Every output of the plugin alone and of `compile()`, the Bootstrap
  corpus and the theme CSS are byte-identical; a PostCSS chain that failed
  now compiles.

### The silent cases of `@use`'s module isolation warn `UXD_MODULE_ISOLATION` (MIG-B9-17)

#### Changed

- **A call of another file's `@function` that Dart Sass leaves as written
  warns.** Under a `@use` entry (the one `generate-entry` writes) each file
  is its own Sass module, so `width: double(4px)` in a file that does not
  `@use` the file defining `@function double` stayed `double(4px)` in the
  CSS without a word. `compile()` now returns one `UXD_MODULE_ISOLATION`
  warning per author position and name, where it locates any other
  diagnostic of that declaration (`src/widget.uxdsl:1:6`), naming the
  function, the file that defines it and the fix: `@use that file as * here,
  or call it through its namespace (helpers.double())`, or, when the call's
  own file defines the function after it, `define it at the top level of its
  file, before this call`. `uxdsl build` prints it and exits 0. A CSS
  function the compiler knows, a UXDSL function or breakpoint, a function no
  loaded file defines (`foo(1px)`), and a call in a custom property, an
  at-rule's prelude, a `progid:` value, a CSS `@function` body or the
  arguments of `expression()` or a vendor-prefixed `calc()` (where Dart Sass
  leaves even a visible function as written) warn nothing. An unquoted
  `url()` whose argument holds a call is one Dart Sass evaluates (it prints
  `url(8px)` for a visible `double(4px)`), so a call left as written there
  warns. For a private function (a name that starts with `-` or `_`, which no
  other module sees, through `as *` or a namespace alike) the fix starts with
  renaming it without that character. The CSS is unchanged.
- **A project `@function` named like a UXDSL function that no call reaches
  warns.** Where a file does not see such a function (`@function space` in
  `_shadow.uxdsl`, a bare `space(2)` in `pad.uxdsl` under a `@use` entry, or
  under `pad.uxdsl`'s own namespaced `@use`), the bare call stays UXDSL's
  token, by DEC-17, and nothing said so. When no call of the build reaches
  the definition (neither a bare call, which `UXD_FUNCTION_SHADOWED` reports,
  nor a call through a namespace, from another function or through
  `meta.call()`), `compile()` now returns one `UXD_MODULE_ISOLATION` warning
  at the definition (`src/_shadow.uxdsl:1:11`), naming a file where the bare
  call keeps the token and the fix: `@use that file as * there or call it
  through its namespace (shadow.space()) to use it, or remove or rename it to
  keep the token`. DEC-17's pattern, `helpers.space(2)` in one file and a
  bare `space(2)` meant as the token, warns nothing. Nor does a definition in
  an indented `.sass` file or a `pkg:` package, or a build in which a loaded
  file defines `function-exists` or `get-function`. The CSS is unchanged.
- **A `!default` an earlier file sets warns.** Under a `@use` entry,
  `$tone: red;` in a settings file `_a-config.uxdsl` does not reach
  `$tone: blue !default;` in `b-button.uxdsl`, which applies its default.
  When a `.uxdsl` file loaded as a module applies a top-level `!default`
  after a file evaluated earlier, one that emits no CSS of its own, assigned
  the variable at its top level, `compile()` now returns one
  `UXD_MODULE_ISOLATION` warning at the declaration
  (`src/b-button.uxdsl:1:1`), naming the variable, the last such file and the
  fix: `@use that file as * here, or configure this module with @use … with
  ($tone: …)`, or, for a private variable (`$_tone`), first renaming it. A
  module configured with `@use … with (…)` or `@forward … with (…)` never
  warns, unless the value it is given is `null`, which Sass treats as no
  configuration, so the default applies; nor does a module whose earlier
  file emits CSS (a loud comment counts) or sets the variable after the
  module's default applied. The CSS is unchanged.
- **The new code** is in `DIAGNOSTIC_CATALOG`, owner `core`, after
  `UXD_FUNCTION_SHADOWED`; `compile()`'s warnings are Dart Sass's, then
  `UXD_FUNCTION_SHADOWED`, then `UXD_MODULE_ISOLATION` (by load order, line
  and column), then the plugin's. An `@import` entry, or the reading file's
  own `@use … as *`, shares the members and warns nothing new;
  `uxdsl/postcss` alone is unchanged. The first warning reads Dart Sass's
  output, and the second rides on the compile the stage already runs for a
  function named like a UXDSL function: neither costs a compile. A build with
  a `!default` candidate (a module's `!default` and an earlier file of
  settings that assigns the same name) compiles once more; every other build
  as often as before.
- **On a later error.** When the plugin, or the dotted near-miss check that
  follows it, rejects a compile whose Sass stage succeeded, the error's
  `warnings` carries the `UXD_MODULE_ISOLATION` warnings in the same place
  as a result lists them, so the CLI, `uxdsl/vite` and `uxdsl/webpack` print
  them before the error. A Sass failure (`UXD_SASS`) carries none of them.

#### Visual changes

- None. Every compiled output, the Bootstrap corpus and the theme CSS are
  byte-identical; only `compile()`'s warnings gain the new code.

### Dotted near-misses keep their suggestion through `compile()`, `@debug` is a warning, and no project name changes the Sass stage (MIG-B9-26)

#### Changed

- **A dotted near-miss names the function meant.** Through `compile()`, a
  call in a declaration's value whose name the plugin reports as a near-miss
  of a UXDSL name and whose first argument is a key with a dot followed by an
  identifier (`palete(primary.main)`, `PALETE(primary.main, 0.5)`,
  `xs(palete(primary.main)) md(red)`, `calc(palete(primary.main) + 1px)`)
  failed in Dart Sass as `UXD_SASS: expected "(".`, located inside the call.
  It now fails as through `uxdsl/postcss`, at the declaration's start:
  `UXD_FUNCTION_UNKNOWN: palete() is not a function CSS or UXDSL knows; did
  you mean palette()?`, and `xd(primary.main)` as `UXD_BREAKPOINT_UNKNOWN`.
  `uxdsl build` prints `[uxdsl] Error: uxdsl: src/main.uxdsl:2:3:
  UXD_FUNCTION_UNKNOWN: …` and exits 1. A declaration Sass never evaluates (a
  mixin nothing includes, an `@if false` branch, a placeholder nothing
  extends), where Dart Sass failed the same way, fails with that error too,
  once the rest of the build has compiled with no error. Inside a Sass
  function that evaluates its argument (`rgb()`, `darken()`) it fails as that
  function's `UXD_SASS`, as the canonical token does. The same call in a selector, an
  at-rule's prelude, a variable, a mixin's argument or a `@return`, after a
  same-file `@function` of that name, or in a `.scss`, `.sass` or `.css` file
  keeps Dart Sass's error.
- **`@debug` is a warning.** Each evaluation of an `@debug` in any file the
  build loads (`.uxdsl`, `.scss`, `.sass`, a load-path or `pkg:` dependency,
  with `sass.quietDeps` or without) is a `compile()` warning,
  `{ text: 'UXD_SASS_WARNING: DEBUG: <first line>', file, line, column }`, at
  the `@debug` rule, in Sass's order among Sass's warnings; one evaluated
  before a failure is on the error's `warnings`. `uxdsl build` prints it as
  it prints every warning (`[uxdsl] Warning: src/main.uxdsl:3:1:
  UXD_SASS_WARNING: DEBUG: gap is 4px`; the CLI prints an identical located
  line once per build). It was dropped. `DIAGNOSTIC_CATALOG`'s meaning of
  `UXD_SASS_WARNING` names it. Through `uxdsl/postcss` alone, `@debug` stays
  `UXD_SASS_CONTEXT`.
- **No project name changes what the Sass stage decides.** The names the
  stage's probe writes into what Sass compiles (its functions, and the
  namespace under which it reaches `sass:meta`) are made from a random tag
  for each `compile()` call and reach no result. A project name with the
  former fixed prefix `uxdsl-probe-` changed the output of a build that
  defines a function named like UXDSL's, or failed with an internal error;
  it now compiles as under any other name. `compile.md`'s third recorded
  difference and the README's third exception are gone.

#### Fixed

- **`compile()` runs from a script Node reads on standard input** (`node -`).
  It rejected with `ERR_INVALID_ARG_VALUE` ("The argument 'filename' must be
  a file URL object, file URL string, or absolute path string. Received
  '-'"), because Dart Sass's `NodePackageImporter` constructor reads
  `process.argv[1]` even when given a directory. There the Sass stage now
  gives the importer the working directory and constructs it with
  `process.argv[1]` hidden, restored at once; every other caller is
  unchanged.

#### Visual changes

- None, except for a project that names a function, mixin, variable or
  `@use … as` namespace with the prefix `uxdsl-probe-` in a build that also
  defines a function named like a UXDSL function: it now gets Dart Sass's
  CSS (for example `.a { v: var(--uxdsl__space__2); } .b { v: 6px; }` where
  it got `.a { v: 1; } .b { v: 1; }`). Every other compiled output, the
  Bootstrap corpus and the theme CSS are byte-identical.

### A theme file created while a watch runs is loaded, `init` detects Next.js and Vite by their package, and its next steps fit a terminal

Found by following the quick start as written, which starts the watch first
and adds `uxdsl.theme.json` afterwards.

- **A theme file created during a session is loaded, on every host.** Each
  host registered only the theme file that existed when it started, so one
  created afterwards changed nothing until a restart. With discovery on (no
  `theme` option, `discoverTheme` not `false`), every name the file can have
  and no file has yet (`uxdsl.theme.cjs`, `uxdsl.theme.js`,
  `uxdsl.theme.json`) is now registered:
  - `uxdsl build --watch` follows them next to the config, and rebuilds every
    entry when one is created, edited or deleted. The theme file is followed
    through its directory only, not also as a watch target: as a target, its
    appearing or disappearing recreated the watcher, and a theme file
    created while the new one armed its directories was missed;
  - `uxdsl/webpack` registers them with `this.addMissingDependency()`, on a
    compile that succeeds and on one that fails;
  - `uxdsl/vite` adds them with `addWatchFile` from a new `transform` hook
    (dev server and `vite build --watch`), and from a load that fails;
  - `uxdsl/postcss` reports each as a `missing-dependency` message, which
    postcss-loader (Next.js's included) hands to webpack.
  An explicit `theme` or `discoverTheme: false` registers none.
- **`uxdsl init` detects a framework by its package too.** Next.js is
  detected by `next` in the project's `dependencies` or `devDependencies`, or
  by `next.config.{js,mjs,ts,mts}`; Vite by `vite` there, or by
  `vite.config.{js,mjs,cjs,ts,mts,cts}`. It used to look only for
  `next.config.{js,mjs,ts}` and `vite.config.{js,ts}`, so a Next.js project
  with no config file got no `postcss.config.js` and no notice. A package
  whose name merely starts the same (`next-themes`, `vitest`) detects nothing.
- **`init`'s next steps are wrapped.** Steps 1 and 3 were single lines of 186
  and 98 columns; no line it prints is now wider than 100.

Known limits: after a build that failed under `vite build --watch`, a theme
file created under polling, on Linux or on Windows is seen only under the
first of its names (`uxdsl.theme.cjs`); `vite build --watch` on Vite 8 was not
tried; and the `missing-dependency` message was verified as a message, not in
a running `next dev`.

#### Visual changes

None: compiled output and the theme CSS are byte-identical.

### Every host's watch recovers after a failed compile, and the adapters' errors are located (MIG-B9-39)

A compile that fails, and is then fixed, rebuilds on the save that fixes it,
a first build that failed included. Meanwhile mini-css-extract-plugin's
extracted CSS and `vite build --watch`'s output stay the last good ones,
while a style-loader bundle carries the error until the fix:

- **`uxdsl/webpack` under `webpack --watch`**, with mini-css-extract-plugin
  and with style-loader. A failed compile still registers, before it reports
  the error, every file the module's last successful compile in the same
  compiler registered, the file the error names, and the discovered theme
  file's `require()` tree. It used to register only the module's own file,
  so fixing a broken partial, re-creating a deleted one or fixing the theme
  file rebuilt nothing until the module was saved. The record is kept per
  compiler and per module.
- **`uxdsl/vite` under `vite build --watch`.** A failed load adds the
  module's own file, the files of its last successful load, the file the
  error names and the theme file's tree with `addWatchFile` before it
  rethrows, so an edit to any of them starts a rebuild. It used to add none,
  and after a first build that failed not even saving the module rebuilt.
- **`uxdsl/vite` in the dev server.** New `hotUpdate` (Vite 6 and later)
  and `handleHotUpdate` (Vite 4 and 5) hooks add the failed module to the
  update for an edit to one of those files. Fixing the partial a failing load
  was the first to load used to send nothing; it now sends the module's
  `update`. A module whose first load failed, which Vite never sends an
  update for, now reloads the page.

A partial that never existed and is created later is still noticed when the
module is saved.

The errors are located. The error `uxdsl/vite`'s load throws keeps its
message and now carries `loc` (`{ file, line, column }`) and `frame`
(Dart Sass's for `UXD_SASS`, PostCSS's without color for a UXDSL error), in
the dev server's error payload and in `vite build --watch`'s `ERROR` event;
a theme error, which names no file, has neither. webpack now prints
`compile()`'s message with the paths under `rootContext` made relative,
then that frame, each line indented two spaces, where it printed the absolute
path and the loader's stack. No new `UXD_*` code; `compile()` and the error
it throws are unchanged.

#### Visual changes

None: compiled output and the theme CSS are byte-identical on every host.

### One theme resolution per compilation, a failed compile keeps its warnings, and what repeated is deleted (MIG-B9-21)

#### Removed

- **`uxdsl/engine` exports nothing used.** `uxdsl/engine` is exempt from
  semver. `scripts/measure-exports.js` (in the repository) lists every
  entry's exports with the files that consume them, outside the package and
  inside it; the engine exports it found no consumer for are no longer
  exported: the function `serializeBlock` (still used inside `css-blocks.ts`
  by `serializeBlocks`, which stays exported) and the types `ResponsiveRule`,
  `UnknownFunctionOptions`, `ResponsiveAnalysis`, `DensityRule`,
  `TypographyStyle`, `TypographyDetails`, `SurfaceStyle`, `ButtonRole`,
  `ButtonTheme`, `InputRole`, `InputTheme`, `RGBA`, `ResolvedColor`,
  `ContrastMode`, `ContrastPairKind`, `ContrastFamily` and `ContrastAgainst`
  (still declared, and named in the `.d.ts` files of the declarations that
  use them). `uxdsl/engine` goes from 111 values to 110. No semver-bound
  entry loses an export.
- **`dist/ds-runtime/breakpoints.js`**, a one-line re-export of
  `DEFAULT_BREAKPOINTS` that the package's `exports` map never reached.
  `DEFAULT_BREAKPOINTS` is exported by `uxdsl/theme` and `uxdsl/engine`, as
  before.
- **A term of the reference checker's ordering that never decided one.** The
  definition of a custom property the checker reads is the one on the
  consumer's own selector over one on `:root`, and among those the last in
  document order; `!important` takes no part, as before.

#### Changed

- **One theme resolution per compilation, in `compile()`.** `compile()` takes
  two new options, `discoverTheme` (default `true`) and `configRoot` (default
  the working directory), both ignored when `theme` is given. Without
  `theme`, it discovers the theme file once, asynchronously, in `configRoot`,
  and hands that one theme to the reserved-name check and to the plugin,
  where it used to read the working directory twice, synchronously. The
  discovered theme file and the local modules it requires are listed in
  `dependencies`, after the files Dart Sass loaded, as before.
- **`compile()` accepts a theme file that exports an async function.** It
  used to throw `… exports an async function` when it discovered one itself;
  the PostCSS plugin used alone still does, since it discovers synchronously.
- **`uxdsl/vite` and `uxdsl/webpack` discover through `compile()`.** They pass
  their root (`configRoot`, or Vite's `root` and webpack's `rootContext`),
  `discoverTheme` and `theme` to `compile()` and register its
  `dependencies`, which now carry the theme file, instead of discovering the
  theme themselves. What they compile and watch is unchanged.
- **The CLI's "no entry" hint names a remedy that works for every generated
  entry.** The `UXD_THEME_MARKER` "no entry" warning of `uxdsl build` ended
  with `For an entry generate-entry wrote, run uxdsl generate-entry again.`;
  it now ends with
  `For an entry generate-entry wrote, run uxdsl generate-entry with that entry's options, --out included, but not --no-theme: the entry then loads `@uxdsl theme;` from uxdsl-theme.uxdsl.`
  A bare `uxdsl generate-entry` replays the `--no-theme` an entry records,
  and for an entry an earlier release wrote at another path it writes a new
  entry at the default one, so the old hint left the warning in place in
  both cases. The warning's coded text, shared with Vite and webpack, and the
  "more than one" hint are unchanged. The CLI, Vite and webpack pages now say
  that a theme delivered another way (`generateThemeCss` on the server,
  `applyTheme`, another build) still gets the "no entry"/"no module" warning.
- **Source comments state behavior.** The comments in `src/` and
  `bin/uxdsl.js` say what the code does and why, without naming the story,
  phase, date or release that introduced it; a repository test now fails on
  one that does. No code changed with them: compiled output is
  byte-identical.

#### Added

- **`compile()`'s error carries the warnings produced before it.** Every
  error `compile()` rejects with has a `warnings` array (`[]` when nothing came
  first), in the order and at the positions `CompileResult.warnings` would
  have given: Dart Sass's, then `UXD_FUNCTION_SHADOWED`, then the plugin's. A
  file whose line 3 calls `map-get()` and whose line 4 is
  `padding: space(999);` rejects with the `UXD_SPACE_REFERENCE` error, and its
  `warnings` holds
  `UXD_SASS_WARNING: [global-builtin] Global built-in functions are deprecated and will be removed in Dart Sass 3.0.0.`
  at line 3, column 11. Nothing else on the error changes.
- **The CLI, the Vite plugin and the webpack loader show a failed compile's
  warnings before its error.** `uxdsl build` prints them as
  `[uxdsl] Warning: …` lines above `[uxdsl] Error: …` (once each), the Vite
  plugin calls `this.warn` and the webpack loader
  `this.emitWarning` for each before failing the module. They used to be
  lost. The PostCSS plugin used alone is unchanged: the host's PostCSS runner
  owns its result.

#### Fixed

- **`uxdsl build` no longer uses a theme file from the working directory.**
  When the build config's directory had no theme file, `compile()` searched
  the working directory and used a `uxdsl.theme.*` it found there, silently
  (no `Theme config detected`). The CLI now passes `discoverTheme: false`: the
  theme is the file next to the build config, or the base theme.

#### Visual changes

- None, except the CLI case under Fixed: compiled output and the theme CSS
  are otherwise byte-identical.

### The canonical-grammar codemod rewrites a directive's arguments in one run (MIG-B9-18)

`scripts/codemod-canonical-grammar.js` reads a directive's arguments to the
matching parenthesis and removes their quotes before its other rewrites, so a
directive reaches its canonical spelling in the first run. Before:

- `@ds-surface(contained, radius(2), shadow(1))` was left half done, as
  `@ds-surface(contained radius(2), shadow(1))`, and
  `@ds-surface contained radius(2);` was not rewritten at all;
- `@ds-surface(palette("primary-main"))` and
  `@ds-surface(contained radius("full"))` took two runs, and an ambiguous
  quoted key was reported only from the second run;
- a JSON string holding `@ds-button(\"outlined\", primary)` became
  `@ds-button(\outlined\ primary)`, which `JSON.parse` rejects.

Each is now complete after one run: `@ds-surface(contained radius(2) shadow(1))`,
`@ds-surface(contained radius(2))`, `@ds-surface(palette(primary.main))`,
`@ds-surface(contained radius(pill))` and `@ds-button(outlined primary)`, an
escaped quote removed with its backslash. A second run changes nothing for
them too, and prints the first run's `unresolved:` lines, an ambiguous key
with an alpha inside a directive included (reported as it is written after the
first run, `palette(brand-blue-main 0.5)`). A directive whose arguments hold no
quote and no function call is rewritten as before.

### Visual changes

None: the codemod is a script, and compiled output is byte-identical.

### The theme is emitted only at `@uxdsl theme;`; `includeTheme` is removed (MIG-B9-20)

### Added

- **`compile()` reports whether it emitted the theme.** Its result has a
  `themeEmitted` field next to `css`, `map`, `dependencies` and `warnings`:
  `true` when the compilation emitted the theme — at `@uxdsl theme;`, in the
  stylesheet or in a file it loads — and `false` otherwise. A marker in a partial that two modules of one compilation load
  with `@use` is emitted once (Dart Sass loads a module once), and the result
  says `true`; two `@import`s of it remain `UXD_THEME_MARKER` ("appears
  twice"). The playground's paradigm frame and runtime sandbox, which now
  write `@uxdsl theme;`, fail their build when it is `false`.
- **`generate-entry` writes the theme file its entry loads first.** Next to
  the entry it writes `uxdsl-theme.uxdsl`, whose one statement is
  `@uxdsl theme;` (its `//` comments are Sass's silent ones and never reach
  the CSS), and the entry's first `@use` loads it —
  `@use './uxdsl-theme.uxdsl' as uxdsl-theme;`, before every `--first` file —
  so the theme is emitted there, before every listed file. The scan never
  lists that path; a file there that `generate-entry` did not write is
  refused ("Rename that file"), as is a `--first` item naming it; a file
  whose namespace would be `uxdsl-theme` takes `uxdsl-theme-2`. The entry
  line counts the theme file's `@use` (`with 3 @use rules` for two files).
  `--no-theme` writes neither the file nor the line, is recorded last in the
  entry's header so that `generate-entry` with no arguments and
  `build --watch` reproduce it, and leaves a generated theme file already
  there as it is; a value is refused in either spelling (`--no-theme=<value>`,
  `--theme=<value>`). An entry recorded before
  this (no `--no-theme` on its line) gains the theme file on its next
  regeneration. `build --watch` writes the theme file again, before the
  build, when it is deleted — also when it lies outside `--src` — and builds
  once; a change to it is built as written and regenerates nothing. `init`
  writes the pair through `generate-entry` (plain, Vite and Next.js), and
  refuses a `src/uxdsl-theme.uxdsl` it did not write before it writes
  anything, so the refusal never leaves half a scaffold; and
  `init --multi` ends `src/theme.uxdsl` with `@uxdsl theme;`. The
  playground's generated entry loads `src/app/uxdsl-theme.uxdsl` first.
- **A CLI build warns `UXD_THEME_MARKER` once when the theme is defined
  nowhere, or more than once.** Counted from each entry's `themeEmitted`: no
  entry reaching `@uxdsl theme;` while the CSS references a `--uxdsl__` token
  (and some entry's output is not a `*.module.css`, which cannot carry the
  theme) prints ``[uxdsl] Warning: UXD_THEME_MARKER: no entry reaches
  `@uxdsl theme;`, so nothing this build writes defines the --uxdsl__ tokens
  its CSS references. …``; more than one entry emitting it — a marker in a
  partial several entries load — prints ``… <n> entries emit the theme
  (builds[0], builds[1]): each reaches `@uxdsl theme;`, itself or through a
  file it loads. …``, which replaces the former, uncoded `<n> entries emit the
  theme (…); usually only one theme entry should.` A single-entry build and a
  `builds` project are counted alike. `build --watch` counts over the last
  result of every entry (a selective rebuild reads the others from the
  session) and prints the warning when that state changes, not on every
  rebuild. A build that references no token, or whose every output is a CSS
  Module, prints nothing. The text comes from one helper, shared with the
  bundler adapters; the catalog's `UXD_THEME_MARKER` names both warnings.
- **Vite and webpack warn `UXD_THEME_MARKER` once at the end of a build.**
  The same two warnings, from the same helper, over every `.uxdsl` module of
  a build (``… no module reaches `@uxdsl theme;` …``, `… 2 modules emit the
  theme (b.uxdsl, global.uxdsl) …`, modules named by path from the project,
  sorted). Vite: `load()` returns each module's `themeEmitted` and whether its
  CSS references a token as module meta, and `buildEnd` counts them once per
  `vite build` and per rebuild of `vite build --watch` (an SSR build too; a
  failed build says nothing); a plain and an `?inline` import of one file are
  two modules. The dev server has no end of build: it warns only "more than
  one", when the set of emitting modules changes. webpack: the loader records
  the flags on the module's `buildInfo` and on the outer module of the same
  resource that mini-css-extract-plugin and style-loader build, and counts
  every module in its chain at the compilation's `finishModules`, rebuilt or
  kept by watch mode or the persistent cache; a `*.module.uxdsl` cannot carry
  the theme. A child compilation (`experimentalUseImportModule: false`),
  `thread-loader` and a new process whose persistent cache restores every
  `.uxdsl` module (the loader never runs there) print nothing rather than a
  guess.
- **`[uxdsl] Theme config detected` follows the compilation.** It is printed
  for an entry that emitted the theme, after compiling it, and no longer for
  an entry that only resolves its references against the theme file.

### Removed

- **`includeTheme` is removed; the theme is emitted only where
  `@uxdsl theme;` is written** (DEC-06). A stylesheet without the marker
  emits no theme: no `:root` blocks and no Google Fonts `@import` — the output
  `includeTheme: false` gave, byte for byte (`.card{padding:density(4)}` is
  46 characters, `themeEmitted: false`). The option is gone from
  `UxdslOptions`, `CompileConfig`, `UxdslConfig` (both branches),
  `UxdslBuild` and the Vite plugin's and webpack loader's options; passed
  anyway, to the PostCSS plugin, `compile()`, the Vite plugin or the webpack
  loader, it prints `UXD_OPTION_REMOVED: the "includeTheme" option was
  removed and is ignored; write @uxdsl theme; in the stylesheet that defines
  the tokens.` and changes nothing — once per compilation in the plugin, once
  per `compile()` call (after Dart Sass's warnings), once per build in Vite
  (at `buildStart`) and once per compilation in webpack. The adapters pass no
  theme switch to `compile()` any more. The four options removed in
  stability phase 1 now print the same template (`the "breakpoints" option
  was removed …`, no longer "plugin option") and are reported by
  `compile()`, Vite and webpack too, where they used to be ignored without a
  word. The table lives in one place, shared by the four hosts.
- **The CLI's `includeTheme` config key and `--include-theme` /
  `--no-include-theme` flags are removed.** The key, at the top level or in a
  `builds[]` entry, fails the build with ``"includeTheme" is not a
  build-config key any more — write `@uxdsl theme;` in the stylesheet that
  defines the tokens; an entry without it emits no theme.``; each form of the
  flag (`--include-theme`, `--no-include-theme`, `--include-theme=<value>`)
  fails `build` with ``<flag> was removed: the theme is emitted only where
  `@uxdsl theme;` is written. …`` and writes nothing. On another command the
  flag is an unknown option, as any other. The `resolveIncludeTheme` and
  `warnIfMultipleEntriesEmitTheme` exports of the CLI module are gone.

### Breaking

- **A stylesheet that relied on the default emission loses its theme until
  it writes `@uxdsl theme;`.** A single entry, a Vite or webpack global
  `.uxdsl`, or a PostCSS-only global stylesheet that never wrote the marker
  used to carry the theme by default; it now carries only its own rules.
  Write `@uxdsl theme;` once, at the top level of the global stylesheet. An
  entry written by `generate-entry` gets it from the theme file the next time
  `generate-entry` (or `build --watch`) regenerates it. The CLI warns
  `UXD_THEME_MARKER` when a build defines the tokens nowhere; the PostCSS
  plugin alone cannot tell, so it does not.
- **A config that still names `includeTheme`, or a script that passes
  `--include-theme`/`--no-include-theme`, fails.** A top-level
  `includeTheme` in a `builds` config, which the CLI used to ignore without a
  word although `UxdslConfig` documented it as applying to every entry, fails
  the same way.
- **`init --multi`'s config and Next.js `postcss.config.js` carry no theme
  switch.** `init --multi` writes its panel entry as
  `{ entry, outFile }`, and the Next.js scaffold writes
  `'uxdsl/postcss': {}`: the CLI-built global CSS carries the theme from its
  generated theme file, so a CSS Module gets none.
- **A `postcss.config.js` that passes `'uxdsl/postcss': { includeTheme: false }`
  keeps building, with one `UXD_OPTION_REMOVED` warning per file.** Write
  `'uxdsl/postcss': {}` and keep `@uxdsl theme;` in the global stylesheet; the
  plugin alone compiles one file at a time and does not warn when no file
  writes the marker. The migration guide's "beta.9 — the theme is emitted
  only at `@uxdsl theme;`" lists every step; the package README's "Where the
  theme goes: `@uxdsl theme;`", the CLI, `compile()`, Vite and webpack guides
  and the agent guide describe the marker as the only switch.
- **The CSS Module leak error names the marker.** An entry whose output is a
  `*.module.css` and would emit `:root` fails with ``… A CSS Module carries no
  theme: remove `@uxdsl theme;` (or the :root rule) from this entry and the
  files it loads, and write it in the global stylesheet.`` instead of `Set
  includeTheme: false for component entries.`

### Visual changes

- **A marker with nothing before it starts the theme on a line of its own.**
  When `@uxdsl theme;` is the first statement of a stylesheet, the theme's
  Google Fonts `@import` still leads the file, and the first `:root` block
  used to follow it on the same line (`…display=swap'); :root {`); it now
  follows on the next line, as it does without the marker, so a stylesheet
  that is only `@uxdsl theme;` compiles to exactly what `generateThemeCss`
  returns. The same holds for a marker written right after a rule on its
  line. Whitespace only: nothing renders differently, and a stylesheet
  without the marker is unchanged.
- **In a generated entry's CSS, the first listed file's leading comments now
  follow the theme.** The theme is emitted at the theme file's
  `@uxdsl theme;`, the entry's first `@use`, and Dart Sass writes the next
  module's comments after it. The theme block keeps its place — after
  `@charset` and the entry's header comments, before the first rule — and a
  `/* … */` comment that opens the first listed file moves from just before
  it to just after it. The playground's `uxdsl.css` stays 332,334 bytes with
  `/* Single opt-in gate for DS typography */` moved; an `init` project's
  `uxdsl.css` stays 48,138 bytes with `src/styles.uxdsl`'s two-line comment
  moved. Nothing renders differently.

### The canonical-grammar codemod leaves a canonical typography name as it is, so a second run changes nothing (MIG-B9-29)

`scripts/codemod-canonical-grammar.js` no longer renames a typography variable
that is already named after its CSS property: a name ending in
`-font-family`, `-font-size`, `-line-height`, `-font-weight`,
`-letter-spacing`, `-text-transform`, `-text-decoration`, `-font-style`,
`-margin-block-start` or `-margin-block-end` is left as it is. It used to
rename six of them, so `--uxdsl__typography__h1-font-size` became
`--uxdsl__typography__h1-font-font-size`, on a first run over sources that
already used the canonical names and again on every later run. Running the
codemod again now changes nothing.

A former name is renamed as before (`--uxdsl__typography__h1-size` →
`--uxdsl__typography__h1-font-size`), except a name that reads both ways:
role `body-text`'s former `--uxdsl__typography__body-text-transform` is also
role `body`'s canonical `text-transform`. Such a name is left as a canonical
one. When the effective theme (the packaged base merged with `--theme`)
defines the role its former reading names, the name is reported under its
file, once per occurrence, the way an ambiguous Palette split is:

```text
unresolved: --uxdsl__typography__body-text-transform (ambiguous: role body's text-transform, or role body-text's former -transform, now --uxdsl__typography__body-text-text-transform)
```

A name the run renames is checked in the form the run leaves it, so a second
run prints the same reports as the first. Neither the packaged base nor the
playground defines a role ending in `-font`, `-letter` or `-text`, so without
`--theme` nothing is reported.

Without `--theme`, the first path given is now read. It used to be skipped:
`codemod-canonical-grammar.js a b` read only `b`, and a single path, also
through `npm run codemod:canonical-grammar -- <path>`, printed the usage line
and exited 2. Flags and paths may come in any order.

### Visual changes

None: the codemod is a script, and compiled output is byte-identical.

### `build --watch` keeps a generated entry current; `generate-entry` records its invocation, writes `.uxdsl` paths and namespaces from `--src`, in path order (MIG-B9-22)

`generate-entry` records its invocation in the entry's header and, with no
arguments, runs again what each entry of the build config records;
`build --watch` runs it again when a `.uxdsl` file is added or removed under
its `--src`, so a new component needs no command. It names
each file by its path with `.uxdsl` and takes its namespace from its path
relative to `--src`; it lists the files by path unless `--first` names files
to load first, and leaves out only its own output file. This replaces four
statements of MIG-B9-14's subsection below: the path written without `.uxdsl`,
the namespace made from the path relative to the entry, the order without
`--first` ("unchanged"), and the exclusion of every file with the entry's file
name, in any directory.

#### CLI

- **The entry records its invocation.** The header's third line is the run's
  command, `/* uxdsl generate-entry --src ./src --out ./src/uxdsl-entry.uxdsl */`:
  `--src` and `--out` always, relative to the working directory, then
  `--first` (each item relative to `--src`, with `.uxdsl`) and `--exclude`
  when given; a value with whitespace, a `"`, a `\`, `*/` or `#{` is a JSON
  string, and one starting with `-` follows an `=`. The fourth line, which
  said to run `generate-entry` again with the same options, now says that
  `build --watch` and `generate-entry` with no arguments regenerate the entry
  from that line.
- **`generate-entry` with no arguments runs the recorded invocation again**
  for each entry of the build config whose header records one (each entry of
  `builds`, in order), its paths resolved against the config's directory, and
  prints `[uxdsl] <entry> records: <invocation>`. An entry that records none
  is left as it is. When no entry records one, the file the defaults write
  (`src/uxdsl-entry.uxdsl`) is written again from the invocation its own
  header records, so its options are kept, and the defaults apply, as before,
  when it records none. A recorded line that does not parse, that writes
  another file, or whose `--first` no longer matches exits 1, naming the
  entry, and writes nothing, whichever entry it is, before any entry is
  written.
- **`build --watch` regenerates a generated entry.** For each entry of the
  config whose header records its invocation, the session also watches every
  `.uxdsl` file under the recorded `--src`, and the `add` or `unlink` of one
  (a rename is both) runs the invocation again before the build:
  `[uxdsl] regenerated <entry> (<n> files)` when the content changed, then
  one build, since the entry's own write is not reported as a change. An
  entry that starts recording its invocation while the session runs has its
  `--src` watched from the build of that change. A `change` never
  regenerates, nor does an event on an entry; an entry that records no
  invocation is never written. A regeneration that cannot be done
  prints `[uxdsl] Error: regenerating <entry>: …`, writes nothing, and the
  session keeps watching. Before, an added file built the old entry, and a
  removed or renamed one failed the build with
  `UXD_SASS: Can't find stylesheet to import.`
- **The entry is written only when its content changes**, atomically, so a
  second identical run keeps its bytes and modification time and prints
  `[uxdsl] Entry file at <entry> is up to date with <n> @use rules (…)`.
- **Each `@use` names its file with `.uxdsl`**: `@use './card.uxdsl' as card;`,
  and `./variables.uxdsl` for `_variables.uxdsl`, which Dart Sass finds as the
  partial. A `.scss` or `.sass` file beside a `.uxdsl` file of the same name is
  never the file loaded, where the entry failed with
  `UXD_SASS: It's not clear which file to import`. A partial beside a file of
  the same name is still that error.
- **The namespace is the file's path relative to `--src`**: from an entry in
  `src/app/`, `src/components/card.uxdsl` is `components-card`, where it was
  `f----components-card`. No file reads the namespaces of an entry's `@use`s,
  so the CSS does not change.
- **Without `--first`, the files are listed by path.** The files whose name
  contained `theme-def`, `layout`, `app` or `variables` were listed first;
  `--first` is now the only way to list files first.
- **Only the output file is left out** (compared by its resolved path), with
  the `--exclude` names. A file with the entry's file name in another
  directory is listed, and `--first` can name it. A `--first` item that names
  the entry itself exits 1 and says it is the entry; one that names a file
  `--exclude` leaves out says that.

### Visual changes

- A regenerated entry's CSS starts with the header's new comment lines: the
  recorded invocation, then the reworded fourth line.
- In a regenerated entry's CSS, the rules of a file whose name contains
  `theme-def`, `layout`, `app` or `variables` move to that file's place in
  path order, unless `--first` names it.
- A file with the entry's file name in another directory is now listed, so
  its rules are in a regenerated entry's CSS.

### Breaking

- **Without `--first`, the order is the path order.** A project that relied on
  files named like `theme-def`, `layout`, `app` or `variables` being listed
  first names them with `--first`, in the order it needs
  (`--first theme-def,layout`).
- **Another file with the entry's file name is listed**: in another directory
  (another entry, for instance), it is no longer left out; `--exclude <name>`
  leaves out every file with that name, as before.
- **`generate-entry` with no arguments runs the build entry's recorded
  invocation** instead of the defaults, once the entry records one, and reads
  the build config to find it: a build config or theme file that fails to
  load fails the command.

### compile() on macOS and Windows no longer lists the directories above the project (MIG-B9-23)

Where the filesystem folds case (macOS, Windows), the Sass stage spells each
file it loads in its on-disk case. It now reads that case from the file's real
path (`fs.realpathSync.native`) and lists a directory only to spell a
symlink's own name. It used to list every directory above every loaded file,
in each call, so `compile()` slowed down with the number of entries in those
directories: on one machine, Bootstrap 5.3.8 renamed to `.uxdsl` took about
140 ms longer per `compile()` when the directory holding the project also held
129,944 empty entries. `fixtures/mig-b9-23-compile-budget` checks that the two
locations now differ by at most 15 ms.

Every spelling stays as it was, in `compile()`'s `dependencies` and in the
positions it reports:

- a symlink keeps its own name and is not resolved; written in another case,
  it is spelled as its directory lists it, where Dart Sass keeps the case
  written;
- a name stored in NFD and written in NFC keeps the written name, where Dart
  Sass gives the NFD name;
- a name in a directory that cannot be listed keeps the case it is written in,
  where Dart Sass gives the case on disk;
- nothing is kept from one call to the next, so a file renamed in case only is
  spelled as the disk now spells it.

`compile()`'s `css`, `map`, `dependencies` and warnings are unchanged.

`fixtures/sass-corpus/run.js` still asserts that `compile()`'s median time on
the corpus is at most 1.5 times plain Dart Sass's (P10), measured by the method
the owner's decision D8 of 2026-11-04 set, in place of three runs each:

- Dart Sass and `compile()` run alternately in one process, Dart Sass first,
  four times each, and each one's first, cold run is left out of its median.
- The corpus root is made in a fresh directory that holds nothing else, under
  the fixture's git-ignored `.work/`, outside the temporary directory.

### Visual changes

None: compiled output is byte-identical.

### The CLI, Vite and webpack on the Sass pipeline (MIG-B9-14)

`uxdsl build`, `uxdsl/vite` and `uxdsl/webpack` now expose what `compile()`
reports since MIG-B9-13: Dart Sass's errors with their frame, every warning
at its position, the `sass` option, and the files Dart Sass loaded.
`generate-entry` and `init` write `@use` entries.

#### CLI

- **A Sass error prints Dart Sass's frame.** A `UXD_SASS` error prints its
  head line, `[uxdsl] Error: <file>:<line>:<column>: UXD_SASS: <message>`,
  then Dart Sass's frame and stack of the author's source, every line
  indented by two spaces. The frame shows the author's text, never the
  protected `#{…}` text. A UXDSL error keeps PostCSS's frame of the author's
  line (`heavy.uxdsl:18:66`, `> 18 |`).
- **Watch mode prints the same frames.** Every failed build of a
  `build --watch` session prints `[uxdsl] build failed:` with the same head
  line and frame (watch mode printed no frame before), and that includes the
  session's first build, which printed `[uxdsl] Error:`. A config that fails
  to load keeps `[uxdsl] Error: … — watching for a fix...`.
- **Warnings are printed.** Every `compile()` warning (Dart Sass's
  deprecations and `@warn`, `UXD_FUNCTION_SHADOWED`, the plugin's) goes to
  stderr as `[uxdsl] Warning: <file>:<line>:<column>: <text>`, or
  `<file>: <text>`, or the text alone without a position; the CLI printed
  none. Each entry's warnings print as soon as it compiles, a line with a
  file is printed once per build (a partial two entries load), a line without
  a position once for each entry that reports it, and every build that
  recompiles an entry prints its warnings again. Dart Sass's cap (five per
  deprecation type, then its summary, which each entry prints for itself) is
  unchanged, and so is the exit status.
- **The `sass` config key**, `{ silenceDeprecations?: string[], quietDeps?: boolean }`,
  is passed to Dart Sass for every entry and typed in `UxdslConfig`. It is
  checked when the config loads, naming the file: a value that is not an
  object, another key (with a suggestion), a value of the wrong type,
  `builds[i].sass`, and a top-level `silenceDeprecations` or `quietDeps` are
  configuration errors, where the CLI used to accept and ignore all of them.
  `--entry`/`--out` reads no config, so no `sass` applies there. The config
  `init` writes ends with a commented `sass` line.
- **`build --watch` follows what Dart Sass loaded.** The session starts from
  the first build's dependency graph, so the first change rebuilds only the
  entries that load the changed file (it rebuilt every entry). Every entry and
  every file Dart Sass loaded is followed through its directory — a `.scss`
  partial, a file outside the entry's directory or in `node_modules`, an entry
  the `watch` patterns miss — so an edit to it rebuilds its entries, and
  deleting and re-creating it, or the directory it is in, is seen: a deleted
  directory is watched for again from the nearest directory above it that
  remains. A partial a build could not find is noticed when it appears only
  where a `watch` pattern matches it.
- **`generate-entry` writes `@use`.** Each listed file is loaded with
  `@use '<path>' as <namespace>;`: the path relative to the entry, without
  `.uxdsl` and without a partial's `_`, with `%`, `#`, `?`, `'` and `\`
  percent-encoded; the namespace is that path lowercased, with `-` for every
  other character and `f-` before a leading digit or `-`, made unique with
  `-2`, `-3` and so on. The order without `--first` is unchanged. The new
  `--first a,b` lists those files first, in that order, then the rest by path;
  an item that matches no file, names a file the entry leaves out (an
  `--exclude` name, or a file with the entry's file name, in any directory) or
  appears twice exits 1 and writes nothing, and so does a `--first` with no
  item. A third header line says how to regenerate the file,
  stdout counts `@use` rules, and replacing an entry that listed its files
  with `@import` prints one warning about module isolation (see Breaking).
- **`init`'s entry** is `@use './styles' as styles;`, and `src/styles.uxdsl`'s
  comment says the entry loads it with `@use`. The Next.js PostCSS setup is
  unchanged (`'uxdsl/postcss': { includeTheme: false }`, no `@uxdsl theme;`).
- **Next.js**: the CLI guide documents CSS Modules written in `.uxdsl`, built
  by `uxdsl build` into a `.module.css` file that Next.js imports;
  `fixtures/mig02-nextjs-cssmodules` builds one with the installed CLI and
  reads its computed styles in Chrome on the served page.

#### Adapters

- **`uxdsl/vite` and `uxdsl/webpack` take `sass`**, the same
  `{ silenceDeprecations?, quietDeps? }`, and pass it to `compile()`, which
  validates it: an unknown key or a value of the wrong type fails the load or
  the module with `compile()`'s message. Both ignored the option before.
- **Warnings carry their position.** `this.warn()` and `this.emitWarning()`
  receive `<file>:<line>:<column>: <text>`, the file relative to Vite's root
  or to webpack's `rootContext`, and the text alone for a warning with no
  position; they received the text only.
- **webpack's CSS map names each file at its path.** `uxdsl/webpack` hands
  css-loader its map with absolute paths as sources. css-loader resolved the
  relative ones it received against the working directory, not against the
  module, so where the `.uxdsl` files live in a subdirectory of the project
  the map webpack emitted named the module and every partial at the wrong
  path, listed the module twice, and, built from another directory, held
  that directory's absolute path. The map is now the same from any working
  directory, and a lookup in a partial lands in that partial.
- Unchanged, and now pinned by tests: every file Dart Sass loaded, `@use`d
  partials included, is a watch file or a dependency, and an edit to it
  recompiles; `load()`'s map names the partials. Two exceptions remain: a
  file under `node_modules`, which Vite's dev server does not watch and
  webpack's default `snapshot.managedPaths` treats as changed only with its
  package's version; and a compile that fails, after which webpack watches
  only the module's own file and Vite does not watch a partial that the
  failing load was the first to load, so fixing that partial recompiles once
  the module's file is saved. `?inline` is unchanged, covered by the existing
  `resolveId` test and `fixtures/vite-adapter`. Vite 5.4.21 and 7.3.7 still
  do not carry the `.uxdsl` source into the CSS map they emit
  (`fixtures/vite-adapter`), so source maps through Vite stay not advertised.

### Visual changes

- A regenerated entry's CSS gains the header's third comment line
  (`/* Run uxdsl generate-entry again, with the same options, after adding or removing a .uxdsl file. */`):
  the entry's comments are emitted at the top of the CSS.
- Under a regenerated entry, a listed file that another listed file `@use`s
  is emitted once, at its first load; the `@import` entry emitted it twice,
  at its own line and where the other file loaded it. The other rules are the
  same, in the same order.

### Breaking

- **A regenerated entry makes each file its own Sass module.** The `@import`
  entry gave every listed file one scope; under the `@use … as <namespace>`
  entry `generate-entry` and `init` now write, a file that reads another
  listed file's `$variable`, mixin or `%placeholder` fails as `UXD_SASS`
  (`Undefined variable.`, `Undefined mixin.`,
  `The target selector was not found.`), and three cases compile differently
  without an error: a call to another file's `@function` stays in the CSS as
  written, a value an earlier listed file set for a variable that another file
  declares `!default` no longer applies, and a project `@function` named like
  a UXDSL function (DEC-17) replaces the token only in a file that `@use`s its
  file `as *` (or `@import`s it), and in a call through the namespace
  (`helpers.space(2)`). The fix is in each file: its own `@use` for what it
  reads, `as *`
  (`@use './variables' as *;`) or namespaced with every member written
  through the namespace (`variables.$brand`, `helpers.double(4px)`), since
  under a namespaced `@use` a bare variable or mixin fails but a function
  called by its bare name stays in the CSS as written, and one named like a
  UXDSL function stays the token, without an error; and, for a module
  configured with `@use … with (…)`, `--first` naming the configuring file,
  since a file named like `variables` is listed first otherwise. Nothing
  changes until the entry is regenerated, and `generate-entry` warns once
  when it replaces an `@import` entry. See "Regenerate the entry" in the
  migration guide.

### compile() runs on Dart Sass; the SCSS subset is deleted (MIG-B9-13)

`compile()` — the pipeline the CLI, `uxdsl/vite` and `uxdsl/webpack` share —
now runs four stages: protect (`src/sass/protect.ts`), Dart Sass
(`src/sass/compile-sass.ts`), restore, and the UXDSL plugin on Dart Sass's
output, parsed by PostCSS's default parser. A `.scss` project renamed to
`.uxdsl` compiles to the CSS Dart Sass produces for it, with UXDSL's
constructs then resolved by the plugin (Bootstrap 5.3.8 renamed to `.uxdsl`:
byte-identical, `fixtures/sass-corpus`). Nothing else in Sass's output
changes but what the entries below name: a top-level
`/* # sourceMappingURL=… */` comment is removed (Source maps), and two
things fail, a `$variable` Dart Sass keeps as written (Breaking) and text
Sass prints that is not CSS.

- **Positions are the author's.** Every error, warning and reference issue
  `compile()` reports at a position in Dart Sass's output names the author's
  file, line and column, found through the Sass stage's source map: the start
  of the declaration or at-rule Dart Sass mapped (`heavy.uxdsl:18:66`), or, for
  a value Sass copied, where it was written (a `$variable`'s definition, an
  `@include` argument), the same on every PostCSS of the `^8.4.31` peer range.
  `error.showSourceCode()` frames the author's line; a
  `ReferenceIntegrityError`'s issues and the issue a `references.onWarning`
  callback receives are relocated the same way, and so is the frame PostCSS
  adds to an error's stack for the node it was thrown at. A position on a line
  the map does not cover names the entry with no line or column. A parse error
  in CSS the plugin parses itself (the theme it generates, a `references.css`
  entry) keeps PostCSS's position in that CSS, `<css input>:line:column`,
  under no file.
- **Warnings** start with Dart Sass's (`UXD_SASS_WARNING` under Sass's own cap
  of five per deprecation type, then `UXD_FUNCTION_SHADOWED` at each
  definition), followed by the plugin's at the author's positions; a warning
  with no position is `{ text }`.
- **Source maps** chain the Sass stage's map with PostCSS's and name only the
  author's files, relative to `to`, with their text as `sourcesContent`; no
  mapping points into Dart Sass's output. The CSS is identical with
  `sourceMap` `false`, `'external'` and `'inline'` (which appends its data URI
  last): in all three, a top-level comment whose text starts with
  `# sourceMappingURL=` (Dart Sass keeps `/* # sourceMappingURL=… */`) is
  removed, as PostCSS removes it when it writes no map; `'external'` and
  `'inline'` used to keep it.
- **The `sass` option**, `{ silenceDeprecations?: string[], quietDeps?: boolean }`,
  is passed to Dart Sass; any other key, or a value of the wrong type, is an
  error raised before anything is read.
- **`dependencies`** is every file Dart Sass loaded — the entry first, then
  Sass's load order, each once, no `sass:` module and no plain-CSS `@import`
  target — then the theme files the plugin discovered.
- **`compile({ source })` without `from`** behaves as before: positions say
  `<css input>` with no `file`, relative loads resolve from the working
  directory, and the source is never a dependency. `compile({ source, from })`
  now lists `from` first in `dependencies`, even when that file does not exist
  (it used to be `[]`).
- **Text Dart Sass prints that is not CSS fails.** PostCSS's default parser
  reads Sass's output for the plugin, so text a string function or `#{…}`
  prints that is not CSS fails at the author's position as PostCSS's own
  error, with no UXD code: a `;` or a brace, an unclosed comment or string,
  an unclosed bracket in a declaration, and a colon outside parentheses and
  strings in the value of a property that is not custom (`b: a:b`, which
  Sass prints for `string.unquote("a:b")`, `#{"a:b"}` or
  `selector.nest(".a", "&:hover")` in a value, is `Missed semicolon`; a
  custom property and a `progid:` filter with such a colon compile). The
  plugin reads a `//` printed in a value (`string.unquote("a // c")`),
  outside a string, a `url()` and a custom property, as a `//` comment:
  `UXD_SASS_CONTEXT`, with the message it gives on its own, which suggests
  `compile()`.
- **Diagnostics.** `UXD_SASS_CONTEXT` (owner `compiler`) is new: Sass syntax
  that reaches the PostCSS plugin (see Breaking). `UXD_FUNCTION_SHADOWED` is
  now owner `core`, beside `UXD_SASS` and `UXD_SASS_WARNING`: the three codes
  of `compile()`'s Sass stage (FEAT-010, DEC-17). The catalog has 106 codes.
- **Time.** Every build runs Dart Sass with its source map, then the plugin
  over Dart Sass's output. On Bootstrap 5.3.8 renamed to `.uxdsl`,
  `fixtures/sass-corpus/run.js` asserts that `compile()`'s median time is at
  most 1.5 times plain Dart Sass's (three runs each, in one process). A build
  does more work than the SCSS subset did: on one machine, `compile()` of the
  playground's stylesheet takes 213 ms against 113 ms before (medians, both
  in one process), and loading Dart Sass adds about 0.1 s to a CLI run.

Through `compile()`, the guarantees of MIG-B9-05 and MIG-B9-04 below now read
as follows: a declaration the grammar does not change comes out as Dart Sass
prints it (Sass drops a comment inside a value), and a near-miss with a
dotted argument (`palete(primary.main)`, `pallete(…)`, `pallet(…)`) is Dart
Sass's located `UXD_SASS: expected "(".` before the plugin can suggest
`palette()`. Through `uxdsl/postcss` every near-miss keeps
`UXD_FUNCTION_UNKNOWN` with its suggestion.

What to check in a project when upgrading is in the migration guide,
[beta.9 — Sass inside compile()](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/migration.md#beta9--sass-inside-compile).

### Visual changes

- Nesting is flattened by Dart Sass: a nested rule becomes its own top-level
  rule, and a nested `@media` bubbles up. Sass writes the parent selector in
  place of `&`, where a browser reads the native nesting `compile()` used to
  forward as `:is()` of the parent, so three patterns render differently: a
  parent list of mixed specificity (`.x, #y { .c { … } }`) gives each
  flattened selector its own specificity; a rule nested under a
  pseudo-element (`.q::before { & { … } }`), which matched nothing, now
  applies; and `.c &` under a complex parent (`.a .b`) becomes `.c .a .b`,
  which needs `.c` above `.a`.
- Dart Sass's formatting: blank lines between top-level rules, one-line rules
  laid out over several lines, `""` for `''`, an attribute value that is an
  identifier unquoted (`[data-typo=h1]` for `[data-typo="h1"]`), `0.5` for
  `.5`, `16/9` for `16 / 9`, no final newline, `@charset "UTF-8";` first for
  any non-ASCII text (comments included), a comment inside a value dropped,
  and CSS math on plain numbers evaluated (`log(1, 2)` is `0`).
- A rule nested after `@ds-button` or `@ds-input` now follows the directive's
  generated state rules, so it wins a tie with them (it used to lose), and a
  responsive `@media` block now follows its own flat rule.
- A file `@import`ed twice is emitted twice, as Dart Sass does (a module
  loaded with `@use` is emitted once), so its rules apply again at the second
  `@import` and win over the rules written between the two, where `compile()`
  used to emit it once.

### Breaking

- Dart Sass's import rules: `@import "x.css"`, and an `@import` with a media
  query, `layer()`, `supports()` or `url()` — a `.uxdsl` target included —
  stays a plain CSS `@import` instead of being inlined (`@use` or
  `meta.load-css()` inlines a file); `@import` itself reports Sass's
  `UXD_SASS_WARNING: [import]` deprecation; `~pkg/…` is not resolved.
- An import cycle and a missing file are `UXD_SASS` at the `@import` or
  `@use`, in Sass's words (`This file is already being loaded.`,
  `Module loop: this module is already being loaded.`,
  `Can't find stylesheet to import.`).
- The extension of `entry` or `from` decides how the text is read: `.scss`,
  `.sass` and `.css` as written (UXDSL's dotted tokens are Sass's error
  there), anything else as `.uxdsl`.
- A diagnostic's position moves to the statement start Dart Sass maps: the
  CLI prints `src/partial.uxdsl:3:3` where it printed `src/partial.uxdsl:3:12`.
- The PostCSS plugin on its own (`uxdsl/postcss`) compiles CSS plus UXDSL,
  without Sass (FEAT-010, DEC-05). Every Sass construct reaching it — a
  `$variable` declaration or reference (it used to resolve root-level ones),
  `@use`, `@forward`, `@mixin`/`@include`, `@function`, `@extend`,
  `@if`/`@each`/`@for`/`@while` and the other Sass at-rules, `#{…}`, an
  `&`-suffix selector, a `%placeholder` anywhere in a compound
  (`a%primary`), a nested property (`font: { family: x; }`), a namespaced call
  (outside `expression()`, whose argument is script), a `//` comment (before a
  rule, or after a block's last declaration, which PostCSS reads into its
  value) — is a located `UXD_SASS_CONTEXT` naming the fix: a `.uxdsl` file
  compiled by `uxdsl build`, `compile()` or an adapter, or no Sass. PostCSS's
  own parser rejects a `#{…}` in a selector, in a property name or bare in a
  value, and a `//` comment after a `;`, on a line of its own inside a block
  or after the last rule, before the plugin runs, as its located
  `Unknown word` error.
- That includes a PostCSS chain, in either plugin order, for a Sass construct
  `uxdsl/postcss`'s own steps read: a token's `$variable` argument
  (`space($n)`), or a `$variable` holding a token or a responsive value
  (`$pad: space(2)`, `$pad: xs(1rem) md(2rem)`), left for postcss-simple-vars,
  fails as `UXD_SASS_CONTEXT`, as does a Sass construct still in a root of a
  PostCSS Document when `uxdsl/postcss`'s `Once` runs, and the first Sass
  construct of a stylesheet that also holds another UXDSL mistake. Run such a
  plugin in a PostCSS pass of its own before
  `uxdsl/postcss`, or move the file to `.uxdsl` and compile it with
  `compile()`. What another plugin resolves without the steps reading it —
  postcss-nested's `&_title`, postcss-simple-vars' `$gap` — compiles in either
  order (MIG-B9-27).
- Through `compile()`, a `$variable` or a namespaced call Dart Sass keeps as
  written — in a custom property, in the prelude of a plain-CSS at-rule such
  as `@container`, `@layer` or `@keyframes`, in a supports condition Sass does
  not evaluate (a function such as `selector()` or `font-tech()`, a custom
  property's `(--x: $v)`, in `@supports` or in an `@import`'s `supports()`),
  in an `@import`'s `layer()`, in a `progid:` value, in a CSS `@function`
  body or in the arguments of `expression()`, `element()`, `type()` or a
  vendor-prefixed `calc()` (`-webkit-calc()`), a `$variable` inside a `url()`
  there included (`--bg: url($image)`) — is `UXD_SASS_CONTEXT`, whose message
  says to write `#{$variable}`. The SCSS subset substituted it there. A
  `url($image)` where Sass evaluates the call (on a property that is not
  custom, as an `@import`'s URL) compiles as before.

### Removed

- `src/scss-subset.ts`, UXDSL's own SCSS subset and its guard, and, in
  `compile.ts`, the `postcss-import` resolver, the import-cycle pre-check and
  the `//` comment stripping: Dart Sass does all of it.
- The `postcss-import` and `postcss-scss` dependencies, with the packages only
  they required: a fresh `npm i -D uxdsl` installs 20 packages (the release
  gate's count).
- The codes `UXD_SCSS_UNSUPPORTED`, `UXD_NESTING_INVALID`, `UXD_IMPORT_CYCLE`
  and `UXD_INCLUDE_ARGUMENT`: what they reported is valid Sass now, or Dart
  Sass's `UXD_SASS`.
- The PostCSS plugin's `$variable` resolution, and its codes
  `UXD_VARIABLE_CONTEXT` and `UXD_VARIABLE_UNDEFINED`: a `$variable` is Dart
  Sass's, inside `compile()`, and `UXD_SASS_CONTEXT` everywhere else.

### The Sass stage: Dart Sass with the `.uxdsl` importer (MIG-B9-12)

No change to compiled output yet: `src/sass/compile-sass.ts` is a new module
that nothing in the package calls until `compile()` runs on Dart Sass
(MIG-B9-13). `compileSassStage({ entry, source? }, { reserved, sourceMap,
loadPaths?, sass? })` compiles one entry synchronously with Dart Sass:

- **Resolution is Dart Sass's**, with `.uxdsl` as a third Sass extension beside
  `.sass` and `.scss`: `_partial` and `name`, `dir/index`, the `.import`
  variants for `@import`, `.css` only when no Sass file matches, and Sass's own
  `It's not clear which file to import` when a `.uxdsl` and a `.scss` (or a
  partial and a non-partial) answer one URL. A URL with no scheme is tried
  relative to the importing file, then under every `node_modules` from the
  entry's directory up, so a package can ship `.uxdsl` partials, and then under
  each directory of the `SASS_PATH` environment variable, which Dart Sass
  searches after its load paths (a `.uxdsl` file there is found as a `.scss`
  file is). Each is searched as Dart Sass searches a load path: the URL is
  joined to it, both kept as written, so the filesystem walks a leading `..` in
  the URL, and any `..` in the load path (`missing/../real`), from the
  directories named, and one that does not exist finds nothing (a `../x` that
  misses beside its file is Sass's `Can't find stylesheet to import`, never a
  same-named file in another directory). `pkg:` URLs go through Dart Sass's
  `NodePackageImporter` (a package whose export is a `.uxdsl` file is Sass's
  error), and so does a relative URL inside a package it loaded, Sass's own
  `.sass`, `.scss` and `.css` candidates first: there a `.uxdsl` partial is
  found only when none of them (nor a directory index) answers the URL, and
  one beside a `.scss` of the same name is not reported as ambiguous, unlike
  the same files reached through a load path. `~pkg/…` is not resolved.
  `@use "./x"` inlines `x.css` and `@import "x.css"` stays a CSS `@import`, as
  in Sass; a `.css` file is plain CSS, served as written, so a `$variable` or
  `palette(primary.main)` in it is Sass's error at the token. An in-memory
  `source` compiles as if it were `entry`, which need not exist.
- **Errors and warnings are located at the author's text.** A Sass failure is
  `UXD_SASS` at the author's file, line and column (`error.file`, `.line`,
  `.column`, the protected columns translated back), with Sass's message
  verbatim (`sassMessage`), Sass's code frame and stack re-rendered from the
  author's lines with every marker under the author's columns, however many
  multi-line spans the frame draws, in a CRLF file too (`sassFrame`, never
  colored), and the
  `sass.Exception` as `cause`; files are read as Dart Sass reads them (invalid
  UTF-8 is `UXD_SASS` at the character); an I/O error is rethrown unchanged.
  Each Sass warning is
  `UXD_SASS_WARNING: [<deprecation id>] …` or `UXD_SASS_WARNING: …` for an
  `@warn` (located by its stack frame), under Sass's own cap of five per
  deprecation type plus a summary; `sass.silenceDeprecations` and
  `sass.quietDeps` are passed through (Sass's notice about an unknown, obsolete
  or user-authored id there is a `UXD_SASS_WARNING` too, with no location, like
  the summary), `@debug` output is dropped.
- **The source map** (with `sourceMap: true`) has the author's columns,
  absolute paths as sources and the original text as `sourcesContent`; the CSS
  never carries a `sourceMappingURL` comment.
- **The author's SCSS wins (DEC-17), decided by Sass per call.** When a loaded
  file defines a `@function` named like a UXDSL function (a token function,
  `tone`, a breakpoint of the effective theme — `.scss`, `.sass` and `pkg:`
  files included), a probe compile records, at each such call written in a
  `.uxdsl` file, whether Dart Sass resolves the bare name to the project
  function there: such a call is left to Sass, any other keeps UXDSL's token
  (`space(10-2)`, `palette(primary.main)`), and one seen both ways is written as
  a choice that replays, at each evaluation, what the probe recorded there. A
  call Sass never evaluates keeps the token, the text Sass leaves there
  (`.a::part(space(2))`: Sass keeps that pseudo-element argument as raw text).
  The probe gives no file Sass `@import`s a `@use`: Sass evaluates such a file
  in the importing file's scope, with the modules that file used (`as *`
  included), only while the imported file has no `@use` of its own, so a call
  in an `@import`ed partial reaches a helper the entry used with `as *`, as in
  Dart Sass. It reads what a name means with Sass's `function-exists` and
  `get-function`; where a loaded file defines a function of one of those names,
  it reads them through `sass:meta` under a reserved namespace. A file Sass
  never `@import`s gets the `@use` that brings it in, and so does an
  `@import`ed file found to have a `@use` of its own; any other `@import`ed
  file reaches its importer's namespace, and only one that cannot (one also
  loaded with `@use`, one an indented `.sass` module or a `pkg:` file imports,
  or one with a `@use` of its own that another `@import`ed file imports or that
  is reached only through a mixin) asks the project's function, where that is
  visible there (recorded, not corrected). A call whose bare name two modules
  used with `as *` both define is Dart Sass's error at the call (`This function
  is available from multiple global modules.`), and compiles where Sass keeps
  it as raw text, as in Dart Sass. A `pkg:` file is known only from a compile
  that succeeds, so when the first compile fails and a file names a `pkg:` URL,
  every token call is probed until a probe compiles: a package's function used
  with `@use "pkg:…" as *` wins where Sass calls it even when UXDSL's token in
  its place would not compile (`space(2) * 2`, `rgba(color(primary), 0.5)`),
  and a build that fails anyway reports Dart Sass's error. Each definition
  some bare call resolves to is one `UXD_FUNCTION_SHADOWED` warning at the
  definition, however many times its file is evaluated (imported twice, or
  again by a component); where a name is defined twice, only the definitions a
  call reaches warn (both, when the two are in indented `.sass` files or in
  files Sass loads itself through `pkg:`). A helper reached only through a
  namespace shadows nothing. A function reached under a UXDSL name that no
  `@function` spells, composed by `@forward "x" as spa*` from `@function ce`,
  is not found: its calls keep the token, with no warning, where Dart Sass
  calls the author's function (recorded, not corrected: finding it would mean
  modeling `@forward`'s prefixes). A build without such a definition runs
  Dart Sass once, unless that compile fails and a file the importer served
  contains the text `pkg:`, which makes every token call a candidate (Bootstrap
  5.3.8 renamed to `.uxdsl`: one compile, CSS byte-identical to Dart Sass).

`protect()` gains two additive options: `site`, which reports every call of a
token function, `tone` or a breakpoint name and decides each token call, and
`bodies`, which gives each shadowing declaration the offset just after its
body (`end`); its output, column map and problems are unchanged without them.

#### Dependencies

`sass` (the pure-JavaScript Dart Sass, `^1.107.0`) and `source-map-js`
(`^1.2.2`, the version `postcss` already requires) move from devDependencies to
dependencies. `sass` is loaded only when the Sass stage runs: `require('uxdsl')`
and `require('uxdsl/postcss')` never load it. A fresh install grows by about
ten packages (Dart Sass, `immutable`, `chokidar` 5 nested beside the CLI's
`chokidar` 4, and the optional `@parcel/watcher` binaries); `npm audit` stays
at 0. Dart Sass declares Node 20.19 or later.

#### Diagnostics

Two new codes in `DIAGNOSTIC_CATALOG`, owner `core`: `UXD_SASS` (Dart Sass
could not compile the stylesheet) and `UXD_SASS_WARNING` (Dart Sass warned).

### The Sass pipeline's protect pass and directive-spacing restore (MIG-B9-11)

No change to compiled output yet: `src/sass/protect.ts` is a new module that
nothing in the package calls until `compile()` runs on Dart Sass (MIG-B9-12,
MIG-B9-13). `protect(source, { reserved, unprotected, file })` is the
single-pass tokenizer that lets UXDSL's syntax through Dart Sass unchanged:
every token-function call (`space density color palette radius border
shadow`, case-insensitive) whose first argument is key-like — `palette(primary.main)`,
`space(10-2)`, `color(white)`, `color(black, 0.5)`, `palette(#{$t}.main)`,
`radius($r)` — is rewritten to `#{"name(key[, arg])"}` with `$v`/`ns.$v`
interpolated, because Dart Sass 1.107 reads a dotted key as a module member
access, evaluates `space(10-2)` to `space(8)` and, since 1.79, parses
`color(white)` as the CSS Color 4 function and fails; a native `color(display-p3 …)`
or `color(from …)` argument is not key-like and is left to Sass. Inside
`@ds-*(…)`, `$var` and `ns.$var` become `#{$var}`/`#{ns.$var}`. Comments,
strings and unquoted `url(…)` are never touched; the output keeps the input's
line count and `toOriginalColumn(line, column)` maps every column back; a
source with nothing to protect comes back byte-identical (Bootstrap 5.3.8's 92
`.scss` files: identity, about 2 ms warm). `restoreDirectiveSpacing` is the
PostCSS plugin (`uxdsl/sass-restore`) that removes the space Sass writes in
`@ds-surface (contained)`; the directive grammar itself is unchanged and still
wants the parentheses directly after the name. The 63 protect/restore cases
of MIG-B9-10 now run end to end through the `sass` package in
`test/core/protect.test.js` (no `todo` left in that file).

One new diagnostic, following FEAT-010's DEC-17 (the author's SCSS wins):
`UXD_FUNCTION_SHADOWED`, a **warning**, for a Sass `@function` named like a
UXDSL function — a token function, `tone` or a breakpoint of the effective
theme (`@function space`, `@function md`). Calls to that bare name are left
to Dart Sass, which runs the author's function; the warning is located at the
declaration (`@function space (entry.uxdsl:2) replaces UXDSL's space() in
this build; rename it to use the token`). Sass resolves functions by exact
name, so `@function Space` shadows nothing; a namespaced call
(`helpers.space()`) is never protected; `@mixin` names never conflict.
`findShadowingFunctions(source, options)` runs the same scan over a file
Sass loaded without rewriting it, and `options.unprotected` names the
functions found that way, so a build can re-run `protect` with them
unprotected (MIG-B9-12 owns that call). The code is in `DIAGNOSTIC_CATALOG`;
nothing in the package emits it as a `result.warn` yet.

### Tests: the Sass matrix recorded from Dart Sass; `sass` as a devDependency (MIG-B9-10, part 2)

No change to compiled output: tests, fixtures and a devDependency. The package
now develops against Dart Sass — `sass@^1.107.0` is a devDependency (`npm
audit` of the package's lockfile: 0 vulnerabilities); it becomes a regular
dependency with the Sass pipeline (DEC-04, MIG-B9-12).
`test/core/sass-matrix.cases.js` holds the 110-case SCSS matrix of
`scss-subset.test.js`, same names and sources, re-expected to what `compile()`
must produce once it runs on Dart Sass (MIG-B9-13): 75 Sass sources recorded
from the `sass` package itself by `test/core/sass-matrix.record.js --update`
(2 of them invalid Sass, expected as `UXD_SASS` carrying Sass's message), 20
UXDSL sources pinned to today's output byte for byte, 15 mixed sources
recorded by hand from the two parts (Sass flattens the nesting; the plugin
resolves the tokens) and marked reviewed. `test/core/sass-matrix.test.js`
runs every case through `compile()` as `todo` until MIG-B9-13 and, today,
compares each recorded Sass literal with the installed Dart Sass, so a Sass
upgrade that changes output fails the suite until the matrix is re-recorded.
`scss-subset.test.js` and `scss-expansion.test.js` keep running until
MIG-B9-13 deletes them. `fixtures/sass-corpus/run.js` now finds the
repository's own Dart Sass (`sass`'s `exports` map hides its `package.json`;
the runner resolves the entry file and reads the `package.json` next to it).

### Diagnostics: a near-miss of a UXDSL function is an error with a suggestion (MIG-B9-04, DEC-02)

A function spelled close to a UXDSL name used to reach the browser as an
unknown CSS function it silently discarded: `padding: spacing(2)` compiled to
`padding: spacing(2)`, and so did `palete(primary.main)` and `densty(2)`.
Each now fails where it is written as `UXD_FUNCTION_UNKNOWN: spacing() is not
a function CSS or UXDSL knows; did you mean space()?` — the spacing function
keeps its name, `space()`. The rule fires for a name within one edit (two for
names longer than five characters) of a token function, of `tone()` or of a
breakpoint of the effective theme, and for the spellings people write for one
(`spacing`, `colour`, `pallete`/`palete`/`pallet`, `radii`, `borders`,
`shadows`); it is case-insensitive and runs in the one value grammar, so a
theme value (`densities: { "x": "xs(spacing(2))" }`) fails the same way
through `generateThemeCss`, `validateTheme` and the plugin. A real CSS
function is never flagged: `KNOWN_CSS_FUNCTIONS` was audited against MDN's
list and now also names `shape()`, `counter()`, `circle()`, `ray()`,
`image()`, `src()`, `if()`, `calc-size()`, `contrast-color()` and the other
shape, counter, font and timeline functions; a vendor-prefixed name
(`-webkit-…()`), every breakpoint the theme defines (a custom `xxl()`
included) and a name far from any UXDSL name (`foo(1)`) pass through as
before. A top-level name one edit from a breakpoint (`xd(1rem)`) stays
`UXD_BREAKPOINT_UNKNOWN`. Pinned by `test/near-miss-functions.test.js`.

A missing numeric key is suggested by its position on the scale instead of
by spelling: `space(17)` says `Did you mean "16"?`, `color(gray.350)` says
`Did you mean "340" or "400"?` (the nearest lower and higher keys that exist;
before, a numeric key got no suggestion and a numeric shade could be offered
`50` for `350`). A named key keeps the closest spelling (`palette(primary.mian)`
→ `"main"`).

### Removed

Inputs that compiled silently to invalid CSS: a function name that is a
near-miss of `space()`, `density()`, `color()`, `palette()`, `radius()`,
`border()`, `shadow()`, `tone()` or a breakpoint — `spacing()` first among
them — now fails (`UXD_FUNCTION_UNKNOWN`, above). No valid input changes.

### Fixed: declarations the grammar does not change keep their raw text (MIG-B9-05)

The compiler re-assigned every declaration's value, even when the UXDSL
grammar had nothing to rewrite in it, and PostCSS then printed the
re-serialized value instead of the author's text. An empty custom property
lost its space (`--bs-btn-font-family: ;` became `--bs-btn-font-family:;`),
and inline comments inside a value disappeared (`margin: 0 /* c */ auto`,
`transform: rotate(360deg) /* rtl:ignore */`). A value is now assigned only
when the grammar changes it, and a changed value keeps its comments
(`padding: space(2) /* keep */` → `padding: var(--uxdsl__space__2) /* keep */`).
Pinned by `test/preserve-untouched-declarations.test.js`, through
`uxdsl/postcss` and through `compile()`.

### Visual changes

None in rendering. In the CSS text, untouched values keep the author's spacing
and comments, so a diff against a previous build can show them reappearing.

### Dependencies: the package's own lockfile audits clean; Vite 7 in the tests (MIG-B9-02)

`npm audit` of a fresh `npm i -D uxdsl` was already at 0 (check `AUDIT`), but
the lockfile the package is built, tested and packed from pinned versions
behind advisories published since: `postcss` 8.5.6 (GHSA-qx2v-qp2m-jg93,
GHSA-6g55-p6wh-862q, GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849), `nanoid`
3.3.11 (GHSA-28wg-ghj8-5hjv, GHSA-2v37-7h3g-55p8, GHSA-xwg4-73v4-xw9w),
`source-map-js` 1.2.1 (GHSA-68fv-2mgg-jv7q), the test-only `vite` 5.4.21
with its `esbuild` 0.21.5 (GHSA-4w7w-66w2-5vf9, GHSA-v6wh-96g9-6wx3,
GHSA-fx2h-pf6j-xcff; GHSA-67mh-4wv8-2f99) and `fast-uri` 3.1.8.

- `packages/uxdsl/package-lock.json` now pins `postcss` 8.5.31, `nanoid`
  3.3.20, `source-map-js` 1.2.2 and `fast-uri` 3.1.9 (`npm audit fix`; the
  package's own dependency and peer ranges are unchanged, so an install of
  the published package is not affected by this). `npm audit` inside
  `packages/uxdsl` reports 0 vulnerabilities, dev dependencies included.
- The `vite` **dev** dependency (tests and the parity fixture only) moves
  from `^5.4.21` to `^7.3.7` (its `esbuild` 0.28.2). The optional peer range
  stays `vite: ">=4.0.0"`; nothing changes for a consumer. Vite 7 is ESM-only
  and requires Node ≥ 20.19 (`require(esm)`), so the repository's own
  test suite now needs that Node; CI's `node-version: 20` resolves to it.
- The release gate (`npm run verify:1.0`) gains **`AUDIT-lock`**: `npm audit`
  inside the repository's `packages/uxdsl` must report nothing of any
  severity. `AUDIT` (the fresh install) stays. The negative control
  (`fixtures/release-1.0/audit-lock.test.js`) pins `source-map-js` 1.2.1 in a
  copy of the lockfile and the check fails naming it.
- `fixtures/vite-adapter/run.js` (gate check `N-04`) installs the tarball
  twice, into two fresh directories, with `vite@^5` (a CommonJS consumer,
  `require('vite')`) and with `vite@^7` (an ESM consumer, `import`), and
  runs every check — extraction, the project theme, `?inline`, no absolute
  paths, the module graph — against both. The source-map outcome is the
  same on both: Vite's CSS pipeline does not carry the `.uxdsl` source into
  the emitted `.css.map`, so that support is still not advertised.
- `.github/dependabot.yml`: weekly version updates, grouped minor and patch,
  for each of the repository's five lockfiles. Security updates are enabled in
  the repository's settings by the owner.
- The `postcss` peer floor stays `^8.4.31`. Raising it to `^8.5.23` was
  considered and declined: Next.js 14 and 15 run PostCSS plugins inside their
  own bundled `postcss` 8.4.31, so the warning would fire in every such
  project, while the advisories concern `sourceMappingURL` comments and
  `</style>` in CSS an attacker controls — UXDSL compiles a project's own
  sources and never reads untrusted CSS. A project that wants the fixed
  `postcss` installs it itself; the range accepts it.

### Visual changes

None in rendering; the compiled CSS is identical once newlines are removed,
and the eight parity oracles are unchanged. In the CSS text, blank lines can
appear between rules the compiler inserts after another rule: `postcss`
8.5.19 changed `Root.normalize` so that a node inserted with its own
`raws.before` keeps it instead of inheriting the previous sibling's. The
`@ds-button`/`@ds-input` state rules (generated with a blank line between
them) and rules inlined from an `@import` are inserted that way, so with any
audit-clean `postcss` (≥ 8.5.23) their blank lines now show where 8.5.6
collapsed them to one newline; the generated theme blocks re-apply their own
`raws.before` and are unaffected. The playground's captured CLI build grew by
9 such newlines (49,478 → 49,487 bytes). A diff against a build made with
`postcss` ≤ 8.5.18 shows exactly those lines.

### Package layout (stability phase 4, decision DE-1)

The five packages are one: **`uxdsl`**. Install it with `npm i -D uxdsl`; it
provides the `uxdsl` command, and each former package is an entry point of it.
`postcss` (`^8.4.31`) stays a peer dependency; `vite` (`>=4`) and `webpack`
(`^5`) are optional peers, needed only by their adapter.

| Before | Now |
| --- | --- |
| `npm i -D postcss-uxdsl uxdsl-cli` (and `uxdsl-core`, `vite-plugin-uxdsl`, `uxdsl-webpack-loader`) | `npm i -D uxdsl` |
| `require('postcss-uxdsl')` — the PostCSS plugin; `plugins: { 'postcss-uxdsl': {} }` | `require('uxdsl/postcss')`; `plugins: { 'uxdsl/postcss': {} }` |
| `require('uxdsl-core').compile` | `require('uxdsl').compile` |
| the `uxdsl` bin of `uxdsl-cli` | the `uxdsl` bin of `uxdsl` |
| `import uxdsl from 'vite-plugin-uxdsl'` | `import uxdsl from 'uxdsl/vite'` |
| `loader: 'uxdsl-webpack-loader'` | `loader: 'uxdsl/webpack'` |
| `postcss-uxdsl/ds-runtime` — `applyTheme`, `getAppliedTheme`, `resetTheme`, `subscribeTheme`, `loadPersistedTheme` | `uxdsl/runtime` (browser; no PostCSS in its bundle) |
| `postcss-uxdsl/ds-runtime` — `resolveTheme`, `deepMergeTheme`, `validateTheme`, `generateThemeCss`, `checkThemeContrast`, `googleFontsImportUrls`, `KNOWN_THEME_FAMILIES`, `DEFAULT_BREAKPOINTS`, `DEFAULT_THEME` | `uxdsl/theme` |
| `postcss-uxdsl/ds-runtime` — every per-family `generate*Css`, `inspect*Theme`, `compile*Rules`, `*Declarations`, `*ComponentCss`, `get*Tokens`, `themeStructure`, `inspectReferences`, the color primitives | `uxdsl/engine` (tooling; exempt from semver) |
| `postcss-uxdsl/language` — `resolveResponsiveValue`, `responsiveEntries`, `inspectResponsiveValue`, `validateResponsiveExpression`, `getToneFamilies`, `LANGUAGE_COMPLETIONS`, `KNOWN_CSS_FUNCTIONS` | `uxdsl/language` (with `DIAGNOSTIC_CODES` and `DIAGNOSTIC_CATALOG`) |
| `postcss-uxdsl/language` — the other helpers (`tokenValueToCss`, `analyzeResponsiveValue`, `getDensityTokens`, `generateDensityCss`, …) | `uxdsl/engine` |
| `postcss-uxdsl/config` — `defineConfig`, `discoverThemeAsync`/`Sync`, `findThemeConfigPath`, `THEME_CANDIDATES` | `uxdsl/config` |
| `@type {import('postcss-uxdsl/config').UxdslConfig}` | `@type {import('uxdsl/config').UxdslConfig}` |
| `import type { UxdslTheme } from 'postcss-uxdsl'` | `import type { UxdslTheme } from 'uxdsl'` |
| `postcss-uxdsl/theme/base.json`, `…/base.contrast-exceptions.json`, `postcss-uxdsl/schema/theme.schema.json` | `uxdsl/theme/base.json`, `uxdsl/theme/base.contrast-exceptions.json`, `uxdsl/schema/theme.schema.json` |
| `"$schema": "./node_modules/postcss-uxdsl/schema/theme.schema.json"` | `"$schema": "./node_modules/uxdsl/schema/theme.schema.json"` |
| `node_modules/postcss-uxdsl/docs/agent-guide.md` | `node_modules/uxdsl/docs/agent-guide.md` |
| theme file `uxdsl.theme.config.cjs` / `uxdsl.theme.config.js` | `uxdsl.theme.cjs` / `uxdsl.theme.js` (a computed theme), or `uxdsl.theme.json` |

Also changed by the move:

- **Theme file names.** Discovery reads `uxdsl.theme.cjs`, `uxdsl.theme.js`
  and `uxdsl.theme.json`, in that order. A `uxdsl.theme.config.cjs`/`.js`
  found next to the config is an error naming the file to rename it to —
  never a silent fallback to the base theme (`RENAMED_THEME_FILES` in
  `src/config.ts`).
- **The CLI compiles with the package it ships in.** The project-first
  resolution of `postcss-uxdsl`/`uxdsl-core` (and its "too old to export …"
  guards) is gone: there is one install, so there is nothing to disagree
  with. `uxdsl --version` prints one line, `uxdsl <version>`.
- **`init`** prints `npm i -D uxdsl` when the project does not list `uxdsl`
  yet, types `uxdsl.config.cjs` with `import('uxdsl/config').UxdslConfig`,
  and for Next.js writes Next's default plugins followed by `'uxdsl/postcss'`.
- **Error prefixes.** Compiler diagnostics read `uxdsl: <file>:<line>:<col>:
  UXD_…` (was `postcss-uxdsl:`), `compile()` errors `uxdsl: …` (was
  `uxdsl-core:`), and the Vite plugin is named `uxdsl` in Vite's plugin list.
  `UXD_VARIABLE_CONTEXT` names `compile() / uxdsl build` as the pipeline with
  block-scoped `$variables` (was `uxdsl-core / uxdsl build`).
- **Documentation.** The README, the agent guide, the integration guides
  (`docs/integrations/{cli,compile,vite,webpack}.md`, the former READMEs of
  the other four packages) and the playground name `uxdsl` and its subpaths;
  `docs/migration.md` opens with the 1.0 steps. Release notes and these
  entries for earlier versions keep the names of their time.
- **What the tarball ships.** `files` is `dist`, `bin`, `src/theme`,
  `schema`, `docs/agent-guide.md` and the three codemods; the CHANGELOG is
  linked from the README instead of shipped.

### Added: `@uxdsl theme;` (stability phase 4, decision DE-9)

A PostCSS-only setup — Next.js with `'uxdsl/postcss': { includeTheme: false }`
in `postcss.config.js` and no CLI — puts the theme in its one global
stylesheet with `@uxdsl theme;`: the plugin emits the theme there, in the
marker's place (the theme's `@import`s still first), whatever `includeTheme`
says, and CSS Modules just use tokens. With `includeTheme: true` the marker
only chooses the position. A misspelled, repeated or nested marker is the new
code `UXD_THEME_MARKER`. Pinned by `test/theme-marker.test.js` and, with a real
`next build` in Chrome (positive, a marker moved into a CSS Module rejected by
css-loader's pure mode, no marker leaving the tokens unresolved), by
`fixtures/mig02-nextjs-cssmodules/postcss-only.js`.

### Visual changes

None for a stylesheet without the marker: its output is byte-identical.

### Dependencies: `build --watch` on chokidar 4 (1.0 gate: 0 high in `npm audit`)

`npm i -D uxdsl` reported 4 high findings from two inherited chains; this
removes the first, `chokidar@3` → `braces`. The watcher is `chokidar@^4`
(one dependency, `readdirp`) plus `picomatch@^4` (none). chokidar 4 has no
globs, so the CLI watches each glob's static base directory and reports an
event only when its path matches the glob — the picomatch match, with dirs
starting with a dot included, that chokidar 3 applied to the same `watch`
entries. Every watch behavior the CLI tests pin is unchanged (selective
rebuilds, atomic writes, own output excluded, recovery from a missing import,
serialized pending changes, config/theme reload, a config edit retargeting the
watcher), and so is the captured `build --watch` session the playground shows.
`test/cli/watch-selection.test.js` pins the selection.

Differences, all at the edges:

- A glob whose base directory does not exist when the watcher starts
  (`watch: ['styles/**/*.uxdsl']` before `styles/` is created) is followed
  once the directory appears; chokidar 3 never reported its files.
- An `unlinkDir` event for a removed directory no glob matches is no longer
  reported (the `unlink` of each matching file inside it still is, and
  `addDir` never was), so removing such a directory triggers one rebuild, not
  two.
- A `watch` entry counts as a glob when it has `*`, `?`, `[…]`, `{…}` or an
  extglob; a parenthesis alone is a path character (`app/(marketing)/…`).
  chokidar 3's `is-glob` also treated `(a|b)` as a glob and `b?.uxdsl` as a
  path.
- macOS uses `fs.watch` instead of FSEvents. Measured on a 20-partial project
  (`build --watch`, median of 5 starts and 25 rebuilds, Apple Silicon): start
  to "watching for changes" 226 ms → 203 ms; edit to "built" 152 ms → 57 ms.

### Visual changes

None: the watcher decides when to compile, not what.

### Dependencies: the SCSS subset is UXDSL's own (no `postcss@7` in the install)

The second chain, `postcss-advanced-variables@3` → `postcss@7` (no upstream
fix), is gone with the dependency: `compile()` expands the documented SCSS
subset itself — `scssSubset()` in `src/scss-subset.ts`, a PostCSS plugin that
runs after `postcss-import` and before the subset's guard. It keeps the former
plugin's tree operations (variables on the block that declares them, looked up
through the parents; mixin bodies, `@each`/`@for` iterations and content
blocks cloned and moved into place), so the output is the same byte for byte:
the 69 compiling cases of the SCSS matrix (CSS and source maps), all 89
`.uxdsl` files in the repository (with and without the theme, maps,
dependency lists and errors), the playground's 396 KB `uxdsl.css`, and a
300-rule benchmark. The `@include` argument pre-pass is gone: arguments are split at
their top-level commas when the mixin is expanded. `compile()` of 300 rules
takes the same time (median of 21: 52.7 ms plain, 51.4 ms written with the
subset; 53.2 / 53.0 ms before).

Errors that came from the former plugin are `UXD_SCSS_UNSUPPORTED` now,
located and naming the construct: an undefined `$variable` or mixin (was
`postcss-advanced-variables: … Could not resolve …`), and the seven matrix
cases that tripped over one (`@include m($b: 9px)`, `$args...`, `@function`,
`color.adjust(…, $lightness: …)`, `@else if`, `@each $k, $v`, `@use … as p`).
The catalog entries for `UXD_SCSS_UNSUPPORTED` and `UXD_INCLUDE_ARGUMENT` say
what they now cover. Pinned by `test/core/scss-subset.test.js` (the matrix) and
`test/core/scss-expansion.test.js` (the rules one by one).

Edge behavior that changed — each was either silent wrong output or a
divergence from Sass, which the subset is documented to follow:

- **`@if` truthiness is Sass's.** `null` is false (it was true) and `0` is
  true (it was false); `false` is false, and `""` and `()` are true, as before.
  A condition with no value is an error (it was false).
- **`@if` conditions are one value or one comparison.** `and`, `or`, `not`
  or more terms are `UXD_SCSS_UNSUPPORTED` (they always evaluated to false).
  `($a == b)` is the comparison inside the parentheses (it was a string, so
  always true). `<`, `<=`, `>`, `>=` compare numbers, unitless or in one unit
  (`10px < 9px` is false; it compared the text, true); on anything else they
  are `UXD_SCSS_UNSUPPORTED` (`a < b` compared the text).
- **`@else`.** A comment between the `@if` block and its `@else` is allowed
  (the `@else` was left in the output); an `@else` that follows no `@if`, and
  `@else if` whether or not its branch runs, are `UXD_SCSS_UNSUPPORTED`.
- **`@each`.** A list without commas is a space-separated list, as in Sass:
  `@each $s in sm md lg` iterates three times (it iterated once, emitting
  `.x-sm md lg`). `()` iterates zero times (it iterated once over an empty
  value). `@each $item $index in …` (an undocumented iterator form) is
  `UXD_SCSS_UNSUPPORTED`.
- **`@for … to` leaves the end out**, as in Sass (`from 1 to 3` is 1, 2; it
  was 1, 2, 3, the same as `through`). `by` and bounds that are not whole
  numbers are `UXD_SCSS_UNSUPPORTED` (`by` was an undocumented step; a bound
  like `a` iterated zero times).
- **`@mixin` defaults may contain parentheses**: `$b: rgba(0, 0, 0, .5)` is
  that color (it was truncated to `rgb`). A variadic parameter is
  `UXD_SCSS_UNSUPPORTED` at the `@mixin`.
- **`@include`** with more arguments than the mixin takes, without an argument
  that has no default, or with a content block for a mixin without
  `@content` is `UXD_INCLUDE_ARGUMENT` (extra arguments and the block were
  dropped; a missing argument could resolve to an outer variable of the same
  name). `@include m (1px)` — a space before the list — works (it looked for
  a mixin whose name ended in that space). `@content(…)` and `@include … using (…)` are
  `UXD_SCSS_UNSUPPORTED` (the arguments were ignored).
- **`@import` inside a block, `@if`, `@each`, `@for` or `@mixin`** is
  `UXD_SCSS_UNSUPPORTED`: CSS has no nested `@import`, and the former plugin
  inlined it with Sass's partial resolution, a second import resolver next to
  `postcss-import`'s. `@import` at the top of the file is unchanged.
- **The first Sass-only at-rule is reported where it is met.** In
  `%base { … } .a { @extend %base; }` the error names `@extend` (it named the
  `%base` selector); same code.

### Visual changes

None: every stylesheet within the subset compiles to the same bytes.

### `npm i -D uxdsl`: 0 vulnerabilities, 20 packages

With both chains gone, `npm audit` (all dependencies, not `--omit=dev`) of an
empty project after `npm i -D <uxdsl tarball>` reports 0 vulnerabilities (it
reported 1 moderate and 4 high), and the install is 20 packages, `uxdsl` and
its `postcss` peer included (it was 36). `verify:1.0` turns its audit from a
measurement into check `AUDIT`: any high or critical finding fails the gate,
and so does an audit that cannot run.

### The browser runtime without PostCSS (stability phase 4, audit R5)

`uxdsl/runtime` no longer pulls in the CSS parser. A browser bundle of
`applyTheme`, `getAppliedTheme`, `resetTheme`, `subscribeTheme` and
`loadPersistedTheme` went from 159,440 bytes minified (50,816 gzip; 65 modules,
28 of them PostCSS) to 95,050 (29,849 gzip; 30 modules, none of them PostCSS),
measured with esbuild for the browser. `uxdsl/theme` is PostCSS-free too.

- The engines build the theme as blocks — a selector, its declarations, at
  most one at-rule — and one serializer writes them (`src/css-blocks.ts`).
  The string is unchanged byte for byte; the reference check on the theme
  paths reads the blocks instead of parsing the CSS it just wrote.
- The reference engine works on declaration records
  (`src/reference-core.ts`, `inspectDeclarationReferences` in
  `uxdsl/engine`); `inspectReferences(root, consumers, options)` is the
  PostCSS adapter the plugin uses, unchanged (the frozen equivalence oracle
  still agrees issue for issue).
- The contrast gate reads the foundation blocks, and a control directive
  splits its selector list with the language's value tokenizer
  (`splitSelectorList`, same contract as `postcss.list.comma`, except that a
  comma inside a comment is not a separator).
- **Changed:** `generateThemeCss(theme, { css })` and `validateTheme(theme,
  { references: { css } })` throw `UXD_REFERENCE_CONTEXT` instead of parsing
  `css`: compiled dependency CSS is the PostCSS plugin's option. The catalog
  entry for `UXD_REFERENCE_CONTEXT` now says what it is thrown for (an
  external token that is not a custom-property name, or this).

No visual change: every theme stylesheet is the same string as before
(`test/theme-blocks.test.js` compares the blocks with what PostCSS reads back
from the CSS for the base theme and every playground theme;
`test/runtime-bundle.test.js` pins the bundle).

### Stability phases 0–3 and 5 (before the package move)

The entries below were written while the code still shipped as the five
packages, and name them as they were.

Stability phase 5 (audit of 2026-09-29, decision DE-8 / finding T7) — `modes`
is public API. No code change: the README ("Dark mode (`modes`) — the public
contract") and the agent guide now state what has shipped since beta.6 as
the contract it is — `modes` is exactly `{ "dark": { "palette": { … } } }`
(validator-closed), a dark key you omit inherits the light value, the
switch is `data-theme="dark" | "light"` on `<html>` over
`prefers-color-scheme` (the dark palette is emitted twice: under
`@media (prefers-color-scheme: dark)` for `:root:not([data-theme='light'])`
and unconditionally for `:root[data-theme='dark']`), the library never sets
the attribute, and a project overrides a dark value by writing only the
changed keys under `modes.dark.palette` in its theme file, the `theme`
option or an `applyTheme` patch. Generalizing to `modes.<name>` later is
additive and not promised. Both examples compile under `npm test`.

Stability phase 5 (audit of 2026-09-29, findings T15, L17, T13) — states the
base Button roles were missing, and explicit zeros:

### Visual changes

Every `@ds-button(...)` with no override of the role's states now emits two
more rules, and every text-like `@ds-input(...)` one more declaration:

- **Keyboard focus ring.** `:focus-visible` → `outline: 2px solid <tone main>`
  (`primary.main` when no tone is given) with `outline-offset: 2px`, on
  `contained`, `outlined` and `flat`. Before: no rule, so the browser's
  default focus ring (or none, when a project reset outlines).
- **Disabled.** `:disabled, [aria-disabled="true"]` → `opacity: 0.6`,
  `cursor: not-allowed`, on the three Button roles. Before: no rule at all —
  a disabled button looked enabled. The three Input roles already dimmed to
  `0.6`; they gain the same `cursor: not-allowed`.
- **Explicit zeros.** `spacing.0: "0"` and `borders.0: "none"`, so
  `space(0)` and `border(0)` resolve zero-config like `density(0)`,
  `radius(0)` and `shadow(0)` already did. Two new custom properties
  (`--uxdsl__space__0`, `--uxdsl__border__0`); nothing existing changes.

Measured on one `.btn { @ds-button(contained); }` compiled zero-config,
before → after: 42,768 → 47,664 bytes, 662 → 718 declarations (the theme
block 42,145 → 46,716 bytes, 640 → 690 declarations: 12 untoned
Button-state declarations, 33 per-tone `focusvisible` outlines — the tone
changes the value, so each of the 11 tones gets its own — 3 Input cursors,
2 zero keys); the component rules 3 → 5, 10 → 14 declarations. The
contrast gate still passes: 824 → 1004 pairs checked (the new states), 0
failing, 98 → 111 excepted (the 13 extra are the canvas-identity tones'
hover colors measured again under `focusvisible`, the same class the three
patterns cover; `disabled` pairs are exempt, as before). The playground's
four themes pass (default 1004/0/111, green 911/0/111, purple 1004/0/111,
slate 953/0/95). `contrast-baseline.json` re-pinned.

A disabled button that was hovered still received the hover colors under its
dimming; stability phase 3 (below) makes `hover`/`active` exclude disabled
controls in the engine.

Stability phase 5 (audit of 2026-09-29, decision DE-11 / finding T12) — the
base theme demonstrates Colors → Palette:

### Visual changes

None. Every resolved palette custom property, light and dark (52 + 52), is
byte-identical before and after (`test/base-theme-colors.test.js` pins the
whole map as a fixture), and the contrast gate reports the same 824 checked
/ 0 failing / 98 excepted. What changes in the compiled theme block: the
palette declarations become references (`--uxdsl__palette__primary-main:
var(--uxdsl__color__purple-700)` instead of `#7e22ce`, on both paths), and
45 color declarations are added (49 literals in `colors`, 4 of which the
gray scale already held). The four existing gray shades keep their color
and are written in lowercase hex now (`--uxdsl__color__gray-300: #cbd5e1`,
was `#CBD5E1`): same color, different bytes, disclosed here because a
consumer diffing compiled CSS will see it.

- `theme/base.json`'s `colors` now holds `white`, `black` and every shade
  its palette uses: `gray` (`50`, `100`, `200`, `300`, `320`, `340`, `400`,
  `450`, `470`, `480`, `490`, `500`, `550`, `600`, `700`, `800`, `900`,
  `950`), `purple` (`200`, `300`, `500`, `700`, `900`), `pink` (`200`, `400`,
  `500`, `600`, `700`), `red` (`200`, `500`, `550`, `600`, `700`), `amber`
  (`400`, `500`, `700`, `800`), `green` (`400`, `600`, `650`, `700`, `900`),
  `sky` (`300`, `600`, `650`, `700`, `800`). A key is a position in the
  family's lightness order (Tailwind's number where the value is Tailwind's,
  the nearest free step otherwise); it is not a promise about the value.
- Every leaf of `palette` and `modes.dark.palette` is a `color(family.shade)`
  reference, or the `palette(…)` alias it already was; no literal remains.
  Editing a Color now reaches the roles that reference it, which is the
  model the agent guide teaches.
- `color(white)`, `color(black)` and `color(white, 0.5)` work with no theme
  of the project's own.
- `DEFAULT_THEME.palette.*` values are therefore references, not hex: code
  that read `DEFAULT_THEME.palette.primary.light` expecting `#a855f7` now
  gets `color(purple.500)`; resolve it through the theme (`tokenValueToCss`
  or the generated CSS) rather than reading the leaf as a color.

Stability phase 5 (audit of 2026-09-29, decision DE-7 / D-9 = b, plus the
dark-mode findings) — the base theme passes its own contrast gate:

### Visual changes

Six resolved palette values of the packaged base theme change. Every
consumer with no override of the affected family sees them; every one is a
measured correction, not a restyle (hue held, lightness moved, or the
`contrast` color flipped to the one that reads on the new fill).

| Mode | Token | Before | After | Why |
| --- | --- | --- | --- | --- |
| light | `palette.warning.main` | `#d97706` | `#b45309` | 3.19:1 as outlined/flat/underline text on white; now 5.02:1 |
| light | `palette.warning.dark` | `#c25e0a` | `#92400e` | hover text/border on white (4.29:1); now passes, and reads under white |
| light | `palette.warning.contrast` | `#000000` | `#ffffff` | the darker `main`/`dark` fills need white text, not black |
| dark | `modes.dark.palette.warning.dark` | inherited `#c25e0a` | `#f59e0b` | a contained Button's hover fill under black text; the inherited light-mode brown would fail |
| dark | `modes.dark.palette.neutral.dark` | `#475569` | `#94a3b8` | 2.66:1 on the dark canvas as hover text, border and the untoned Input placeholder (9 pairs, `tone: null`) |
| dark | `modes.dark.palette.light.dark` | inherited `#e2e8f0` | `#334155` | a contained Button with the `light` tone hovered to a pale fill under near-white text (1.95:1) |

`palette.warning.light` (`#fbbf24`) is unchanged: it stays lighter than the
new `main`, so the family keeps its progression. `modes.dark.palette.warning.main`
(`#fbbf24`) and `.contrast` (`#000000`) are unchanged.

Measured with the real checker before and after
(`checkThemeContrast(resolveTheme(), { exceptions })`, 824 pairs in both
modes at every breakpoint): **30 failing → 0 failing**; 94 → 98 excepted
(the four extra are the `light` tone's dark-mode hover/selected pairs on
`outlined` and `flat`: `light.dark` is now a dark fill, and drawn on the
dark canvas it is the same canvas-identity class; all 98 are what the three
shipped patterns cover, each listed in the report); `exceptionIssues: []`;
`passed: true`. Without any exception: 124
→ 98 failing, all of them `surface`/`light`/`dark` drawn on the page. The
audit's own prediction was 123 → 97 with its single exact record counted
separately; the measured result differs by exactly that record. Reverting
any one of the six values makes the gate fail again, and not through an
exception (`test/base-theme-contrast.test.js`). `uxdsl theme --contrast` in
a project with no theme override now exits 0; the beta.7 release gate's
`contrast-baseline.json` pins "0 failing, 98 excepted" pair by pair.

The playground's own named themes were brought through the same gate with
their own values (`packages/playground-nextjs/uxdsl.theme.{green,slate}.json`;
`purple` and `default` pass with the base alone), hue held and lightness
moved by the smallest step that clears the family, verified with the real
checker: green — `secondary.main` `#D97706` → `#b36100`, `tertiary.main`
`#a8a29e` → `#7b7571` with `tertiary.contrast` `#ffffff` (was inherited
black), `warning.dark` `#ea580c` → `#ca4901`, dark-mode `neutral.dark`
`#57534e` → `#88847e`; slate — `neutral.main` `#8d929a` → `#72777f`,
`neutral.dark` `#CBD5E1` → `#5b646f`, `neutral.contrast` `#0B1220` →
`#ffffff`, `tertiary.dark` `#9FB3C8` → `#63768a`, `tertiary.contrast`
`#000000` → `#ffffff`, `warning.dark` `#D97706` → `#b36100`, dark-mode
`neutral.dark` `#64748B` → `#8192aa`. `npm run theme:audit` exits 0:
default 824/0/98, green 737/0/98, purple 824/0/98, slate 776/0/82
(checked/failing/excepted).

Stability phase 5 (audit of 2026-09-29, decision DE-7 / D-8 = a) — pattern
exceptions in the contrast gate:

### Visual changes

None: no compiled CSS changes. What changes is what `theme/base.contrast-exceptions.json`
says about the base theme's colors, which this guard treats as a visual-default
decision. The file used to hold one exact record (the `light` tone's text on
`outlined`, `#f1f5f9` on `#ffffff`); it now holds three **pattern** records —
`{ "tone": "surface" | "light" | "dark", "against": "ambient", "reason" }` —
for the canvas-identity families used as a tone and drawn on the page itself.
Measured with the real checker against the base theme (`checkThemeContrast(resolveTheme(), { exceptions })`):
824 pairs checked, 30 failing, 94 excepted, no exception issue (before: 123 failing
with the exact record, 124 without). The 94 pairs the patterns cover are still
failing pairs: the report now lists every one of them under `excepted` with its
real ratio and the exception's id, and `uxdsl theme --contrast` prints them. The
30 that remained were the value findings the entry above fixes
(light-mode `warning`, dark-mode `neutral.dark` and `light.dark`, and the untoned
dark-mode placeholder) — none is a canvas identity, and the patterns are
narrowed so none can hide one: a canvas family's own fill (`contained` + tone)
is measured against that fill, not the page, and stays held to the gate.

- **New: pattern exceptions.** Besides the exact per-pair record (unchanged,
  still pinned to its resolved colors), `checkThemeContrast` accepts
  `{ tone, reason, id?, mode?, family?, component?, state?, pair?, against? }`:
  every failing pair of that tone family, narrowed by whichever keys are
  present. `tone` and `reason` are required; a pattern is never "every failure".
  `against` is `'own'` (the role's own opaque or tinted background) or
  `'ambient'` (the page background, `palette.surface.main`: every border, and
  the text of a transparent-background role). A pattern with a misspelled or
  unknown key, a bad enum, a missing reason or an empty id is reported in
  `exceptionIssues` and never applied — the quiet failure mode of a typo would
  be a pattern covering a whole tone instead of the one role it named.
- **Report shape.** `report.exceptions[i]` is now
  `{ id, kind: 'pair' | 'pattern', record, matched, covered }` (`covered` is the
  number of excepted pairs attributed to it; `0` or `1` for an exact record);
  new `report.excepted` lists every covered pair — a failure plus the
  `exception` id that covers it; `checked`, `failures` and `excepted` entries
  carry `against`. A pattern that matches no failing pair is a stale exception
  (`exceptionIssues`, gate fails), exactly as a stale exact record is; a
  pattern written without `id` gets `tone:<family>[,key=value…]`.
- **Exempt pairs are never excepted.** A `disabled` state is computed and
  listed with `exempt: true` and never blocks; an exception written for one
  now reports as stale instead of silently "matching" a pair that could not
  block anyway.
- **Collapsed pairs re-checked per tone.** Two tones that resolve to the exact
  same colors on the same role were, and are, one finding — but when the
  first is covered by a pattern and the second is not, the second is now
  recorded as its own failure instead of riding on the first tone's exception.
- **`uxdsl theme --contrast`** prints the same report (so `excepted` is in
  the JSON), says in its failure message how many exception issues and
  excepted pairs there are, and on a clean exit prints one stderr line with
  the excepted count so exit 0 never reads as "every pair passed". Its
  packaged exceptions follow the tone, not a hex: a project that recolors
  `light` keeps the exception; one that makes `light` pass everywhere is told
  the pattern is stale.
- **Rule for themes:** `surface`, `light` and `dark` are canvas identities;
  use them as a tone only on `contained`. On `outlined`, `flat` and
  `underline` (and as a contained Input's focus border) they draw the canvas
  color on the canvas, which no value can fix.
- The beta.7 release gate's `contrast-baseline.json` now pins the excepted
  pairs (each with its exception) next to the failing ones, so a pattern
  widening is a reviewed diff like a new failure.

Stability plan, phase 3 (5): the diagnostics catalog, the compiler split into
named steps, and disabled controls that do not react to the pointer (audit
L21; handoff 2026-10-07 §3.1).

### Visual changes

- **A disabled Button or Input no longer changes on hover or press.** The
  `hover` and `active` state rules used to be plain `:hover`/`:active`, so a
  control that was `:disabled` or `[aria-disabled="true"]` still took its
  hover colors under its dimming. They are now
  `:hover:not(:where(:disabled, [aria-disabled="true"]))` (and `:active…`;
  Inputs have no `active` state). `:where()` keeps the exclusion out of the
  specificity, so an author's own `.btn:hover { … }` after the directive
  overrides the generated rule exactly as before. `NOT_DISABLED` is exported
  from `postcss-uxdsl/ds-runtime` (via `buttons`) for tools that compose the
  same selectors. Pinned by `test/control-disabled-states.test.js`.

### Added

- **`DIAGNOSTIC_CATALOG`** — the frozen catalog of every `UXD_*` code the
  compiler, the theme validator and engines, the browser runtime and
  `uxdsl-core` can produce, each with one line of meaning, one line of fix and
  its owner (`compiler`, `theme`, `runtime`, `core`). Exported from
  `postcss-uxdsl` (on the plugin function) and `postcss-uxdsl/ds-runtime`
  (with `DIAGNOSTIC_CODES`). `diagnostic()` refuses a code the catalog does not
  list. `test/diagnostics-catalog.test.js` keeps it exact: every code the
  sources (this package and `uxdsl-core`) can produce is in it, every entry is
  produced somewhere, and every entry is provoked by a test
  (`test/diagnostics-coverage.test.js` provokes the engine codes through
  their public functions). The playground's `/docs/diagnostics` page renders
  the catalog itself — all 106 codes, grouped by owner — next to the captured
  real errors.

### Changed

- **`Once()` is a sequence of named steps** over one per-compilation object
  (`validateOptions → emitTheme → expandDirectives → resolveVariables →
  expandResponsive → rejectLeftoverDirectives → checkReferences`); nothing is
  stored on the PostCSS root or the plugin instance
  (`test/compiler-structure.test.js`). No output changes.
- The sources describe behavior, not history: story-ID tags (`MIG-…`,
  `FEAT-…`) are gone from `src/**` of `postcss-uxdsl` and `uxdsl-core`
  (this CHANGELOG has the history).
- `compilePresetRules` takes its family's code prefix explicitly (no generic
  `UXD_PRESET_*` default), and the typography engine no longer runs a name
  registry: with property-named suffixes no two role/field pairs can produce
  the same variable.
- `UXD_INCLUDE_ARGUMENT` says "has text after its argument list" for
  `@include pad(1px) 2px;` instead of calling it unbalanced.

Codes: added `UXD_IMPORT_CYCLE` to the catalog (`uxdsl-core` already threw
it); removed `UXD_TYPO_NAME_COLLISION` (unreachable) and the never-produced
`UXD_PRESET_*` defaults.

Stability plan, phase 3 (4): no silent output (audit findings L1, L2, L3, L18,
L19 and §3.2, decision DE-2).

### Visual changes

None for a stylesheet that compiled to valid CSS before. What changes is
what is refused (each a located error), and that a rule the responsive split
emptied no longer leaves `.a {}` behind.

- **The structure of a responsive expression** is checked before it is
  rewritten: a breakpoint function nested in another function
  (`calc(100% - xs(1rem) md(2rem))`, `var(--x, xs(…) md(…))`) or in another
  breakpoint is `UXD_BREAKPOINT_CONTEXT`, with the top-level form to write;
  a responsive value under `@keyframes`/`@font-face`/`@page`/`@counter-style`
  is `UXD_BREAKPOINT_CONTEXT` too (a media query cannot be nested there — it
  used to be emitted inside the at-rule); an empty argument (`xs()`) is
  `UXD_BREAKPOINT_EMPTY` (it used to be dropped); `!important` inside a group
  is `UXD_BREAKPOINT_IMPORTANT` (it used to apply at that breakpoint only);
  a group without a base next to other content (`xs(1px) 5px md(2px)`) is
  `UXD_BREAKPOINT_BASE` (md used to get three parts). `analyzeResponsiveValue`
  (`postcss-uxdsl/language`) is the shared reader.
- **Emptied rules are removed:** `.a { padding: md(2rem); }` compiles to the
  `@media` block alone.
- **`$variables` in the standalone plugin:** one declared inside a rule is
  `UXD_VARIABLE_CONTEXT` (it reached CSS as an invalid declaration), one
  nothing declared is `UXD_VARIABLE_UNDEFINED` (it reached CSS as `$gap`).
- **`uxdsl-core`'s SCSS subset is exact** (its README, "The SCSS subset").
  `@include pad(density(2))` and `@include pad(xs(1px) md(2px))` now work as
  written — an `includeArguments` pre-pass binds any mixin argument that
  carries parentheses to a variable, which is what the variables plugin
  resolves correctly (it used to split the arguments at the first parenthesis
  and emit `padding: densit;`). After the variables plugin, a `sassLeftoverGuard`
  fails on everything Sass-only that used to pass through as text:
  `&__item`/`&--mod`/`&-suffix` selectors (`UXD_NESTING_INVALID`, native
  nesting cannot concatenate), `@extend`/`%placeholder`, `@use`/`@forward`,
  `@function`/`@return`/`@while`/`@at-root`/`@debug`/`@warn`/`@error`,
  `!global`, interpolation around anything but a `$variable`, an unresolved
  `$x`, Sass-only functions (`darken()`, `map-get()`, `nth()`, `percentage()`,
  `unquote()`, `str-*()`, `math.*`/`map.*`/`color.*`, Sass's `if(a, b, c)`,
  `rgba($color, .5)`) and arithmetic outside `calc()` (`10px * 2`, `1rem +
  2px`, `10px / 2`, `"a" + "b"`) — all `UXD_SCSS_UNSUPPORTED`, each naming
  what to write instead; an `@include` with unbalanced parentheses is
  `UXD_INCLUDE_ARGUMENT`. The audit's 110-case matrix is
  `packages/uxdsl-core/test/scss-subset.test.js`: 69 cases compile to the
  exact CSS pinned there (valid, no Sass construct left; css-tree's lexer
  judges every value against its property), 41 fail with the pinned error,
  0 are silent — the audit counted 14.

New codes: `UXD_BREAKPOINT_CONTEXT`, `UXD_BREAKPOINT_EMPTY`,
`UXD_BREAKPOINT_IMPORTANT`, `UXD_BREAKPOINT_BASE`, `UXD_VARIABLE_CONTEXT`,
`UXD_VARIABLE_UNDEFINED` (compiler); `UXD_SCSS_UNSUPPORTED`,
`UXD_NESTING_INVALID`, `UXD_INCLUDE_ARGUMENT` (`uxdsl-core`).

Stability plan, phase 3 (3): typography variable names (audit decision DE-6,
finding L20).

### Visual changes

None visually: every typography declaration resolves to the same value as
before. The *names* of seven variables change — a stylesheet or script that
read `--uxdsl__typography__<role>-size` by hand must read
`--uxdsl__typography__<role>-font-size` now (the compiler, `@ds-typo`,
`generateThemeCss` and `applyTheme` all agree, so nothing built from the
theme needs an edit).

### Removed

| Removed | Instead |
| --- | --- |
| `--uxdsl__typography__<role>-size` | `--uxdsl__typography__<role>-font-size` |
| `--uxdsl__typography__<role>-line` | `--uxdsl__typography__<role>-line-height` |
| `--uxdsl__typography__<role>-weight` | `--uxdsl__typography__<role>-font-weight` |
| `--uxdsl__typography__<role>-spacing` | `--uxdsl__typography__<role>-letter-spacing` |
| `--uxdsl__typography__<role>-transform` | `--uxdsl__typography__<role>-text-transform` |
| `--uxdsl__typography__<role>-decoration` | `--uxdsl__typography__<role>-text-decoration` |
| `--uxdsl__typography__<role>-style` | `--uxdsl__typography__<role>-font-style` |

`-font-family`, `-margin-block-start` and `-margin-block-end` were already
the property names and do not change. The suffix of a typography variable is
now, for every field, the CSS property it holds: `TYPOGRAPHY_PROPERTIES` and
`TYPOGRAPHY_CSS_PROPERTIES` are the same map. `scripts/codemod-namespace.js`
maps the pre-namespace `--h1-size` to the new name, and
`scripts/codemod-canonical-grammar.js` renames a beta-era
`--uxdsl__typography__<role>-size` wherever it finds one.

Stability plan, phase 3 (2): the canonical grammar (audit decision DE-5;
findings L4, L5, L7, L8, L9, L10, L15, L16).

### Visual changes

None. Every accepted spelling compiles to the same declarations as before;
the packaged base theme's own `surfaces` now say `palette(surface.main)`
instead of `palette(surface-main)` and emit the identical variables. What
changes is what is refused, and that every refusal names the grammar.

### Removed

| Removed | Instead | Error |
| --- | --- | --- |
| extra arguments on `space()`, `density()`, `radius()`, `border()`, `shadow()` — `border(1, red, dashed)` used to drop the color and style quietly | one argument; `border: border(1)` followed by `border-color`/`border-style` | `UXD_SPACE_ARGUMENT`, `UXD_DENSITY_ARGUMENT`, `UXD_EDGE_ARGUMENT`, `UXD_SHADOW_ARGUMENT` |
| a third argument on `palette()`/`color()` | `palette(family[.variant][, alpha])` | `UXD_PALETTE_ARGUMENT`, `UXD_COLOR_ARGUMENT` |
| quoted token keys, `space("1")` | `space(1)` | `UXD_TOKEN_KEY` |
| the dashed Palette/Color spelling, `palette(primary-main)`, `color(gray-300)` (in declarations and in theme values) | `palette(primary.main)`, `color(gray.300)`; a family whose own name has a dash stays as written | `UXD_PALETTE_SYNTAX`, `UXD_COLOR_SYNTAX`, with the dotted form |
| `@ds-x (args)`, `@ds-x args;`, `@ds-x(a, b)`, `@ds-x("a")`, tone-only `@ds-surface(primary)`, `@ds-surface(2 primary contained)`, a second tone or size, `density(0)` as an argument, `!important` on a directive | `@ds-x(role [tone] [size] [radius(k)] [shadow(k)])`, `@ds-typo(role)` | `UXD_SURFACE_ARGUMENT`, `UXD_BUTTON_ARGUMENT`, `UXD_INPUT_ARGUMENT`, `UXD_TYPO_ARGUMENT`; a tone in the role's position is the role's `_REFERENCE`/`_ROLE` error saying the role comes first |
| an unvalidated tone next to a role (`@ds-surface(contained text)` used to fail two steps later as a missing `text-contrast`) | a tone is a Palette family with `main`, `dark` and `contrast` | `UXD_SURFACE_TONE`, `UXD_BUTTON_TONE`, `UXD_INPUT_TONE`, listing the tones |
| two `@ds-button`/`@ds-input` in one rule (base won by the last, states by the first) | one control directive per rule | `UXD_DIRECTIVE_DUPLICATE` |
| `parseOverrideArguments` (surfaces.ts) | `parseDirectiveTokens` (`src/directives.ts`) | — |

- **References are checked when a declaration is rewritten**, against the
  effective theme (plus `references.externalTokens` and the custom properties
  declared by `references.css`), with the family's code and a "did you mean":
  `UXD_SPACE_REFERENCE`, `UXD_PALETTE_REFERENCE` (`palette(primary.mian) does
  not exist; primary has: main, light, dark, contrast. Did you mean "main"?`),
  `UXD_COLOR_REFERENCE`, next to the existing `UXD_DENSITY_REFERENCE`,
  `UXD_EDGE_REFERENCE` and `UXD_SHADOW_REFERENCE`. This holds whatever
  `references.mode` says (`space(99)` used to compile with `mode: 'off'`); the
  reference pass over the emitted stylesheet (`UXD_REFERENCE_MISSING`) stays
  the second net for a hand-written `var()` and for theme values. A test that
  asserted `UXD_REFERENCE_MISSING` for a token function now sees the family
  code.
- **Names are case-insensitive**: `Space(1)`, `PALETTE(primary)`, `MD(2rem)`,
  `RADIUS(PILL)`, `@DS-SURFACE(…)` compile like their lowercase forms, and
  `@DS-CARD(…)` is `UXD_DIRECTIVE_UNKNOWN`; none passes through.
- **New:** `parseTokenReference`, `tokenReferenceToCss`, `TOKEN_FUNCTION_CODES`
  and the `TokenContext`/`TokenReference` types (`postcss-uxdsl/language`);
  `tokenValueToCss(value, context?)` takes the theme as context so the dashed
  spelling can be named in a theme value; `compilePresetRules`,
  `compileTypographyRules`, `generateDensityCss` and `typographyValueToCss`
  take the same optional context. `src/directives.ts` (`parseDirectiveTokens`,
  `parseTypoArguments`, `directiveInner`, `DIRECTIVE_USAGE`) is the one
  directive parser; `parseSurfaceArguments`/`parseButtonArguments`/
  `parseInputArguments` use it and accept the arguments with or without the
  parentheses.
- **New codemod:** `scripts/codemod-canonical-grammar.js` (shipped;
  `npm run codemod:canonical-grammar`) rewrites `rounded()`/`elevation()`/
  `radius(full)`, dashed `palette()`/`color()` arguments (when the theme makes
  the split unambiguous) and the lax directive forms; it was run over the
  playground (484 dashed Palette/Color arguments, 48 spaced directives) and
  the consumer fixture.
- The VS Code custom data describes each directive with its usage string from
  `DIRECTIVE_USAGE`.

New codes: `UXD_SPACE_ARGUMENT`, `UXD_SPACE_REFERENCE`, `UXD_DENSITY_ARGUMENT`,
`UXD_EDGE_ARGUMENT`, `UXD_SHADOW_ARGUMENT`, `UXD_PALETTE_ARGUMENT`,
`UXD_PALETTE_REFERENCE`, `UXD_PALETTE_SYNTAX`, `UXD_COLOR_ARGUMENT`,
`UXD_COLOR_REFERENCE`, `UXD_COLOR_SYNTAX`, `UXD_DIRECTIVE_DUPLICATE`.

Stability plan, phase 3 (1): the legacy language surface is removed (audit
decision DE-4, findings L6, L14, T9, T11, T14).

### Visual changes

None. The compiled CSS of the packaged base theme loses exactly one
declaration, `--font-code` (the un-namespaced variable the flat `typography`
family emitted; nothing read it), and every other custom property keeps its
name and value (`test/removed-language-surface.test.js`). A stylesheet that
still imported the legacy `theme/default-*` files defined every token twice;
it now defines each once, with the value the theme JSON gives it.

### Removed

One spelling per concept. Each removed spelling fails with a located `UXD_*`
error that names the replacement; none passes through to CSS.

| Removed | Instead | Error |
| --- | --- | --- |
| `@theme { … }` blocks (density-/radius-/border-/shadow-`<k>`, `surface-`/`button-`/`input-<role>` packs) and the "defaults < legacy < JSON" precedence | the theme JSON (`uxdsl.theme.json`): `densities`, `radii`, `borders`, `shadows`, `surfaces`, `buttons`, `inputs` | `UXD_THEME_BLOCK_REMOVED` |
| `rounded(k)` | `radius(k)` | `UXD_SYNTAX_REMOVED` |
| `elevation(k)` | `shadow(k)` | `UXD_SYNTAX_REMOVED` |
| `radius(full)` | `radius(pill)` (a theme may still define its own `radii.full`) | `UXD_SYNTAX_REMOVED` |
| `densities(a, b, c)` (undocumented; skipped reference integrity) | a Density token in the theme, `density(k)` | `UXD_SYNTAX_REMOVED` |
| `"space-1"`-style spacing keys and `UXD_SPACING_COLLISION` | the bare key, `"1"` | `UXD_SPACING_KEY` (with the key path) |
| quoted directive arguments, `@ds-typo("h1")` | `@ds-typo(h1)` | `UXD_TYPO_ARGUMENT` / `UXD_SURFACE_ARGUMENT` / `UXD_BUTTON_ARGUMENT` / `UXD_INPUT_ARGUMENT` |
| the flat `typography` theme family (`{ "font-code": … }`, emitted as `--font-code`), in `theme/base.json`, `UxdslTheme`, the schema and `KNOWN_THEME_FAMILIES` | `typography_details` for text roles, `fonts.families` for font stacks | `UXD_THEME_INVALID` at `typography` |
| `postcss-uxdsl/theme/default-{colors,palette,spacing}.css`, `default-{typography,densities,radii,shadows,borders,surfaces,buttons,inputs}.uxdsl`, `theme/theme-manifest.json`, and the `./theme/*` glob export | `postcss-uxdsl/theme/base.json` and `postcss-uxdsl/theme/base.contrast-exceptions.json`, now explicit exports; every built-in preset already reads the base JSON with no import | the import fails to resolve |
| `getDefaultTheme()` | `resolveTheme()` (a fresh effective theme) or `DEFAULT_THEME` (frozen) | — |
| `normalizeSpacingKey`, `normalizeSpacingDefinitions` (`postcss-uxdsl/language`) | nothing to normalize: keys are written once | — |
| `theme` in `LANGUAGE_COMPLETIONS.directives`; `rounded`/`elevation` in `LANGUAGE_COMPLETIONS.functions`, `KNOWN_CSS_FUNCTIONS` and `TOKEN_FUNCTIONS`; `full` in `RADIUS_KEYWORDS` | — | — |

New codes: `UXD_THEME_BLOCK_REMOVED`, `UXD_SYNTAX_REMOVED`, `UXD_TYPO_ARGUMENT`.
Removed code: `UXD_SPACING_COLLISION`.

The compiler reads one theme: the effective theme (`resolveTheme(override)`),
the same object `generateThemeCss` resolves — there is no per-file pack to
merge, so a token's value is the theme's, in every compilation, with nothing
leaking between builds.

Stability phase 1 (audit of 2026-09-29, `docs/audits/2026-09-29-auditoria-estabilidad.md`;
findings T2, T3, T4, R6 and L12 — one theme validator):

### Visual changes

None. The compiled CSS of the packaged base theme and of every theme that
already validated is byte-identical before and after this change
(`test/theme-validation-matrix.test.js` pins the accepted cases; the default
output's size is unchanged). What changes is what is *refused*: a theme that
used to compile with a literal `8`, `null` or `[object Object]` in a custom
property now fails instead.

- **One validator.** `validateTheme(theme, { references? })`
  (`postcss-uxdsl/ds-runtime`) is now the single answer to "is this theme
  valid?", and the PostCSS plugin (on the effective theme, before any engine
  runs), `generateThemeCss`, `applyTheme` and `uxdsl-cli` all call it. The
  audit found five different answers: the plugin, `generateThemeCss` and
  `applyTheme` emitted a numeric, `null` or object leaf literally
  (`--uxdsl__space__1: 8;`, `null;`, `[object Object]`), `applyTheme` coerced
  `breakpoints.md: "768"` and `fontWeight: 700` where the plugin refused them,
  and only the JSON Schema rejected any of it.
- **Rules.** Every leaf is a nonempty string, never coerced (`UXD_THEME_INVALID`
  with `.keyPath`: `spacing.1`, `palette.primary.main`, `breakpoints.md`, …);
  `fonts` is closed to `families`/`google` (`google`: a string array, no empty
  strings); `modes` is closed to `dark` and `modes.dark` to `palette`; a palette
  family is an object, never a single color string; role/family/breakpoint
  names match `^[a-z][a-z0-9-]*$` and token keys `^[a-z0-9][a-z0-9-]*$`
  (`H1`, `Brand`, `call_to_action` are refused — they used to compile to
  variables no directive could ever reference). A value cannot contain `;`,
  `{` or `}` and its parentheses must balance: `typography: { 'font-x': 'a; }
  .hack { color: blue' }` used to emit a `.hack` rule (audit T3).
- **Breakpoints, once.** The effective map is checked once as `UXD_BP_INVALID`
  (zero-width base, distinct, finite, non-negative). **Removed codes:**
  `UXD_TYPO_BP`, `UXD_EDGE_BP`, `UXD_SHADOW_BP`, `UXD_SURFACE_BP`,
  `UXD_BUTTON_BP`, `UXD_INPUT_BP`, `UXD_PRESET_BP` — the engines no longer
  restate the same rules under their own family. A theme value naming a
  breakpoint the map does not have (`radii: { 1: 'tablet(8px)' }`) is now that
  family's `_VALUE` error (`UXD_EDGE_VALUE`), which is what it is.
- **New warning code** `UXD_THEME_FAMILY` for an unknown top-level family. The
  PostCSS plugin now reports it through `result.warn` (it used to report
  nothing at all); the CLI prints it and `applyTheme` returns it, as before.
- **`applyTheme` never throws on a bad patch.** A patch that is not an object
  (an array, a string) is an ordinary `{ ok: false, error }` with
  `UXD_THEME_INVALID`, not an exception out of `resolveTheme`.
- **No normalization.** `validateTheme` returns a deep copy of its input,
  unchanged. `fonts.families` are emitted exactly as written by both paths —
  `Inter Tight, sans-serif` stays unquoted (valid CSS); the runtime used to
  quote it while the plugin did not (audit T4). Color-format hints and the
  "breakpoints are not ascending" warning are gone.
- **Removed:** `validateAndNormalizeTheme` (use `validateTheme`) and its dead
  `requireXsForResponsive` option.
- **Schema.** `schema/theme.schema.json` is regenerated from the validator's
  own patterns (`THEME_NAME_PATTERN`, `THEME_KEY_PATTERN`,
  `THEME_VALUE_PATTERN`, exported from `postcss-uxdsl/ds-runtime`): leaves
  are nonempty strings without `;`/`{`/`}`, names are lowercase, breakpoints
  are non-negative numbers, `fonts`/`modes` are closed. What a regex cannot
  say (balanced parentheses, a zero-width base, a dangling reference) the
  validator still checks.
- **New:** `renderThemeCss(effectiveTheme)` (`postcss-uxdsl/ds-runtime`), the
  pure, unvalidated theme stylesheet `generateThemeCss` returns after
  validating; for callers that already validated.

Stability phase 1, finding T1 (P0: build and runtime emitted different CSS for
the same theme) — one value grammar:

### Visual changes

None for the packaged base theme: its compiled custom properties are
byte-identical before and after (the base theme never used a token function
outside the preset families). Two things change for other themes, both from
wrong to right: a token function inside a Palette, Color, Spacing or
`fonts.families` value — `palette: { brand: { main: 'color(gray.300)' } }` —
used to reach `generateThemeCss`/`applyTheme`'s stylesheet as the literal
`color(gray.300)` (an invalid value the browser ignored) while the build
resolved it; and `radii`/`shadows`/`borders`/Surface/Button/Input values
that referenced another preset (`radii: { x: 'radius(2)' }`) had the same
split. Both paths now resolve every token function identically. The density
`:root` blocks the plugin emits are now formatted like every other generated
block (`:root { --a: b; --c: d; }` on one line, the way `generateThemeCss`
already wrote them) instead of PostCSS's default multi-line layout — a
formatting change (+2 bytes on the default output: 50,608 → 50,610 for a
one-rule entry, same 745 declarations), not a visual one. Through the CLI,
`compile()` and the adapters (which stringify with `postcss-scss`) every
generated block is now written on one line too. And the `@media` blocks the
compiler creates for an author's responsive declaration now carry the
author's own formatting: PostCSS infers the layout of a node created without
`raws` from the first formatted node in the tree, which used to be the
author's first rule and is now a generated block, so the cloned declarations
copy the source declaration's `raws` instead — `.a { gap: xs(1rem) md(2rem); }`
now clones `gap: 2rem` with the author's two-space indent rather than a
depth-computed four (`fixtures/parity/expected/vars-responsive.json` was
updated for exactly that whitespace).

- **One grammar, resolved by the engines.** `tokenValueToCss(value)`
  (`postcss-uxdsl/language`) is the one serializer for every theme value:
  literal CSS, the token functions `space/density/color/palette/radius/
  border/shadow` (plus `rounded`/`elevation`, the radius keywords, an alpha on
  `palette`/`color`), responsive expressions, and `var()` passed through.
  `foundations.ts` (Palette, Colors, Spacing, `modes.dark.palette`),
  `typography.ts` (`typography_details`, legacy `typography`,
  `fonts.families`), densities, the preset engine and the Surface/Button/
  Input engines all call it, so the PostCSS plugin and `generateThemeCss`
  produce the same block for the same value. `typography_details` fields may
  now reference any token, not only `space()`/`density()`.
- **The plugin rewrites the author's declarations only.** Every generated
  theme node is marked, and the `$var`, responsive and token passes skip it.
  The final pass that used to rewrite the generated `:root` blocks — the
  reason the two paths diverged — no longer touches them.
- **Parity test.** `test/build-runtime-parity.test.js`: for the packaged base
  theme, each of the playground's four themes (merged exactly as
  `themes.js` does) and a synthetic theme using every token function in every
  family, every top-level block of the plugin's theme CSS (with the author's
  rules removed) is byte-identical to a block of
  `generateThemeCss(resolveTheme(theme))`, and vice versa; plus the audit's
  twelve probe cases, an `applyTheme` check, and idempotency of the theme
  output through the compiler. Block order still differs between the two
  paths (the plugin appends most families after the author's rules); phase
  1's next step, one insertion point, makes the whole string identical.
- **Removed codes:** `UXD_TYPO_TOKEN` and the composed `UXD_EDGE_ALPHA`,
  `UXD_SHADOW_ALPHA`, `UXD_SURFACE_ALPHA`, `UXD_BUTTON_ALPHA`,
  `UXD_INPUT_ALPHA`, `UXD_PRESET_ALPHA`. A bad alpha is `UXD_TOKEN_ALPHA` and
  a malformed key `UXD_TOKEN_KEY`, whichever family the value belongs to.
- **Deprecated:** `presetValueToCss` and `spacingValueToCss` (both now call
  `tokenValueToCss`); `RADIUS_KEYWORDS` and `normalizeTokenKey` move to
  `language.ts` and stay re-exported from `edges`/`preset-engine`.
- **`fonts.families` quoting** is the same on both paths: as written (the
  runtime used to add quotes around a multi-word primary family).

Stability phase 1, finding T6 (`tone()` instead of a regex over a magic
literal) and T5 (the base theme wrote compiled variable names):

### Visual changes

None. `theme/base.json` is rewritten — its 17 hand-written
`var(--uxdsl__button__tone-X, var(--uxdsl__palette__primary-X))` /
`var(--uxdsl__input__tone-X, …)` chains become `tone(X)`, and its palette
aliases (`surface.paper`, `surface.subtle`, `text.*`, `divider.main`,
`action.disabled`) become `palette(surface.light)`-style references instead of
`var(--uxdsl__palette__…)` — and the compiled CSS is byte-identical before and
after: `generateThemeCss` of the base theme, the plugin's default output and
the playground's rebuilt `src/app/uxdsl.css` all compare equal (`cmp`, and
`test/tone-function.test.js` compiles the former spelling as an override and
asserts equality on both paths).

- **New value function `tone(main|dark|contrast)`**, valid inside
  `buttons`/`inputs` theme values only. In the role's own variable it compiles
  to the fallback chain the components already consume
  (`var(--uxdsl__button__tone-dark, var(--uxdsl__palette__primary-dark))`); in
  the per-tone variant to that family's own variant
  (`var(--uxdsl__palette__success-dark)`). Anywhere else — a Surface, Palette
  or Typography value, an author's declaration — it is `UXD_TONE_CONTEXT`; an
  unknown variant is `UXD_BUTTON_TONE`/`UXD_INPUT_TONE`.
- **Why:** the substitution was a regex that matched only that exact literal,
  so `states.hover.bg: 'palette(primary.dark)'` never varied by tone and the
  only way to get tone-following state colors was to know the compiled
  variable names. An explicit Palette reference keeps its configured meaning.
- **Deprecated:** the literal chain is still substituted for one release and
  will stop being recognised in the next minor; write `tone(…)`. The generated
  legacy packs (`default-buttons.uxdsl`, `default-inputs.uxdsl`) now say
  `tone(…)` too, and a `@theme` pack may use it.
- `uxdsl theme` prints the effective theme JSON, so its output now shows
  `tone(dark)` and `palette(surface.light)` where it showed the compiled
  names (1,104 bytes shorter for the base theme); the CSS it compiles to is
  unchanged.

Stability phase 1, finding T8 (a Button/Input per-tone variant only when the
tone changes the value):

### Visual changes

None: every compiled reference to a per-tone variable already carries the
role's own variable as its `var()` fallback (`var(--uxdsl__button__contained-
tone-success-hover-bg, var(--uxdsl__button__contained-hover-bg))`), so a
variant that is not emitted resolves to exactly the value the identical copy
used to carry. `checkThemeContrast` on the base theme reports the same 123
failures (47 for Buttons) as before, with nothing unresolved.

- **Emission.** `compileButtonRules`/`compileInputRules` emit
  `--uxdsl__<family>__<role>-tone-<palette family>-<state>-<key>` only when
  substituting the tone changes the value — that is, when the value says
  `tone(…)` (or the deprecated literal). A value that names a family
  explicitly (`palette(error.main)`), a literal (`0.6`) or a token (`shadow(2)`)
  gets no per-tone copy. The default output (one rule, `includeTheme: true`)
  goes from **50,610 to 37,992 bytes (−25%)**, from **745 to 591
  declarations** and from 617 to 463 distinct names; 154 of the 341 per-tone
  variants were identical copies (`…-tone-<family>-disabled-opacity: 0.6`
  eleven times over), 187 genuinely differ and remain. `generateThemeCss`
  shows the same figures (50,594 → 37,976 bytes).
- **`applyTheme`'s structural gate** no longer counts per-tone variants among
  the defined properties: a patch that makes a value tone-independent (its
  variants disappear) is a value change, not a rebuild.
- `inspectButtonTheme`/`inspectInputTheme` return only the variants that are
  emitted; resolve a component's reference through its fallback, as the
  contrast gate does.

Stability phase 1, finding T10 (the theme is inserted at one place):

### Visual changes

None for a stylesheet that does not itself redeclare a theme variable. One
for a stylesheet that does: an author's own `:root { --uxdsl__palette__primary-main:
… }` (or any other `--uxdsl__…` declaration in `:root`) now **applies** — it
follows the theme's declaration of the same name in the compiled output and
wins the cascade. Until now only the theme's `@import`s and the density block
were placed after the author's prelude; every other family was appended
*after* the author's rules, so such an override silently lost to the theme.
If a project relied on the theme winning over its own `:root` (an override
left in place because it "did nothing"), that override now takes effect.

- **One insertion point.** The whole generated theme is one string —
  `renderThemeCss`, the exact bytes `generateThemeCss` returns for the same
  effective theme with the compilation's legacy `@theme` packs merged in —
  parsed once and inserted after the author's prelude (`@charset`, leading
  comments, body-less `@layer` statements, `@import`s) and before the
  author's rules; the theme's Google Fonts `@import`s still go right after
  `@charset`/comments, ahead of the author's imports (MIG-B7-14). Every
  generated block is on one line, and the order is `generateThemeCss`'s:
  foundations, typography, edges, shadows, surfaces, buttons, inputs,
  densities. The density block, which used to lead the output, now closes
  the run.
- **Parity, byte for byte.** `test/build-runtime-parity.test.js` now asserts
  the plugin's theme CSS (theme-only entry, or an entry with the author's
  rules removed) equals `generateThemeCss(resolveTheme(theme))` as one
  string, for the packaged base theme, the playground's four themes and a
  synthetic theme; `test/theme-insertion.test.js` pins the placement and the
  author-override case. The `includeTheme: false` reference check validates
  against the same rendered string.
- `uxdsl-core`, the CLI and the adapters produce the same order (they run
  this plugin); the playground's compiled `src/app/uxdsl.css` was rebuilt.

Stability phase 1 (cascading reference errors; no visual change — messages
only):

- **One line per missing token.** `ReferenceIntegrityError.message` groups
  `UXD_REFERENCE_MISSING` issues by the missing token: `--uxdsl__color__brand-500
  has no definition … Referenced by 14 definitions: color (src/app.uxdsl:2:3),
  --uxdsl__palette__primary-main, … and 9 more.` — an author's declaration
  first with its position, then the theme's, capped at five. A token with one
  consumer keeps the full-chain message it always had; cycles stay one per
  issue; `issues`, `references.onWarning` and warn mode stay one per consumer.
  `formatReferenceIssues(issues, limit?)` is exported next to
  `formatReferenceIssue`.
- **The hint never suggests the missing name itself.** A token defined only
  in another scope (a dark-mode palette entry with no light-mode counterpart)
  came back as `Did you mean "neutral-dark"?` for `neutral-dark`.
- The captured `/docs/diagnostics` output for the dangling-theme-value case
  now shows the grouped line.

Stability phase 1 (removed plugin options; decisions DE-4 and DE-10, finding
L11):

### Visual changes

None for a project that configures breakpoints in its theme. A project that
passed the plugin a `breakpoints` option that **differed** from its theme's map
now compiles against the theme's thresholds: move those values to the theme's
`breakpoints` family.

- **Removed:** the plugin options `breakpoints` (as an object, an array of
  pairs or an array of `{ name, min }`), `themeVar`, `spaceVar` and `colorVar`;
  the type alias `UxDslOptions` (use `UxdslOptions`); the type
  `UxdslBreakpointSpec`. The plugin's options are
  `{ theme, includeTheme, references, discoverTheme, configRoot }`.
- **Why.** `breakpoints` replaced the theme's map wholesale — `{ a: 0, b: 500 }`
  next to the base theme failed as `UXD_EDGE_BP: xs` — and was one of three
  places a threshold could come from; the theme's `breakpoints` family is now
  the only one, validated once (`UXD_BP_INVALID`). The three callbacks let a
  caller rename the `--uxdsl__<family>__<key>` variables that reference
  integrity, `applyTheme`, the contrast gate and the build/runtime parity all
  rely on.
- **Not a throw.** A JavaScript caller that still passes one gets a
  `UXD_OPTION_REMOVED` warning (`result.warn`) and the option is ignored. The
  CLI, `uxdsl-core` and the adapters forwarded `breakpoints` until their own
  phase stops doing so, so their builds keep working unchanged; a build
  config's `breakpoints` key is typed `@deprecated` and has no effect.
- `presetValueToCss` loses its third (`serializers`) parameter and
  `tokenValueToCss`/`surfaceValueToCss` take none; they existed only for those
  callbacks.

Stability plan, phase 2 (1): one runtime API.

### Removed

The per-token runtime is gone. `postcss-uxdsl/ds-runtime`'s browser API is
now exactly `applyTheme`, `getAppliedTheme`, `resetTheme`, `subscribeTheme`,
`loadPersistedTheme({ key })`, `DEFAULT_THEME_STYLE_ID`,
`DEFAULT_THEME_STORAGE_KEY` and their types. Why: the old setters wrote inline
custom properties on `<html>` and held module-level singletons, while
`applyTheme` writes one `<style>` per document — and an inline declaration beats
any stylesheet, so a page that had called `updatePalette` could then call
`applyTheme`, get `ok: true`, and see nothing change. Two state models for one
theme is one too many. Every removed call is one `applyTheme` patch:

| Removed | Use instead |
| --- | --- |
| `updatePalette('primary.main', v)`, `applyPalette({...})` | `applyTheme({ palette: { primary: { main: v } } })` |
| `updateColor('gray.300', v)`, `applyColors({...})` | `applyTheme({ colors: { gray: { 300: v } } })` |
| `updateSpacing(4, v)`, `applySpacing({...})` | `applyTheme({ spacing: { 4: v } })` |
| `getPalette(t)`, `getColor(t)`, `getSpacing(t)` | `getAppliedTheme()` for the override; `getComputedStyle(el).getPropertyValue('--uxdsl__palette__primary-main')` for the computed value |
| `resetPalette()`, `resetColors()`, `resetSpacing()` | `resetTheme()` (restores the override the project initialized with) |
| `loadPersisted()`, `loadPersistedColors()`, `loadPersistedSpacing()`, `loadPersistedBreakpoints()` | `loadPersistedTheme({ key })` |
| `subscribe(listener)` | `subscribeTheme(listener)` — notified with the applied override after each success |
| `link(alias, source)`, `unlink(...)` | none: express the dependency in the theme (`palette.primary.main: "var(--uxdsl__color__blue-700)"`) |
| `updateBreakpoint('md', 900)`, `applyBreakpoints`, `getBreakpoints`, `resetBreakpoints`, the `breakpoints` object | none: a threshold is compiled into every component's media queries. `applyTheme({ breakpoints: { md: 900 } })` is refused with `UXD_THEME_STRUCTURE`; edit the theme file and rebuild. For inspection at a width, `inspectResponsiveValue` (`postcss-uxdsl/language`) |
| the `spacing` and `colors` objects, the default export (`import runtime from 'postcss-uxdsl/ds-runtime'`) | named imports of the API above |
| `LEGACY_STORAGE_KEYS`, `loadPersistedTheme({ migrateLegacy })` | none: the four pre-beta.6 keys (`uxdsl:palette`, `uxdsl:colors`, `uxdsl:spacing`, `uxdsl:breakpoints`) are no longer read, converted or removed. `loadPersistedTheme` reads its one key and nothing else |
| `__resetThemeStateForTests` (public barrel) | still exists on the internal `ds-runtime/apply-theme` module for this package's own tests; it was never part of the API |

- **Removed (uxdsl-core, CLI):** compiled output no longer ends with the
  `/*@uxdsl-bp {…}*/` comment and the `#uxdsl-bp-meta { --bp: '…'; display:
  none; }` rule. They existed so the removed breakpoint rewriter could read the
  thresholds back from the CSSOM, and they named thresholds a theme could
  override anyway (`compile({ source }, { theme: { breakpoints: { md: 800 } } })`
  emitted `@media (min-width: 800px)` while the marker said 768). A theme
  entry now ends with its last real rule; a component entry (`includeTheme:
  false`) is unchanged. The CLI's CSS-Modules guard accordingly reports
  "this entry would emit :root" (no longer ":root and #uxdsl-bp-meta").
- `DEFAULT_BREAKPOINTS` is still exported from `postcss-uxdsl/ds-runtime` and
  `postcss-uxdsl/language`: it is data, not the rewriter.
- **Playground:** the breakpoints demo no longer edits thresholds (the runtime
  never could, honestly); it simulates a width with `inspectResponsiveValue`.
  The palette, colors and spacing editors write the theme JSON only, which
  `ThemeContext` applies through `applyTheme`; nothing writes inline styles on
  `<html>` any more, so `ThemeContext` no longer has to clear them.

Stability plan, phase 2 (2): two files, two jobs — the build config and the theme file.

### Removed

Seven ways to hand over a theme, three build-config names, two theme-file
export shapes, `references` in two places and `breakpoints` in three (audit
I8, DE-10) are now one of each:

| Removed | Use instead |
| --- | --- |
| `uxdsl.config.json` as a build config (discovered, or named with `--config`) | `uxdsl.config.cjs` or `uxdsl.config.js`. JSON is for the theme: `uxdsl.theme.json` |
| `uxdsl.theme.config.json` as a theme-file name | `uxdsl.theme.json` (the other names, `uxdsl.theme.config.js`/`.cjs`, are unchanged) |
| the `{ theme, references }` export of a theme file; `normalizeThemeExport` (`postcss-uxdsl/config`) | the theme file exports the theme itself; `references` goes in the build config or the plugin/adapter option. The wrapper is refused with an error naming both homes, not read as a theme with two unknown families |
| `theme:` inline in the build config | the theme file next to the config |
| `themeFile:` in the build config | the theme file is discovered by name next to the config; there is no pointer to it |
| `breakpoints:` in the build config; the `breakpoints` option of `uxdsl-core`'s `compile()`, `vite-plugin-uxdsl` and `uxdsl-webpack-loader` | `breakpoints` in the theme (file or `theme` option), the one source every integration reads. The CLI, `compile()` and both adapters no longer forward a separate value to the plugin |
| `output:` as an alias of `outFile` (top level and inside `builds[]`), and the `UxdslOutTarget` type | `outFile` |
| `require('uxdsl-core')` as a callable (`processUxdsl(source, { fileId, … })` → `Promise<string>`) | `compile({ entry } \| { source, from }, config)` — the module now exports `compile` only |
| `vite-plugin-uxdsl`'s `scss` / `scssLoadPaths` options (the Sass pre-pass) | none: `$var`, `@each`, `@mixin` and `@if` are handled by the shared pipeline; a `.uxdsl` file is not valid SCSS, so a Sass pass over it was a second compiler with no parity guarantee |

Each removed build-config key is a hard error at load time naming its new
home (`"theme" is not a build-config key any more — put the theme in a theme
file next to this config …`), never a silently ignored key. The types follow:
`UxdslConfigShared` lost `theme`, `themeFile` and `breakpoints`; `UxdslBuild`
is `{ entry, outFile, includeTheme? }`. The playground's own `uxdsl.config.cjs`
moved its theme into `uxdsl.theme.config.cjs` accordingly.

Stability plan, phase 2 (3): CLI hygiene (`uxdsl-cli`; audit I3, I5, I10, I11).

### Removed

| Removed | Use instead |
| --- | --- |
| the `watch` command | `uxdsl build --watch` (it was an alias of it). `uxdsl watch` now fails with that one line |
| `theme --strict` and the bare `--strict-theme` / `--strict-theme=true` / `strictTheme: true` | `--strict-theme=<family,...>` on `build` and `theme` alike, or `strictTheme: ['palette', …]`. A scope is required: the unscoped check treated every partial override — the theme model itself — as incomplete, so it flagged the documented usage and had no correct use. The bare flag is refused with the scoped form spelled out; `--strict-theme=false` points at `--no-strict-theme`, which still turns a config's `strictTheme` off for one run |
| the `sourceMap` config key | `sourcemap`, spelled like the `--sourcemap` flag. `sourceMap` is rejected with the spelling |
| `theme --entry` / `theme --out` | nothing: `theme` reads a theme, not an entry. It runs from a theme file alone, with no build config, and prints the same unknown-family warning `build` prints (on stderr; stdout stays one JSON document) |
| `$schema` as a `theme --diff` row | nothing: `$schema` (any `$`-prefixed key) is editor metadata, not a family, and `--strict-theme` never counts it |
| bare `uxdsl` compiling silently; a flag with no command (`uxdsl --entry a --out b`) compiling | bare `uxdsl` prints the help and exits 0; a flag with no command is an error pointing at `uxdsl build …` |
| the one-page help | `uxdsl --help` (commands and global flags) and `uxdsl <command> --help` (that command's options only) |

### Added

- `uxdsl --version` (`-v`): the versions of `uxdsl-cli` and the `postcss-uxdsl` / `uxdsl-core` it resolved.
- An unknown command is one line with a hint (`did you mean "uxdsl build"?`, or the command that replaced it), not the whole help.
- `init` scaffolds `src/styles.uxdsl` — the file the user edits — and the generated `src/uxdsl-entry.uxdsl` imports it, so `generate-entry` rewriting the entry never discards hand-written styles. "Next steps" prints exactly one import path.
- `init` for Next.js writes a `postcss.config.js` that names Next's own default plugins (`next/dist/compiled/postcss-flexbugs-fixes`, `next/dist/compiled/postcss-preset-env` with Next's options: `autoprefixer: { flexbox: 'no-2009' }`, `stage: 3`, `custom-properties: false`) ahead of `postcss-uxdsl`. A custom `postcss.config.js` replaces Next's defaults, so the previous file silently switched autoprefixing off (`user-select: none` lost its `-webkit-` prefix after `init`).
- The `uxdsl-cli` README now describes the surface as it is — commands and flags tables, two files two jobs, watch, strict theme, source maps, diagnostics, editor support — and no longer carries per-release history.

FEAT-009, MIG-B7-14 (every `@import` now precedes every other rule):

### Visual changes

Two things happen in a browser that did not happen with `0.5.0-beta.6`, both
because a stylesheet's `@import` is now where CSS requires it to be:

- **Inter is requested from Google Fonts and used.** The default theme sets
  `fonts.google`, so every stylesheet compiled with `includeTheme: true` (the
  default) carries a `@import url('https://fonts.googleapis.com/…')`. In beta.6
  that line sat behind a `:root` block, where a browser silently discards it:
  the font was never requested and text rendered in whatever `Inter, sans-serif`
  resolved to on the visitor's machine. Now it is requested, so **typography can
  visibly change** for anyone without Inter installed, and **visitors' browsers
  start making a request to `fonts.googleapis.com`** that they were not making
  before — which matters for privacy notices and for a strict
  Content-Security-Policy (`style-src`/`font-src`). To keep the previous
  behavior, opt out in the theme: `fonts: { google: [] }`.
- **An `@import` you wrote yourself now applies.** With `includeTheme: true`, an
  `@import url(…)` at the top of your own source was pushed behind the same
  `:root` and discarded too. It is honored now, so a stylesheet you imported
  and never saw take effect will start to.

- **Fixed:** in beta.6, the CSS the CLI, `compile()`, Vite and Webpack produce
  put the density `:root` block above everything — above the theme's
  `fonts.google` `@import` and above any `@import` or `@charset` the author
  wrote — and CSS only honors an `@import` that precedes every other rule (and
  `@charset` only as the very first thing). Only `generateThemeCss`, the
  runtime/SSR path, had it right. Theme emission used to `prepend` its own
  nodes; it now inserts them *after* the author's leading `@charset`, body-less
  `@layer` statements, `@import`s and comments, so the theme's imports come
  first (after `@charset`), then yours in their written order, then the `:root`.
- **Why insert instead of hoisting the imports up:** moving the author's nodes
  is not safe. `@layer y, x; @import url(a) layer(x);` hoisted the other way
  would name layer `x` before the statement that orders it after `y`, and
  silently reverse the cascade. Nothing the author wrote is reordered.
- The URL tests added with MIG-B6-29 phase 4 compared the emitted `@import` by
  regex and never looked at where it sat; the new tests assert on the position
  of the parsed node, in `postcss-uxdsl` and through `uxdsl-core`'s `compile()`,
  and a Chrome check (`fixtures/mig02-nextjs-cssmodules/browser-import-order.js`)
  asserts the browser actually issues the request — with a control that loads the
  beta.6 ordering and confirms the browser ignores it.

FEAT-009, MIG-B7-01 (Input placeholder follows the requested tone):

### Visual changes

- Any `@ds-input(<role> <tone>)` already in use with an explicit tone and a
  `contained` role: the `::placeholder` color changes from the fixed
  `palette(neutral.dark)` gray to that tone's own `contrast` color — the same
  color already used for that role's typed text and border, so a gray that
  could turn illegible against a saturated tone-colored background now stays
  readable. `outlined` and `underline` are unchanged (their background never
  tints, so the gray placeholder already read fine there), and any Input used
  without an explicit tone is unchanged in all three roles.

FEAT-009, MIG-B7-01 (continued — diagnosis and scope):

- **Fix:** closes finding (1) from MIG-B6-29 phase 3
  (`inputs.*.base.placeholder` never tone-substituted). The ficha's own
  written diagnosis undercounted the problem — 3 known failures
  (`warning`+`contained` only) — and proposed a JSON-only fix: rewrite
  `placeholder`'s literal value in `theme/base.json` to reuse the
  `tone-main, primary-main` fallback pattern Button's own states already use.
  Re-verified against the real contrast gate before writing that JSON: the
  true count was 42 failures across 3 causal groups, and the proposed pattern
  reuse has **zero effect** — `compileRules`'s regex substitution only
  matches a fallback whose literal text is exactly `palette__primary-
  <variant>`, so any other literal fallback (including `neutral-dark`) is
  never substituted, tone or no tone. Implemented instead as a TypeScript
  override in `control-engine.ts`'s `declarations()` — not a `theme/base.json`
  change — reusing the same `background === 'transparent'` signal
  `surfaceDeclarations` already computes to tell `contained` (background
  tints) apart from `outlined`/`flat` (it does not), and substituting the
  tone's `contrast` variant (matching that role's own already-tinted text),
  not `main` (which would match the background and make the placeholder
  invisible). Scoped to `contained` only: `outlined`/`underline` never had a
  tonalized failure to begin with, and applying the same substitution there
  would introduce new invisible-placeholder failures for tones whose
  `contrast` is white against those roles' always-white/transparent
  background. `compileRules`'s own pattern-substitution mechanism is
  unchanged — Button's own states and Input's own `caret` still rely on it
  (regression-tested: Button's 47 pre-existing contrast failures are
  unchanged in count and in exact signature). Net effect on the full theme:
  156 → 123 total contrast failures (counted with the shipped
  `theme/base.contrast-exceptions.json` applied, as `uxdsl theme --contrast`
  does; 157 → 124 without it), exactly the 33 tonalized `contained`
  placeholder failures resolved, zero new failures introduced.
- **Not fixed, by design — a fourth finding, distinct from MIG-B6-29's three:**
  `palette(neutral.dark)`, the untoned placeholder default shared by all
  three Input roles, is not dark-mode-aware enough against dark mode's own
  background — 9 failures (3 roles × base/focus/invalid), present before and
  after this fix, all `tone: null`. Out of scope here: this story closes the
  *tonalized* gap only; the untoned gap is a plain color choice, not a
  tone-substitution mechanism gap. Recommended follow-up: review
  `neutral.dark` for dark mode the way MIG-B6-29 phase 3 reviewed other
  colors.

FEAT-009, MIG-B7-12 (editor support for consuming apps; no visual change):

- **Changed (CLI):** the `uxdsl.config.cjs` that `uxdsl init` writes (plain,
  `--multi`, Next.js and Vite alike) is now typed: `// @ts-check` plus a JSDoc
  `@type {import('postcss-uxdsl/config').UxdslConfig}` on a `const`, exported
  with `module.exports = config`. The exported object is the same as before, so
  the compiled CSS and the build log are byte-identical (tested per branch). It
  is type-only: no `require('postcss-uxdsl/config')`, because under pnpm's strict
  `node_modules` a project that installed only `uxdsl-cli` cannot resolve it
  from its root, and that `require` failed the build. An existing config is
  never touched.
- **Changed (CLI):** `init`'s "Next steps" end with where to find editor
  support. `init` still writes no theme file and no `.vscode/`: a
  `uxdsl.theme.json` holding only `$schema` compiles to identical CSS but adds
  `[uxdsl] Theme config detected` to every build.
- **Docs:** the form previously documented for a hand-written config —
  `/** @type {…} */` directly above `module.exports = defineConfig({…})` — works
  because of `defineConfig`; the `@type` in that position checks nothing on its
  own, and without `// @ts-check` (or `checkJs`) an editor reports nothing at
  all. The uxdsl-cli README has a new "Editor support" section.

FEAT-009, MIG-B7-15 (upgrade without surprises; no visual change):

- **New:** the agent guide ships in this package, at `docs/agent-guide.md` — a
  copy of the repository's `AGENTS.md` generated by
  `scripts/generate-agent-guide.js` (`npm test` fails if it drifts), so a
  project can point its agents at
  `node_modules/postcss-uxdsl/docs/agent-guide.md` and get the guide for the
  version it has installed instead of a copy that ages. The packed tarball
  grows from 149.2 KB to 165.0 KB (`npm run verify:pack-budget`; budget 250 KB).
- **Changed (CLI):** `[uxdsl] unchanged <file>` now says what it means:
  `[uxdsl] unchanged <file> (compiled output identical to the file on disk; not
  rewritten)`. Text only; when a file is or is not written is unchanged. A
  script matching the old line exactly needs the new suffix.
- **Docs:** "Before you upgrade" in the uxdsl-cli README and "Antes de
  actualizar" at the top of `docs/migration.md`: snapshot `uxdsl theme` before
  and after upgrading and `diff` them, since `theme --diff` and `--strict` only
  see families the project declared — measured from beta.5 to beta.6 — plus
  what that comparison cannot see (compiler changes: read `Visual changes`
  here) and how to retire local patches that a release made unnecessary.

## 0.5.0-beta.8 — 2026-10-08

The last release of the five former packages, each at `0.5.0-beta.8`:
`postcss-uxdsl`, `uxdsl-core`, `uxdsl-cli`, `vite-plugin-uxdsl` and
`uxdsl-webpack-loader`. Built from `0446d7c`, it contains FEAT-009's beta.7
stories and none of the stability work; their entries are in the section
above, marked "FEAT-009, MIG-B7-…":

- the Google Fonts `@import` placed before every other rule (MIG-B7-14);
- the typed `uxdsl.config.cjs` that `uxdsl init` writes (MIG-B7-12);
- the upgrade flow, `uxdsl theme --diff` (MIG-B7-15);
- the agent guide packaged at `node_modules/postcss-uxdsl/docs/agent-guide.md`;
- the Input `placeholder` following the requested tone on `contained`
  (MIG-B7-01).

Record: `docs/releases/0.5.0-beta.8.md`.

## 0.5.0-beta.6 — 2026-09-23

FEAT-008, MIG-B6-16 (partial overrides, made explicit):

- **New (CLI):** `uxdsl theme --diff` now prints a one-line summary on
  **stderr** for every entry that mixes your values with the base theme's —
  `[uxdsl] palette.primary mixes your values (main) with base values (light,
  dark, contrast)`. stdout is unchanged, still a clean JSON document, because
  scripts already parse it. Merging key by key stays the design; what changes
  is that it stops being invisible.
- **New (CLI):** `uxdsl theme --contrast` runs the WCAG check over the
  effective theme and prints the full report as JSON on stdout, exiting 1 if
  any pair fails. It loads the exceptions shipped with the base theme, which
  match on resolved colors — so overriding one of those colors stops
  inheriting its exception and reports it as stale. Not part of `build`, and
  refused in combination with `--diff` or `--strict`, since each prints its
  own document on stdout.
- Note: the packaged base theme does not pass its own gate yet. Those
  failures are real and disclosed (MIG-B6-29), not a configuration problem.

FEAT-008, MIG-B6-30 (phase 2/4: migrating off the four legacy storage keys):

- **New:** the first `loadPersistedTheme()` that finds nothing under the
  managed key converts `uxdsl:palette`, `uxdsl:colors`, `uxdsl:spacing` and
  `uxdsl:breakpoints` into one theme override, applies it through the same
  validation and structural check as any other patch, writes the managed key,
  **reads it back**, and only then removes the old keys. A refused patch, a
  blocked write, or a write a private-mode/full store silently drops leaves all
  four legacy keys exactly as they were — a failure can never cost the user
  both copies. `{ migrateLegacy: false }` opts out.
- Undoing the old key format is resolved against the family names the theme
  declares, longest match first, rather than by splitting on a hyphen:
  `primary-dark-hover` is `primary` + `dark-hover` while `brand-accent-main`
  is `brand-accent` + `main`, and the string alone cannot tell them apart. A
  token matching no declared family is reported in `warnings` and skipped, not
  filed under an invented one.
- A valid managed key wins outright and is never merged with the legacy keys.
  A *corrupt* managed key is an error, not a silent fall back to whatever the
  old keys contain — which would replace the user's theme with a different one
  and call it success.

FEAT-008, MIG-B6-30 (phase 1/4: the JSON theme applied at run time):

- **New:** `applyTheme`, `getAppliedTheme`, `resetTheme`, `loadPersistedTheme`
  and `subscribeTheme` on `postcss-uxdsl/ds-runtime`. The same theme JSON a
  build compiles can now be applied in the browser, synchronously: on
  `ok: true` the stylesheet and the reported state already agree, on
  `ok: false` nothing changed at all. State is per document (a WeakMap keyed
  by it), not a module singleton, so an iframe or a second document gets its
  own managed `<style>` and its own applied override.
- **New:** a structural gate. A patch that changes *which declarations a
  directive would emit* — a `typography_details` field added or removed, a
  state such as `focusvisible` introduced, the Surface a Button composes from
  changed, an existing breakpoint threshold moved, a palette family losing
  `main`/`dark`/`contrast` — is rejected with `UXD_THEME_STRUCTURE`, naming
  every change and saying to rebuild, because compiled component rules keep
  their old shape. Value changes, responsive expressions over the same
  thresholds, dark-mode colors and new tokens apply normally. The distinction
  is derived from the engines the compiler emits with, not from a second list.
- **Fixed:** `validateAndNormalizeTheme` mutated the theme it was given. Its
  "work on a copy" step was `deepMergeTheme({}, input)`, which shares every
  nested object by reference (only arrays are copied), so normalization wrote
  into the caller's object — invisible with a freshly parsed JSON literal, and
  a hard `TypeError` as soon as the input shared a sub-object with the packaged
  deep-frozen base. That made `validateAndNormalizeTheme(resolveTheme(x))`,
  the documented composition, throw outright. It now deep-copies
  (`cloneThemeValue`, also exported) and leaves the input untouched.

FEAT-008, MIG-B6-27 (exported types, `defineConfig`, generated theme schema):

- **New:** the public type surface is exported from the package root —
  `UxdslTheme`, `UxdslThemeOverride`, `UxdslOptions`, `UxdslConfig`,
  `UxdslBuild` and the field/state unions they are built from. `theme` is no
  longer `Record<string, any>`. `UxDslOptions` remains as a deprecated alias
  of `UxdslOptions`, unchanged in meaning.
- **New:** `defineConfig` from `postcss-uxdsl/config`, an identity function
  that type-checks a `uxdsl.config.cjs` export. It is intentionally not
  generic — `defineConfig<T extends UxdslConfig>` infers `T` from the literal
  including its extra keys, so it would accept the very typo it exists to
  catch. Works with JSDoc alone, no TypeScript needed in the project.
- **New:** `schema/theme.schema.json`, shipped with the package and exported
  as `postcss-uxdsl/schema/theme.schema.json`, for `"$schema"` in a
  `uxdsl.theme.json`. Generated by `scripts/generate-language-artifacts.js`
  from `KNOWN_THEME_FAMILIES`, `TYPOGRAPHY_PROPERTIES` and the Surface,
  Button and Input field/state maps, so it cannot drift from what the
  compiler accepts; `--check` fails on a hand-edited copy.
- **Fixed:** a theme declaring `"$schema"` — the documented way to get editor
  completion — was reported by `validateAndNormalizeTheme` as an unknown
  family that "will not be compiled into any CSS", which argued against the
  line the README tells you to add. It is metadata and is now recognized as
  such (`THEME_SCHEMA_KEY`), while a real typo like `palete` still warns.
- **Fixed:** `exports` listed the `types` condition *after* `require`/`import`
  for `.`, `./ds-runtime` and `./config`. Conditions match in order, so the
  types entry was never reached under `node16`/`nodenext` resolution; it now
  comes first everywhere.
- `BUTTON_PROPERTIES`, `BUTTON_STATES`, `INPUT_PROPERTIES` and `INPUT_STATES`
  lost their `Record<string, …>` annotations so their keys are literal types.
  Same values, same runtime behavior; the public unions derive from them.

FEAT-008, MIG-B6-25 (reference validation in near-linear time):

- **Fixed:** strict reference validation — on by default, and one of the
  reasons to use UXDSL at all — grew quadratically with the size of the
  stylesheet, which made watch mode unusable on a large module. It is now
  near-linear. Same inputs, same issues, same order; only the time changes.

  Measured with `npm run bench:references` on an Apple M1 Pro (Node
  v20.19.0, macOS 25.2.0, median of 3 samples after a warmup), compiling
  the same synthetic module with `includeTheme: true`:

  | Líneas | Antes | Después | Sin validación |
  | --- | --- | --- | --- |
  | 3.000 | 813 ms | 119 ms | 75 ms |
  | 6.000 | 1.867 ms | 204 ms | 142 ms |
  | 12.000 | 11.813 ms | 410 ms | 291 ms |
  | 24.000 | 63.308 ms | 786 ms | 565 ms |

  Doubling the input used to multiply the time by up to 6.3x; it now costs
  about 1.9x, the same curve the compilation follows with validation
  switched off entirely — validation is no longer the dominant term.

- **No behavior change.** Every issue's code, message, chain, consumer,
  source, line, column, dedup and ordering is unchanged. The previous
  implementation is kept, compiled and frozen, as a test fixture, and
  `test/reference-integrity-equivalence.test.js` runs both over the same
  inputs — the repository's own `.uxdsl` entries, media/mode scopes,
  shared cycles, nested fallbacks, `!important`, external providers,
  successive compilations with different themes — and requires identical
  output. Its digest is pinned so the fixture cannot be regenerated to make
  a disagreement disappear.
- `test/performance/reference-performance.test.js` keeps the quadratic term
  from coming back, asserting a growth *ratio* (≤ 2.5x per doubling) rather
  than a millisecond budget that would only describe one machine. It runs in
  its own `--test-concurrency=1` pass after the rest of the suite: measured
  inside `node --test`'s parallel file pool it was timing the scheduler, not
  the algorithm.

FEAT-008, MIG-B6-21 (source maps through PostCSS):

- **New:** `compile()` (`uxdsl-core`) implements `sourceMap: false | 'inline'
  | 'external'`, returning the map as a JSON string in `map`. `'external'`
  leaves the CSS untouched so the writer can add the `sourceMappingURL`
  comment; `'inline'` appends a base64 data URI last in the file. `false`
  (the default) is **byte-identical** to omitting the option. An
  unrecognised value throws instead of silently emitting nothing.
- **New (CLI):** `--sourcemap`, `--sourcemap=inline`, `--no-sourcemap`, and
  `sourceMap` in `uxdsl.config.cjs`, with flag > config > off precedence.
  `external` writes `<outFile>.map` and annotates the CSS; the build log
  reports CSS and map bytes separately. Switching an output away from
  `external` retires that output's own map, and never a foreign file
  sitting at the same path. A multi-entry build that fails still writes
  nothing at all.
- **Mapped positions**, each asserted with a real `SourceMapConsumer`
  lookup rather than a "a map exists" check: a plain declaration maps to
  its own line; a declaration rewritten from `density()` maps to the
  original declaration; the declarations a `@ds-button` expands into map to
  the directive's own line; and a declaration from an `@import`-ed partial
  maps to that partial, with its own line.
- **Theme-generated globals no longer invent source files.** The `:root`
  token blocks are built from the theme, then parsed with
  `postcss.parse()`, which gave every node an anonymous `<input css …>`
  input — PostCSS then listed seven of those in the map's `sources`, each
  with its whole body in `sourcesContent`. A small stylesheet's map was
  58,366 bytes, most of it advertising files the user never wrote; it is
  now 9,045 (−85%), with `sources` limited to the real `.uxdsl` files.
  Those generated bytes are simply left unmapped, which is the honest
  answer for them. Reference diagnostics are unaffected — an anonymous
  input never had a `file` to report in the first place.
- **Adapters, only what their fixtures prove:** the Webpack loader's map
  support is verified end to end (`devtool: 'source-map'` + `css-loader`,
  with a real position resolving back to the `.uxdsl`). The Vite plugin
  hands Vite a correct map, but its fixture shows Vite's CSS pipeline does
  not carry the `.uxdsl` source through to the emitted asset, so Vite map
  support is **not** advertised; the fixture reports that outcome on every
  run so it flips to a real assertion if Vite ever chains it.

FEAT-008, MIG-B6-17 (`@ds-typo` emits only what the theme defines):

### Visual changes

`@ds-typo(role)` used to emit a fixed list of 10–11 declarations per use,
whose fallback values came from a hardcoded map in the compiler rather than
from your theme. It now emits **one declaration per field the effective theme
actually defines for that role, with no literal fallback**.

What the compiler used to invent, and what happens now:

| Declaration | Before (invented) | After |
| --- | --- | --- |
| `margin-block-start` / `-end` | `var(…, auto)` | `var(…)` — `theme/base.json` now defines both as `"0"` |
| `text-decoration` | `var(…, none)` | not emitted unless the theme defines `textDecoration` |
| `text-transform` | `var(…, none)` | not emitted unless the theme defines `textTransform` |
| `font-style` | `var(…, normal)` | not emitted unless the theme defines `fontStyle` |
| `opacity` (`caption`, `small`) | `var(…, 0.8)` | **removed** |
| `font-family` | hardcoded `ui` / `ui-2` / `code` chain | `var(…)` — the chains moved into `theme/base.json` |
| `font-weight`, `letter-spacing` on `code`/`pre` | not emitted at all | now emitted (the theme defined them; the directive just never read them) |

Four of these are deliberate behaviour changes, not just refactors:

- **Links keep their underline.** `text-decoration: none` was applied to
  every `@ds-typo` use, including on an `<a>` — a WCAG 1.4.1 problem.
- **Margins no longer break flex and grid.** `auto` collapses to `0` in
  normal flow but *absorbs free space* in a flex or grid container, pushing
  the element. `"0"` in the base theme keeps the normal-flow rendering
  identical while removing that trap.
- **`caption` and `small` are no longer dimmed to `opacity: 0.8`.** That
  reduced contrast and could not be overridden from a theme at all, because
  `opacity` is not one of the typography fields. Express a muted caption with
  a palette color on the component instead.
- **`text-transform` and `font-style` are no longer reset.** Their CSS initial
  values are already `none`/`normal`, so nothing changes in isolation — but
  both are inherited, so a `@ds-typo` element inside an uppercased or
  italicised parent now inherits that parent instead of silently resetting.

Other changes in the same story:

- `@ds-typo(role)` with a role the effective theme does not define now fails
  with `UXD_TYPO_REFERENCE`, pointing at the directive and listing the
  available roles, instead of silently emitting declarations that referenced
  variables nothing defined. A missing role never falls back to `default`.
- Deleted `src/typography-defaults.ts` (`DEFAULT_TYPOGRAPHY`) and
  `TYPOGRAPHY_DEFAULTS` from `src/typography.ts`; both lost their last
  consumer here. `typography.ts` gains `TYPOGRAPHY_CSS_PROPERTIES` (JSON field
  → CSS property) and `resolveTypographyRole` (`default` merged under a role's
  own fields), the resolver the directive and the generator now share.
- **Output size:** a fixture of 100 `@ds-typo` uses across 13 roles compiles
  to **40,296 bytes, down from 63,455 (−36.5%)**.

**To restore the beta.5 appearance**, define the fields in your own theme —
they are ordinary typography fields now, so they are also overridable, which
the hardcoded fallbacks never were:

```json
{
  "typography_details": {
    "default": {
      "textTransform": "none",
      "textDecoration": "none",
      "fontStyle": "normal",
      "marginBlockStart": "auto",
      "marginBlockEnd": "auto"
    }
  }
}
```

`opacity` has no equivalent: it was never a typography field, so it cannot be
restored through the theme. Apply it in the component if you need it.

FEAT-008, MIG-B6-29 (phase 4 of 4 — the shared Google Fonts encoder, this story's own "paso 9". This closes the story):

- **New:** `encodeGoogleFontFamily(spec)` and `googleFontsImportUrls(google)`,
  exported from `postcss-uxdsl/ds-runtime`. The one shared, pure, browser-safe
  encoder both the PostCSS plugin and `generateThemeCss` now use to build a
  `fonts.google` entry into a Google Fonts css2 `@import` URL — a space
  becomes `+` (css2's own convention), `:`/`@`/`;`/`,` (the characters css2's
  own syntax depends on) pass through unescaped, and anything else is
  percent-encoded per character. Stricter than plain `encodeURIComponent`:
  that leaves `' ( ) ! ~ *` unescaped by spec, but the result is embedded in
  a single-quoted `url('...')` CSS string by both callers, where an
  unescaped `'` would close the string early and corrupt the generated CSS
  — found while writing this module's own test suite, confirmed to actually
  produce invalid CSS (`postcss.parse` threw) before being fixed here.
- **Fix:** the PostCSS plugin's own Google Fonts `@import` builder used a
  bare `family=${font}` template interpolation with no escaping at all — a
  family name with a space (e.g. `"Open Sans:wght@400;700"`) produced a
  literal space in the emitted URL, an invalid `@import`. The shipped
  default (`"Inter:wght@400;500;600;700"`) has no space and was never
  affected; any project that had set `fonts.google` to a multi-word family
  explicitly was.
- **Fix (build/runtime parity):** `generateThemeCss()` (the runtime/SSR
  path) previously emitted nothing at all for `theme.fonts.google` — only
  the PostCSS plugin did. It now emits the identical `@import` (same URL,
  same order) for the same theme, verified directly by compiling a theme
  both ways and comparing the two outputs byte-for-byte. A project calling
  `generateThemeCss` directly for SSR no longer needs to hand-roll its own
  Google Fonts `<link>`/`@import` to match what a build-time compile of the
  same theme would produce (`packages/playground-nextjs`'s own
  `ThemeContext.tsx` still does today — removing that now-redundant,
  independently hand-rolled implementation in favor of this shared encoder
  is MIG-B6-30's job, not this story's; until that lands, the playground
  temporarily has *more* overlapping font-loading paths, not fewer, which
  is the expected, understood order — paso 9 has to exist before paso 30
  can safely remove what it was covering for).
- Covered by `test/fonts.test.js`: the encoding rules themselves (css2
  syntax characters preserved, spaces, percent-encoding, the apostrophe/
  quote-corruption case above verified by actually parsing the emitted
  CSS, not just inspecting the encoded string), plugin/runtime parity,
  an empty `fonts.google: []` emitting nothing in both paths, and repeated
  compilation of the same theme producing identical output every time
  (no accumulation or drift) — this story's own "paso 9" explicitly asks
  for exactly these cases. `test/default-theme.test.js`'s existing
  zero-config test now checks the full URL, not just its prefix.

FEAT-008, MIG-B6-29 (phase 3 of 4 — color correction, this story's own "paso 8"):

- **Visual (default theme and every named playground theme):** 16 palette
  colors in `theme/base.json` moved to clear WCAG contrast, following this
  story's own rules: minimal change in OKLCH (hue and chroma held fixed,
  only lightness moved, smallest valid step, both directions searched),
  `dark`/`contrast` touched before `main`, `main` only moved when no
  white/black `contrast` choice could resolve it alone. Every corrected
  value already existed as `main`/`dark`/`contrast` for its family; nothing
  was invented. Light mode: `surface.dark` (`#e2e8f0`→`#8d929a`, its own
  border against the page background 1.23:1→3.13:1), `tertiary.dark`
  (`#475569`→`#68778c`, text on `tertiary.dark` as a hover background
  2.77:1→4.61:1 — the story's own named example), `tertiary.main`
  (`#94a3b8`→`#68768a`, direct text/border via `outlined`/`flat` tone
  2.56:1→4.62:1). Dark mode: 6 families that previously redefined only
  `main`/`contrast` in `modes.dark` now also have their own `dark`
  (`secondary`, `surface`, `tertiary`, `success`, `info`, `error` — the
  story's step 8 explicitly asks for this instead of inheriting light
  mode's `dark` into a dark background), and 7 families' `main` moved to
  stay readable as `placeholder` text (`palette(neutral.dark)`, the same
  value regardless of tone) on their own toned `contained`-input
  background. Every change is a same-hue lightening/darkening, not a hue
  or identity change; see this story's own evidence for the full per-color
  table with exact ratios. The Next.js playground's `green` and `slate`
  named themes received their own, independently-computed corrections
  (10 and 15 colors respectively) using the same rules and search, since
  they ship their own literal palette values rather than inheriting the
  package's — `default` and `purple` needed none, since neither overrides
  the palette (see this story's evidence for exactly which playground
  colors changed).
- **Not fixed, by design — three real, disclosed engine/architecture
  findings, not color choices:**
  1. `inputs.*.base.placeholder` is a literal `palette(neutral.dark)`
     reference in every input role's definition, never tone-substituted
     the way `bg`/`color`/`border` already are. A single gray cannot
     simultaneously read on the near-white ambient (works today, untoned)
     and on a saturated, often-dark toned `contained` background — moving
     `neutral.dark` to fix one breaks the other; moving a tone's own
     `main` to fix its own placeholder reading routinely requires erasing
     that color's identity (verified empirically: doing so in one
     playground theme's dark mode pushed multiple accent colors to
     near-white before this was caught and reverted in favor of leaving
     it open). Affects most tone families' `contained`-input placeholder
     in light mode. Recommended follow-up: make `placeholder`
     tone-substituted like the other Surface-composed fields.
  2. `light`, `dark`, and `surface` are canvas-identity families (their
     `main`/`dark` are meant to stay near-white or near-black to do their
     real job as page/recessed backgrounds) used as an explicit `tone=`
     accent on `outlined`/`flat`/`underline`, which reads that same value
     directly as text/border against the page's own ambient. This is the
     same class of finding as the one exception this story already
     shipped (`light`-as-text) — that shipped exception covers exactly the
     one case the story's own "Por qué" section names; the others
     (`light`-as-border, `dark`-as-tone in dark mode, `surface`-as-tone in
     both modes) remain open. Recommended follow-up: either exception the
     whole pattern per family once reviewed, or reconsider whether these
     three families should be valid `tone=` choices for text-bearing
     roles at all.
  3. `warning.main` (light mode only) isn't dark/saturated enough to read
     as direct text/border via `outlined`/`flat`/`underline` tone; fixing
     it within this story's own rules would require moving it far enough
     to lose its identity as a vivid, recognizable warning accent, which
     `main`'s own protection ("last resort, brand identity") is meant to
     prevent. Recommended follow-up: same as (2) — a reviewed exception,
     or a deliberate, owner-approved re-pick of `warning.main` itself
     (out of scope for an automated minimal-change pass).
  `checkThemeContrast` still correctly reports `passed: false` against
  `theme/base.json` and every named playground theme — honestly, by
  design. Phase 4 (this story's remaining scope: the Google Fonts encoding
  helper) does not touch colors and will not change this.

FEAT-008, MIG-B6-29 (phase 2 of 4 — the accessibility contrast gate):

- **New:** `checkThemeContrast(theme, { exceptions? })`, exported from
  `postcss-uxdsl/ds-runtime` (MIG-B6-16 uses it for `uxdsl theme
  --contrast`). Checks every text/placeholder/border color the theme's
  Surface/Button/Input engines actually define — every role, every real
  tone family, every state, light and dark mode, every configured
  breakpoint — against WCAG 4.5:1 (text) / 3:1 (non-text, WCAG 1.4.11).
  Derives every pair from the same functions the compiler itself calls
  (`surfaceDeclarations`, `buttonDeclarations`, `inputDeclarations`,
  `inspectSurfaceTheme`/`inspectButtonTheme`/`inspectInputTheme`), never a
  hand-written pair list. An unresolvable color reference always fails;
  a `disabled` state is computed and reported but never blocks the gate
  on its own. New `theme/base.contrast-exceptions.json` (empty except one
  entry — see below) holds exact-match exceptions: an exception records
  the resolved colors it was written against and stops applying the
  moment either one changes, and a duplicate or stale (no-longer-matching)
  exception fails the gate too, so an outdated entry can never silently
  keep "covering" a color that isn't the one it was reviewed for.
- **Fix (build compatibility):** the first version of `contrast.ts` used a
  `Map<string, number>` with a bare `for (const [k, v] of map)`. Every file
  reachable through `postcss-uxdsl/ds-runtime` is compiled a second time by
  any consumer that aliases that specifier straight to this package's
  source — the Next.js playground's `next.config.js`/`tsconfig.json` does
  exactly that, under the playground's own `target: "es5"` with no
  `downlevelIteration`, where iterating a `Map` this way does not compile
  (`Type 'Map<string, number>' can only be iterated through when using the
  '--downlevelIteration' flag or with a '--target' of 'es2015' or
  higher`). This package's own `tsc` (target ES2019) never caught it; only
  the playground's real production build did. Fixed by using
  `Record<string, number>` and `Object.entries(...)`, matching the
  convention already followed by every other file in this package's `src`.
  New `test/es5-consumer-compat.test.js` compiles `ds-runtime.ts` with the
  real TypeScript compiler API under the playground's exact settings so
  this class of bug is caught locally instead of only by a downstream
  build; verified to fail before this fix and pass after.
- Running this gate against the theme this same story's phase 1 shipped
  (see "Not yet done" below, still true) reproduces this story's own
  hand-computed reproduction numbers exactly — `tertiary`/contained/hover
  2.77:1, `warning`/outlined 3.19:1, `light`-tone/outlined 1.10:1 — plus
  many more once every tone family and state is checked exhaustively
  instead of by a few illustrative hand-picked examples. One exception is
  recorded: the `light` palette family (a background role) used as a text
  color on any role whose background is otherwise transparent is
  unsupported by the nature of the role, not a color this theme can fix
  without giving `light` a second, contradictory meaning. Every other
  failure remains open, real, and undisclosed-as-exception — phase 3 of
  this story (color correction) is what addresses them, not this phase.

FEAT-008, MIG-B6-29 (phase 1 of 4):

- **Fix (review follow-up):** the first version of this change deep-froze
  `theme/base.json`'s own parsed module object in place. `postcss-uxdsl/theme/base.json`
  is also this package's public export for that same file
  (`"./theme/*": "./src/theme/*"`); anything else in the same process or
  bundle that imports that public path — directly, or via a build tool
  aliasing `postcss-uxdsl/*` straight to this package's own source, which
  the Next.js playground's `next.config.js` does specifically "to consume
  current engine source, not a stale local dist" — resolves to the exact
  same file, and Node's/webpack's module cache is keyed by resolved path,
  not specifier, so it got back the exact same (now frozen) object. The
  playground crashed on load with `TypeError: Cannot assign to read only
  property 'ui' of object` the moment its own theme-editor code
  (`ThemeContext.tsx`, client-side) deep-merged that shared object and then
  mutated an untouched, reference-preserved `fonts.families` in place.
  Fixed by freezing an independent clone instead of the shared import —
  `DEFAULT_THEME`'s own content is unaffected, but no other code holding a
  reference to the original parsed JSON is affected by this package
  choosing to freeze its own copy. Regression test asserts the exact
  invariant (`base-theme.ts`'s own `require('./theme/base.json')` resolves
  to `dist/theme/base.json`, an independent second require of that same
  path must never come back frozen), verified to fail before this fix and
  pass after.
- **Visual (default theme, every zero-config project):** `DEFAULT_THEME` is
  now `postcss-uxdsl/theme/base.json` — the full theme previously used only
  by the Next.js playground — instead of a "deliberately minimal" 4-family
  Palette (`primary`/`surface`/`neutral`/`error`) with hand-picked hex
  values. A project with no theme override of its own now gets:
  - a full 14-family Palette (adds `secondary`, `tertiary`, `success`,
    `info`, `warning`, `dark`, `light`, `text`, `divider`, `action`; the 4
    previous families keep their same *role* but different hex values);
  - **`fonts.google: ["Inter:wght@400;500;600;700"]`** — a real
    `@import` to Google's servers on every compile with no theme, unless
    the project's own theme sets `fonts: { google: [] }`;
  - **`modes.dark`** — the OS `prefers-color-scheme: dark` is now followed
    automatically; pin light with `data-theme="light"` on `<html>`;
  - font families `ui`/`code` only (the old minimal theme's third,
    hardcoded `ui-2` is gone — a project can still add its own);
  - `densities`/`borders`/`radii`/`shadows`/`surfaces`/`buttons`/`inputs`
    populated in the JSON itself for the first time (previously computed
    or hardcoded independently inside `language.ts`/`edges.ts`/
    `shadows.ts`/`surfaces.ts`/`buttons.ts`/`inputs.ts`, with identical
    values — this is a source-of-truth change, not a value change, for
    these seven families specifically).
  - `theme.colors.gray` (the dependency `border(1..5)` resolves against)
    now matches the base theme's own gray (`#CBD5E1`/`#94A3B8`/`#64748B`/
    `#475569`) instead of a second, independently hardcoded gray
    (`#d1d5db`/`#9ca3af`/`#6b7280`/`#4b5563`) that only ever lived in
    `edges.ts` — border colors shift slightly for any project that didn't
    already override `colors.gray` itself.
- **Fix:** a real precedence bug this same change would otherwise have
  newly triggered on every project using a legacy `@theme { shadow-N: ...
  }` / `border-N` / `radius-N` / `density-N` / `surface-<role>` /
  `button-<role>` / `input-<role>` block without also setting the
  equivalent field on `theme` itself. `index.ts` merged legacy declarations
  under the *resolved* effective theme (`{ ...legacy, ...effectiveTheme.shadows
  }`), which only ever meant "legacy loses to an explicit override" back
  when `DEFAULT_THEME` didn't define these seven families at all — once it
  does, `effectiveTheme.shadows` is always populated by the default, so
  legacy silently lost to the default instead of winning as documented
  ("defaults < legacy < explicit override"). Fixed by merging legacy
  declarations under the *unresolved* theme the caller/discovery actually
  provided, for all seven families, and now covered by a fake-`npm`-free
  regression test per family (four already existed; density did not and is
  new here).
- `typography-defaults.ts`'s `DEFAULT_TYPOGRAPHY` no longer feeds
  `DEFAULT_THEME.typography_details` (the JSON's own is already complete on
  its own terms) — left in place, unused, as MIG-B6-17's own explicit
  exception to remove. A `@ds-typo` role with no explicit
  `typography_details` entry of its own no longer inherits
  `textTransform`/`textDecoration`/`fontStyle`/`marginBlockStart`/
  `marginBlockEnd` from a `typography_details.default` that used to
  provide them (the base JSON's own `default` role provides
  `fontSize`/`fontWeight`/`lineHeight`/`letterSpacing` instead) —
  reconciling `@ds-typo`'s consumption side with the new shape is
  MIG-B6-17's stated scope, not this change's.
- `theme/base.json` is generated nowhere and hand-edited directly; the
  legacy `default-{densities,borders,radii,shadows,buttons,inputs,
  surfaces}.uxdsl`/`default-spacing.css`/`default-typography.uxdsl` packs
  remain generated *from* it via `scripts/generate-language-artifacts.js`
  (unchanged mechanism, now reading a JSON-derived engine default instead
  of a hardcoded one). `default-colors.css`/`default-palette.css` are a
  deliberately separate, richer, opt-in legacy palette (a different design
  direction, not this JSON) and are untouched.
- The Next.js playground's own copy of this file
  (`packages/playground-nextjs/uxdsl.theme.base.json`) is deleted;
  `packages/playground-nextjs/themes.js` now requires
  `postcss-uxdsl/theme/base.json` instead.
- **Not yet done** (explicitly later parts of this same story, per its own
  multi-phase scope): the accessibility contrast gate (`checkThemeContrast`)
  has not run against this theme yet, so none of its colors have been
  verified or corrected for contrast; the Google Fonts URL is not yet
  percent-encoded (a family name with a space would currently produce an
  invalid URL — the shipped default has none, so it is unaffected); and
  `generateThemeCss()` (the runtime/SSR path) does not emit the Google
  Fonts `@import` at all yet — only the PostCSS plugin does. Neither
  Google Fonts gap is new (both already existed for any project that had
  set `fonts.google` explicitly); both simply become visible on the
  *default* path now that `fonts.google` ships by default.

FEAT-008, MIG-B6-28:

- **Packaging:** the published tarball now declares an explicit `files`
  field (`dist`, `src/theme`, the two documented `scripts/codemod-*.js`
  entry points, `README.md`, `CHANGELOG.md`) instead of shipping everything
  not gitignored. The tarball dropped from ~2 040 KB (117 files — three
  README images totalling ~1 930 KB, 19 test files, and every loose `.ts`
  source alongside its compiled `dist/` output) to ~87 KB (61 files). The
  three README images now load from an absolute GitHub URL instead of a
  relative path that only ever resolved inside this repository, and the
  `docs/migration.md` link does the same, since `docs/` is no longer
  shipped either (pure prose, no runtime import ever pointed at it).
- **Fix:** `src/theme/theme-manifest.json`'s `defaults.files.motion` pointed
  at `src/theme/default-motion.css`, which has never existed. Removed; a
  new `test/theme-manifest-files.test.js` now fails if any `defaults.files`
  entry ever points somewhere outside the real packed tarball again.
- Not otherwise a `postcss-uxdsl` runtime/compiler change — this story's
  broader scope (pack-size budgets, dist-tag verification) lives in
  `scripts/release.js`, outside any single published package.

FEAT-008, MIG-B6-26:

- **New:** `getToneFamilies(palette)` exported from `language.ts` — the
  exact tone predicate `control-engine.ts`'s button/input tone generation
  already used (a full color family with `main`/`dark`/`contrast`, not a
  partial semantic group like `divider`), moved here so `uxdsl-vscode`'s
  completion generator can derive the same tone list from
  `DEFAULT_THEME.palette` without duplicating the predicate by hand.
  `control-engine.ts` now imports and reuses it; no behavior change.
- Not a `postcss-uxdsl` runtime change otherwise — this story's actual
  scope is `packages/uxdsl-vscode` (grammar/completion/custom-data
  generation, packaging). See that package's own `CHANGELOG.md`.

FEAT-008, MIG-B6-15:

- **Fix:** `@ds-button`/`@ds-input`'s host selector used to be split on
  every comma, including commas inside a functional pseudo-class's own
  argument list (`:is(.x, .y)`, `:where(...)`, `:not(...)`, `:has(...)`).
  `.btn:is(.x, .y) { @ds-button(...); }` generated the invalid
  `.btn:is(.x:hover, .y):hover` instead of `.btn:is(.x, .y):hover`. Now
  uses `postcss.list.comma`, which only splits top-level commas.
  `@ds-surface` was never affected — it inserts declarations directly
  into the host rule rather than generating a separate selector list.
- **Fix:** `!important` on a responsive value (`padding: xs(1rem)
  md(2rem) !important;`) was kept in the base breakpoint's declaration
  but silently dropped from every `@media` block generated for the
  other breakpoints, so a competing, non-responsive `!important`
  declaration elsewhere in the cascade could still win from md/lg/xl up.

FEAT-008, MIG-B6-14:

- **Fix:** three cases where compiled output silently didn't reflect the
  source now fail instead. A directive (`@ds-typo`/`@ds-surface`/
  `@ds-button`/`@ds-input`) that isn't a direct child of the rule it styles
  — at the document root, or nested inside `@media`/`@supports` under that
  rule — now fails as `UXD_DIRECTIVE_CONTEXT` instead of reaching CSS
  untouched for a browser to silently discard, along with everything
  inside it. A reserved-namespace at-rule that isn't a real directive (a
  typo, or an alias like `@ds-h1`/`@ds(h1)` that was never implemented
  despite an old comment claiming otherwise) fails as
  `UXD_DIRECTIVE_UNKNOWN`, with a suggestion when a real directive is one
  edit away. A top-level value function that is neither a configured
  breakpoint nor a known CSS function — `padding: xs(1rem) xxl(2rem);`,
  `xxl` unconfigured — now fails as `UXD_BREAKPOINT_UNKNOWN` when it
  co-occurs with a real breakpoint function or sits at edit distance 1 from
  one; `KNOWN_CSS_FUNCTIONS` (new export from `./language`) is consulted
  first so a real `log(...)` next to `lg(...)` is never misread as a typo.
- **Fix:** `color()` is now recognized as a token reference only when its
  first argument has a token's shape (`color(primary)`, `color(blue.500)`);
  any other form — relative color syntax, an explicit color space — passes
  through untouched. Replaces a fixed, necessarily incomplete list of known
  color-space keywords.
- **Fix:** a `$var` holding a responsive expression
  (`$gap: xs(1rem) md(2rem);`) now expands correctly when this plugin runs
  standalone, matching what a build that resolves `$var`s ahead of this
  plugin already produced. Substitution now happens before responsive
  expansion instead of after it.

FEAT-008, MIG-B6-13:

- **Fix:** CSS diagnostics now retain their source location through PostCSS,
  reference validation and the CLI, including imported partials. The CLI prints
  a color-free code frame, and diagnostics identify invalid theme key paths.

FEAT-007 / FEAT-008 (`0.5.0-beta.6`), MIG-B6-01:

- **Fix (regression from beta.5):** `validateAndNormalizeTheme` no longer
  warns about entry names inside `typography_details` (tags), `palette`
  (roles) and `fonts.families` (roles). beta.5 compared those names
  against `DEFAULT_THEME`'s own key sets (4 palette roles, 3 font roles,
  2 typography tags) and warned that anything else "will not be compiled
  into any CSS". That was a false positive: `DEFAULT_THEME` is a
  deliberately minimal zero-crash fallback, not a catalog of permitted
  names, and all three families are open registries — `foundations.ts`
  emits a CSS var for every key a theme provides, and `typography.ts`
  validates a tag name by shape only. Any project with a richer palette,
  a custom font role or a custom typography tag got the warning on every
  plain `uxdsl build`/`watch`, with no flag to opt out. Removed at the
  source rather than repointed at a longer list, because no closed list
  of valid entry names exists to point at.
- The closed top-level family registry now includes `modes` and legacy
  `typography`, both already consumed by the compiler. They no longer emit
  false "will not be compiled" warnings; unknown top-level names still do.
- The public runtime exports `KNOWN_THEME_FAMILIES`. AST negative controls
  cover optional/literal access and destructuring; executable README and
  playground-base tests protect the documented validation contract.
- Unchanged by that fix, and covered by new regression tests:
  MIG-B3-03's top-level "Unknown theme family" warning (`palete` for
  `palette`) — that family set genuinely is closed — and the hard
  `UXD_TYPO_FIELD` error for a misspelled *field* inside a typography tag
  (`fontsize` for `fontSize`), whose `TYPOGRAPHY_PROPERTIES` list is also
  closed. `--strict-theme` and its family scoping are untouched.
- Tests: `test/theme-validate-open-registries.test.js` (three open
  registries, the top-level negative control, and the closed-field
  error), a CLI no-warning regression test, and
  `fixtures/mig-b5-03-release/run.js` — the beta.5 release gate — updated
  to assert from a real build that the reverted warning stays gone while
  the top-level one still prints.

## 0.5.0-beta.5 — 2026-09-17

FEAT-006 (`0.5.0-beta.5`), MIG-B5-01 through MIG-B5-03 (all three stories):

- `uxdsl build`/`watch --strict-theme` and `uxdsl theme --strict` now
  accept an optional family scope (`--strict-theme=palette,breakpoints`,
  or `strictTheme: ['palette', 'breakpoints']` in `uxdsl.config.cjs`),
  checking only the named families instead of every family the project
  touched. Fixes a real false positive: `typography_details` documents
  per-key partial override as the intended pattern, but the bare
  `--strict-theme` (unchanged, still available) flags any such override as
  "incomplete" — and the same is true of the zero-config `palette`
  example this package's own README uses, and of a partial `spacing`
  override, not just `typography_details`. Purely additive; `true`
  (or the bare flag) behaves exactly as it did in beta.4.
- `validateAndNormalizeTheme` now also warns about an unrecognized entry
  name inside `typography_details` (tags), `palette` (roles) and
  `fonts.families` (roles) — a typo (`h9`, `primry`) — without requiring
  every entry to be present, since partial per-entry override is the
  intended usage for all three. These warnings, and MIG-B3-03's own
  top-level "Unknown theme family" warning from FEAT-004, now also print
  from a real `uxdsl build`/`watch` — previously neither reached the CLI
  at all, only the playground's theme editor called
  `validateAndNormalizeTheme`. Deduplicated by exact message across
  rebuilds in one `watch` session.
- Release gate (`fixtures/mig-b5-03-release/`, `npm run verify:beta5`)
  reproducing the origin report's exact scenario against real tarballs of
  the five coordinated packages.
- Fixed unrelated to this feature's own work but caught while building
  its release gate: `theme-manifest.json`'s `uxdslVersion` had gone stale
  again after the beta.4 publish bumped every package's version — the
  same class of drift MIG-B4-04 patched once for beta.4 itself without
  fixing the cause. `scripts/release.js` now runs
  `generate-language-artifacts.js` automatically after bumping every
  package's version (and building `postcss-uxdsl`, which it depends on),
  instead of relying on someone remembering to run it by hand.

## 0.5.0-beta.4 — 2026-09-17

FEAT-005 (`0.5.0-beta.4`), MIG-B4-01 through MIG-B4-04 (all four stories):

- `uxdsl build`/`watch` (uxdsl-cli) now watch every local module a build
  config or theme file `require()`s transitively, not just the top-level
  file — `clearRequireCache` already walked that exact tree to invalidate
  the cache; the same walk (`collectLocalRequireTree`) now also populates
  the watch list. Editing a module the config/theme delegates to
  (`module.exports = require('./real-config.js')`, or a theme that reads
  `require('./theme-data.json')`) now triggers a rebuild on its own,
  without touching the file that requires it.
- `uxdsl build`/`watch` accept `--strict-theme` (or `strictTheme: true` in
  `uxdsl.config.cjs`), reusing the same check `uxdsl theme --strict`
  already ran — fails before writing anything if a declared theme family
  ended up partially filled from `DEFAULT_THEME`. Defaults to `false`, and
  is checked once per build even with a `builds` array (the theme is
  shared across every entry).
- `uxdsl init --multi` scaffolds a theme entry plus one example component
  entry (a `builds` array) directly, instead of starting from the
  single-entry form and hand-writing `builds` from the README. Plain
  `init` (no flag) is unaffected.
- Release gate (`fixtures/mig-b4-04-release/`, `npm run verify:beta4`)
  reproducing all three stories above against real tarballs of the five
  coordinated packages.
- Fixed unrelated to this feature's own work but caught while building its
  release gate: `theme-manifest.json`'s `uxdslVersion` had gone stale at
  `0.5.0-beta.2` after the beta.3 publish bumped every package's own
  version — `npm run generate:language` wasn't re-run afterward. Re-run
  now; the root `npm test`'s drift check (`generate-language-artifacts.js
  --check`) catches this going forward, but only when it's actually run.

## 0.5.0-beta.3 — 2026-09-16

FEAT-004 (`0.5.0-beta.3`), MIG-B3-01 through MIG-B3-06 (all six stories):

- `uxdsl build`/`watch` (uxdsl-cli) now forward `includeTheme` to the plugin
  (`--include-theme`/`--no-include-theme`, or `includeTheme` in
  `uxdsl.config.cjs`) — it was previously unreachable from the CLI, forcing
  every CLI build to emit global `:root` even for a component/CSS-Module
  entry meant to only consume tokens.
- `theme.breakpoints` (already supported and validated by the plugin) is no
  longer permanently shadowed by the CLI's own `config.breakpoints ||
  DEFAULT_BREAKPOINTS` fallback — config and theme breakpoints now merge
  onto the shared defaults, config winning key-for-key.
- The CLI's `#uxdsl-bp-meta` runtime marker and `@uxdsl-bp` comment are
  emitted once, by the entry that has `includeTheme: true`, instead of once
  per compiled entry.
- `validateAndNormalizeTheme` (`postcss-uxdsl/ds-runtime`) now warns about
  any top-level theme key it doesn't recognize, instead of silently
  ignoring it — catches a typo (`color` for `colors`) or a build config
  accidentally saved under a theme-file name.
- `uxdsl.theme.config.*`/`uxdsl.theme.json` files shaped like a build config
  (no `theme`/`references` key, but `entry`/`outFile`/`watch`/... present)
  now print a CLI warning naming the file and the stray keys, deduplicated
  across watch-mode rebuilds.
- New `uxdsl theme` command prints the resolved effective theme as JSON,
  using the same discovery/resolution `build` uses. `--diff` shows only the
  families the project's own config/theme mentions, one row per leaf,
  labeled `project` or `default` by presence in the raw theme (not value
  equality — a value that happens to match the default is still yours if
  you wrote it). `--strict` exits non-zero if a declared family ended up
  partially filled from defaults.
- `uxdsl.config.cjs` can now declare a `builds` array — several
  `{ entry, outFile, includeTheme }` entries compiled against one shared
  `theme`/`references`/`breakpoints` from a single `build`/`watch`
  invocation and one watcher, instead of running the CLI once per entry.
  Every entry compiles in memory before any of them are written, so a
  failure in one leaves every output file untouched rather than partially
  rebuilt.
- Repo tooling: `scripts/verify-docs-update.js` (the pre-commit docs guard)
  now also requires `CHANGELOG.md` — not just any README — when a commit
  touches `default-theme.ts`, `typography-defaults.ts` or `typography.ts`,
  since those files define default *visual* output. See the "Visual
  changes" entry under 0.5.0-beta.2 below for why this exists.
- `fixtures/mig-b3-06-release/` (`npm run verify:beta3`) reproduces the
  origin consumer report end to end against real tarballs of all five
  packages: a theme entry plus four component entries built from one
  `builds` array, zero duplicate `:root`/`#uxdsl-bp-meta`, a
  theme-file-only `breakpoints.xl` reaching a component entry's media
  query, and both negative controls.

## 0.5.0-beta.2 — 2026-09-16

FEAT-003 (`0.5.0-beta.2`), MIG-B2-01 through MIG-B2-05:

- Fresh CLI `init` + `build` works with no theme; missing scripts are added
  without replacing user scripts. Generated entries use compiler defaults.
- Default heading Typography is shared with generated compatibility artifacts.
- Namespace migration preserves host font variables (including Next Geist),
  object keys and explicit identity mappings; preview/write remain idempotent.
- Coordinated five-package tarball gate covers partial themes, external fonts,
  fallback/negative cases and CLI/PostCSS/runtime parity.
- CLI watch reloads local config dependencies, updates watched paths when
  `themeFile` or patterns change, and ignores its current output file.

### Added

- `resolveTheme(override)` / `DEFAULT_THEME` / `getDefaultTheme()`
  (exported from `postcss-uxdsl/ds-runtime`): an omitted or partial `theme`
  now resolves against a built-in default (Spacing 1-16, Palette
  `primary`/`surface`/`neutral`/`error`, font families `ui`/`ui-2`/`code`)
  instead of leaving those families' `var()` references undefined.
  `generateThemeCss()` with no arguments now generates valid CSS; before
  this it returned an empty string. The PostCSS plugin resolves through
  the same function, so both always agree on the same effective theme.
- `uxdsl.theme.config.cjs`/`.js`/`.json` (or `uxdsl.theme.json`), discovered
  automatically by `uxdsl-cli` next to `uxdsl.config.cjs` — see that
  package's own CHANGELOG/README for the full contract (`references`
  precedence, `themeFile`, `UXDSL_DEBUG`).

### Fixed

- A `theme` that isn't `undefined`/`null` or a plain object now throws
  `UXD_THEME_INVALID` instead of being silently ignored.

### Visual changes

- Added retroactively (FEAT-004/MIG-B3-05): `h2`/`h3`'s default `line-height`
  became responsive — `h2: xs(1.2) md(1.15)`, `h3: xs(1.3) md(1.25)`,
  instead of the flat `1.2`/`1.3` every other beta used. Only projects with
  no `typography_details.h2`/`.h3` override of their own are affected. This
  shipped in beta.2 without a changelog note; recorded here once a beta.2
  consumer's migration report surfaced it as an unannounced visual change.

## 0.5.0-beta.1 — 2026-09-15

- FEAT-002: explicit namespace migration included in 0.5.0-beta.1, with
  preview/write codemod and explicit mappings for host tokens/custom roles.
- Shared radius/shadow directive-argument completion metadata for VS Code.
- Reference-integrity regression coverage and atomic playground theme application.
- Integrated tarball → Next.js strict CSS Modules → Chrome computed-style checks.

### Added

- `includeTheme` plugin option: set to `false` on a component/CSS-Module
  entry so it only *consumes* tokens a separate `includeTheme: true` theme
  entry already defines, instead of re-emitting duplicate `:root`
  declarations (and the bare `:root` selector CSS Modules loaders reject).
- Reference integrity validation: every compilation now checks that each
  `var(--token)` it emits resolves to an actual definition, failing the
  build by default (`UXD_REFERENCE_MISSING` / `UXD_REFERENCE_CYCLE`) with
  the full dependency chain. Configurable via a new `references` option
  (`mode: 'error' | 'warn' | 'off'`, `css`, `externalTokens`, `onWarning`).
- `border(1..5)` now resolves without configuring `theme.colors.gray`
  yourself — the default presets' `color(gray.300..600)` dependency is
  supplied automatically (your own shades still win per-key).
- `radius(key)` / `shadow(key)` override arguments on
  `@ds-surface`/`@ds-button`/`@ds-input`, so radius and shadow can be set
  independently of the numeric `size` argument (and of each other)
  instead of requiring a manual `border-radius`/`box-shadow` override
  after the mixin.
- `scripts/codemod-size-overrides.js` (`npm run codemod:size-overrides`):
  folds an existing manual `border-radius: radius(N);` /
  `box-shadow: shadow(N);` override that follows a sized mixin call into
  the new `radius()`/`shadow()` argument syntax. Preview by default,
  `--write` to apply; idempotent; flags ambiguous cases (multiple
  candidate declarations, non-token values, `!important`, a nearer second
  mixin call, an interleaved corner longhand, an interleaved `all` reset,
  an interleaved nested rule/at-rule such as `@media`) for manual review
  instead of guessing.

### Changed

- Every CSS custom property this compiler generates or consumes now
  shares one `--uxdsl__<family>__<key>` shape, centralized in
  `src/naming.ts`. Previously only palette/color carried a namespace
  (`--ds__palette__primary-main`); every other family used a bare
  `--<family>-<key>` (`--space-1`, `--radius-2`,
  `--surface-contained-padding`, `--h1-size`, `--font-ui`). Now all of
  them do: `--uxdsl__space__1`, `--uxdsl__radius__2`,
  `--uxdsl__surface__contained-padding`, `--uxdsl__typography__h1-size`,
  `--uxdsl__font__ui`, `--uxdsl__palette__primary-main`,
  `--uxdsl__color__gray-300`. This makes a UXDSL-generated variable
  unambiguous to spot in devtools, generated CSS or a diagnostic message.
  The DSL syntax (`palette()`, `space()`, `@ds-surface`, ...) and theme
  JSON's logical keys are unchanged — only the generated CSS variable
  name. The one deliberate exception is a flat `theme.typography` entry
  (not `theme.typography_details`): its JSON key is still emitted
  verbatim, since that name is the consumer's own choice, not one this
  compiler assigns. Done while the package is still unpublished (0.3.0,
  no npm release) — the safest time for a public-name change, since there
  is no external consumer yet to alias, deprecate or break. See
  [`docs/migration.md`](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/postcss-uxdsl/docs/migration.md)
  for the full before/after table.
- `ds-runtime`'s `updatePalette`/`getPalette`/`resetPalette` no longer
  write or read a second, bare `--<token>` alias alongside the canonical
  `--uxdsl__palette__<token>` name. That dual-write predated this
  changelog entry and was never documented publicly; removing it is a
  cleanup, not a deprecation. The compatibility strategy for a consumer
  that already reads/writes the previous plain-family variable names
  directly (not through this runtime) is still an open decision — see
  MIG-08 in `docs/features/FEAT-002-beta-migration-hardening.md`.

### Fixed

- `package.json`'s `exports` map was missing `"./package.json"`, so an
  external consumer resolving `require("postcss-uxdsl/package.json")` (a
  common way to read a dependency's own version) got
  `ERR_PACKAGE_PATH_NOT_EXPORTED`. Found via `fixtures/mig07-consumer`,
  which installs this package from a real `npm pack` tarball instead of
  importing the monorepo source — a class of issue source imports can't
  surface, since they never go through Node's `exports` resolution.
- Spacing keys: `"space-1"` and `"1"` in `theme.spacing` now both resolve
  to `--uxdsl__space__1` (previously `"space-1"` doubled the prefix to
  `--space-space-1`). Defining both spellings for the same key in one
  config now raises `UXD_SPACING_COLLISION` instead of one silently
  winning by object-key order.
- Naming collisions: two different logical identifiers that concatenate to
  the same generated CSS variable name (e.g. palette key `"primary-main"`
  vs. structured `palette.primary.main`; a surface/button/input/edge/
  shadow family+key pair colliding with a different one, such as a token
  key literally containing `__` landing on the family/key separator) now
  raise `UXD_FOUNDATION_NAME_COLLISION` / `UXD_PRESET_NAME_COLLISION`
  instead of one silently overwriting the other.

### Known limitations

- The shipped default Density scale (`space(1)` through `space(16)`)
  still needs your theme to cover that full spacing range to validate
  strictly — there is no default spacing scale, unlike the `gray` color
  scale `border(1..5)` now gets automatically.
- `includeTheme: false` still requires passing the same `theme` object to
  every entry; there's no way yet for a component entry to validate
  against a theme it doesn't otherwise need to know about.
