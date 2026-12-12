# Migración a las betas de UXDSL 0.5.0

## To 1.0: one package, `uxdsl`

The five packages of 0.5.0-beta.6 — `postcss-uxdsl`, `uxdsl-core`,
`uxdsl-cli`, `vite-plugin-uxdsl`, `uxdsl-webpack-loader` — are one package,
`uxdsl`. The sections after this one describe the betas, under the names of
the time.

1. Replace the packages: `npm uninstall postcss-uxdsl uxdsl-core uxdsl-cli
   vite-plugin-uxdsl uxdsl-webpack-loader && npm i -D uxdsl`. The `uxdsl`
   command is the same, with the same flags; `uxdsl watch` (removed in the
   betas) is `uxdsl build --watch`.
2. Rename the theme file: `uxdsl.theme.config.cjs` → `uxdsl.theme.cjs`
   (`.js` → `uxdsl.theme.js`), or keep the theme in `uxdsl.theme.json`. An old
   name is an error that names the new one, never a silent fallback.
3. Update imports and config keys — the full table is in the
   [CHANGELOG](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/CHANGELOG.md#package-layout-stability-phase-4-decision-de-1):
   `plugins: { 'postcss-uxdsl': … }` → `'uxdsl/postcss'`;
   `require('uxdsl-core').compile` → `require('uxdsl').compile`;
   `vite-plugin-uxdsl` → `uxdsl/vite`; `uxdsl-webpack-loader` → `uxdsl/webpack`;
   `postcss-uxdsl/ds-runtime` → `uxdsl/runtime` (`applyTheme` and friends),
   `uxdsl/theme` (`generateThemeCss`, `validateTheme`, `checkThemeContrast`, …)
   or `uxdsl/engine` (the per-family engines); `postcss-uxdsl/config` →
   `uxdsl/config`; `import('postcss-uxdsl/config').UxdslConfig` in a JSDoc
   `@type` → `import('uxdsl/config').UxdslConfig`.
4. Point `"$schema"` at `./node_modules/uxdsl/schema/theme.schema.json`, and an
   agent instruction at `node_modules/uxdsl/docs/agent-guide.md`.
5. Fix the near-misses the build now names: a function spelled close to a UXDSL one — `spacing(2)` for `space(2)`, `palete(primary.main)`, `densty(2)`, `colour()`, `radii()` — is `UXD_FUNCTION_UNKNOWN` with the function meant, in a stylesheet or a theme value, where it used to reach CSS as a function the browser silently discarded (MIG-B9-04).

The compiled CSS does not change with the move: the same theme produces the
same bytes. Before and after, `npx uxdsl theme > effective.json` (below) shows
that the effective theme is the same too.

## beta.9 — Sass inside compile()

`compile()` — and with it `uxdsl build`, `uxdsl/vite` and `uxdsl/webpack` —
compiles a `.uxdsl` file with real Dart Sass first, then resolves UXDSL's
constructs in Dart Sass's output (FEAT-010, MIG-B9-13). A `.scss` file renamed
to `.uxdsl` compiles to the CSS Dart Sass produces for it, but for the
exceptions item 1 lists: `@use`/`@forward`,
`@mixin`/`@include`, `@function`, maps, `math.div()`, `&__title`,
`%placeholder` with `@extend` and the control rules all work, and the SCSS
subset's errors went with it (`UXD_SCSS_UNSUPPORTED`, `UXD_NESTING_INVALID`,
`UXD_INCLUDE_ARGUMENT`, `UXD_IMPORT_CYCLE`; item 13 says what reports each
now). The `compile()` guide's
[Sass inside `compile()`](integrations/compile.md#sass-inside-compile)
describes the pipeline in full.

```scss
@use "sass:math";
$gutter: 16px;

.card {
  --gap: #{$gutter};
  padding: density(2);
  gap: math.div($gutter, 2);
  &__title { @ds-typo(h3); }
}
```

What to check when you upgrade:

1. **The CSS is Dart Sass's.** Nested rules come out flattened, with blank
   lines between rules, `""` for `''`, an attribute value that is an
   identifier unquoted (`[data-typo=h1]` for `[data-typo="h1"]`), `0.5` for
   `.5`, `16/9` for `16 / 9`, `@charset "UTF-8";` first for any non-ASCII
   text, `//` comments dropped (the SCSS subset stripped them too) and
   comments inside values with them, a `calc()` inside `min()`, `max()` or
   `clamp()` written without `calc()` (`min(700px, 100% - 2rem)` for
   `min(700px, calc(100% - 2rem))`, which a browser computes the same), and
   no final newline. What
   `compile()` does not keep as Dart Sass prints it: a top-level comment
   whose text starts with `# sourceMappingURL=`, which it removes; a
   `$variable` Sass keeps as written, which fails (item 3); and text Sass
   prints from a string that is not CSS (`b: a:b` from
   `string.unquote("a:b")`, a `;`, a brace, an unclosed comment or string),
   which fails as PostCSS's located error, with no UXD code (a `//` printed
   in the value of a property that is not custom, as `UXD_SASS_CONTEXT`).
   Expect a large textual diff. Most of it renders the same; these changes
   can matter in rendering:
   - Dart Sass flattens a nested rule by writing the parent selector in place
     of `&`, where a browser reads the native nesting `compile()` used to
     forward as `:is()` of the parent. A parent list of mixed specificity
     (`.x, #y { .c { … } }`) now gives each flattened selector its own
     specificity, so `.x .c` no longer weighs as much as `#y .c`; a rule
     nested under a pseudo-element (`.q::before { & { … } }`), which matched
     nothing, now applies; and `.c &` under a complex parent
     (`.a .b { .c & { … } }`) becomes `.c .a .b`, which needs `.c` above
     `.a`, where native nesting also matched a `.c` between `.a` and `.b`.
   - A rule nested after `@ds-button` or `@ds-input` now comes after the
     directive's generated state rules, so it wins a tie with them (it used
     to lose).

   The CHANGELOG's `### Visual changes` lists every change.
2. **Imports follow Dart Sass.** `@import "x.css"`, and an `@import` with a
   media query, `layer()`, `supports()` or `url()` — of a `.uxdsl` file too —
   stays a plain CSS `@import` in the output: write `@use "./x"` (or
   `@include meta.load-css("./x")` under a condition) to inline a file. An
   `@import` of a `.uxdsl` partial still inlines it, with Dart Sass's
   `UXD_SASS_WARNING: [import]` deprecation, and a file `@import`ed twice is
   emitted twice (one `@use`d twice, once), so its rules apply again at the
   second `@import` and win over the rules written between the two, where
   `compile()` used to emit it once. `~pkg/…` is not resolved: write
   `pkg:name/…` or the bare `name/…` path. A cycle or a missing file is
   `UXD_SASS`, in Dart Sass's words, at the `@import` or `@use`.
3. **A `$variable` in a custom property needs `#{…}`.** Dart Sass keeps
   `--gap: $gap` as written, so `compile()` reports `UXD_SASS_CONTEXT` there
   (the SCSS subset substituted it): write `--gap: #{$gap}`, as in the example
   above, and `--bg: url(#{$image})` for a `$variable` in a `url()` there.
   The same holds in the prelude of a plain-CSS at-rule Sass does not
   evaluate (`@container`, `@layer`, `@keyframes`, `@property`, …), in a
   supports condition Sass does not evaluate (`selector()`, `font-tech()`,
   `(--x: …)`, in `@supports` or in an `@import`'s `supports()`), in an
   `@import`'s `layer()`, in a `progid:` value, in a CSS `@function` body and
   in the arguments of `expression()`, `element()`, `type()` and a
   vendor-prefixed `calc()` such as `-webkit-calc()`.
4. **The PostCSS plugin alone compiles CSS plus UXDSL.** A stylesheet compiled
   by `uxdsl/postcss` without `compile()` (a `postcss.config.js` in Next.js,
   for instance) no longer resolves root-level `$variables` — the beta.6 note
   below ("Desde beta.6: cero salidas silenciosas del lenguaje") that a `$var`
   holding a responsive expression expands with the plugin alone no longer
   holds — and any Sass construct in it fails as `UXD_SASS_CONTEXT` at the
   construct, except what PostCSS's own parser rejects first, as its located
   `Unknown word` error: a `#{…}` in a selector, in a property name or bare in
   a value, and a `//` comment after a `;` or on a line of its own inside a
   block. Move the Sass into a `.uxdsl` file built by `uxdsl build`,
   `compile()` or an adapter, or remove it. In a PostCSS chain, what another
   plugin resolves in its visitors or its own `Once` — `&_title` left for
   postcss-nested or `tailwindcss/nesting`, `$gap` for postcss-simple-vars —
   compiles in either plugin order (a stylesheet that also holds another
   UXDSL mistake reports its first Sass construct); a Sass construct
   `uxdsl/postcss`'s own steps read does not, whatever the order: a token's
   `$variable` argument (`space($n)`) or a `$variable` holding a token or a
   responsive value (`$pad: space(2)`) fails as `UXD_SASS_CONTEXT`. Run that
   plugin in a PostCSS pass of its own before `uxdsl/postcss`, or move the
   file to `.uxdsl`.

   ```css
   .card { padding: density(2); }
   .card { gap: $gap; }  /* UXD_SASS_CONTEXT: a $variable reaching the plugin alone */
   ```

5. **Positions are where Dart Sass mapped the text.** An error still names the
   author's file, line and column, now at the start of the declaration or
   at-rule (`src/partial.uxdsl:3:3` where `3:12` used to point at the token),
   or, for a value Sass copied, where it was written (a `$variable`'s
   definition).
6. **A dotted near-miss keeps its suggestion in a declaration's value.**
   Through `compile()`, `color: palete(primary.main)` fails as
   `UXD_FUNCTION_UNKNOWN: palete() is not a function CSS or UXDSL knows; did
   you mean palette()?` at the declaration's start, as through the plugin
   alone, also in a declaration Sass never evaluates (a mixin nothing
   includes): correct the spelling to `palette(primary.main)`. Inside a Sass
   function that evaluates its argument (`rgb()`, `darken()`) it fails as that
   function's `UXD_SASS`, as `palette(primary.main)` does there. In a selector, an
   at-rule's prelude, a variable, a mixin's argument, a `@return`, or a
   `.scss`, `.sass` or `.css` file, Dart Sass cannot parse it and the error is
   `UXD_SASS: expected "(".`, located at the call.
7. **The file's extension decides how it is read.** A `.scss`, `.sass` or
   `.css` file (an entry, a `from`, a partial) reaches Dart Sass as written, so
   UXDSL's dotted tokens (`palette(primary.main)`) belong in `.uxdsl` files;
   a webpack rule that applied `uxdsl/webpack` to `.css` files should match
   `.uxdsl` instead.
8. **`compile()`'s result and options.** The new `sass` option,
   `{ silenceDeprecations?: string[], quietDeps?: boolean }`, is passed to Dart
   Sass (any other key is an error); `warnings` starts with Dart Sass's;
   `dependencies` lists every file Dart Sass loaded, and for
   `compile({ source, from })` it lists `from` first even when that file does
   not exist (it was `[]`).
9. **Regenerate the entry.** `npx uxdsl generate-entry`, with the options you
   used before, now writes one `@use '<path>.uxdsl' as <namespace>;` per file
   instead of `@import`, after a header that records the invocation; it warns
   once when it replaces an entry that listed its files with `@import`. The
   namespace is the file's path relative to `--src`. The files are listed in
   path order: a file whose name contains `theme-def`, `layout`, `app` or
   `variables` is no longer listed first, so name the files that must load
   first with `--first` (`--first theme-def,layout`). A file with the entry's
   file name in another directory is now listed; leave it out with `--exclude`
   when it is another entry. Run `generate-entry` once with your options to
   record them
   (`/* uxdsl generate-entry --src ./src --out ./src/uxdsl-entry.uxdsl */`);
   from then on `npx uxdsl generate-entry` with no arguments runs it again for
   the build's entry, and so does `build --watch` when a `.uxdsl` file is
   added or removed; an entry generated before has no such line, so the
   no-argument run uses the defaults for it, as before, and `build --watch`
   never rewrites it. Each file becomes its own Sass module. The `@import`
   entry gave every listed file one scope, so a file could read a `$variable`,
   mixin, function or `%placeholder` another file defined; after regenerating,
   such a file fails as `UXD_SASS` (`Undefined variable.`, `Undefined mixin.`,
   `The target selector was not found.`), or, in three cases, compiles
   differently without an error but with a `UXD_MODULE_ISOLATION` warning: a
   call to another file's `@function` stays in the CSS as written (warned at
   the call's declaration); a value an earlier file set for a variable that
   another file declares `!default` no longer applies (warned at the
   `!default` declaration when the earlier file emits no CSS of its own, as a
   settings file does; a module configured with `@use … with (…)` never
   warns, unless the value is `null`); and a project `@function` named like a
   UXDSL function (`space()`), warned at its definition when no call of the
   build reaches it, replaces the token only in a file that `@use`s its file
   `as *` (or `@import`s it), and in a call through the namespace
   (`helpers.space(2)`). The CSS is Dart Sass's either way. Give each file its own
   `@use` for what it reads:

   ```scss
   // src/card.uxdsl, which reads $brand from src/_variables.uxdsl
   @use './variables' as *;

   .card { color: $brand; }
   ```

   With `as *` the module's members keep their bare names. With a namespaced
   `@use` (`@use './variables';`, `@use './helpers';`), write each one
   through the namespace (`variables.$brand`, `helpers.double(4px)`): a bare
   variable or mixin fails there, but a function called by its bare name
   stays in the CSS as written, and one named like a UXDSL function stays the
   token, without an error: the first warns `UXD_MODULE_ISOLATION`, and so
   does the second when no call of the build reaches the function
   (`helpers.space(2)` in one file and a bare `space(2)` meant as the token
   warn nothing).

   A module that another file configures (`@use './variables' with (…)`)
   must be configured before anything loads it: put the configuring file
   first with `--first` (`generate-entry --first brand.uxdsl`) when the
   module comes first in path order (`_variables.uxdsl` before
   `brand.uxdsl`). A partial and a file of the same name side by side
   (`_card.uxdsl` and `card.uxdsl`) make the path ambiguous
   (`UXD_SASS: It's not clear which file to import`): rename one. A `.scss`
   file beside a `.uxdsl` file of the same name is not loaded, since each
   path names `.uxdsl`. The entry's CSS gains its new header lines, and a file
   that another listed file `@use`s is emitted once, where the `@import`
   entry emitted it twice. `init` writes the `@use` entry from the start.
10. **The CLI prints Dart Sass's frame and every warning.** A `UXD_SASS`
    error is followed by Dart Sass's frame and stack of your source, every
    line indented by two spaces. Under `--watch` every failed build, the
    first one included, prints `[uxdsl] build failed:` and its frame; a
    script that waited for `[uxdsl] Error:` from the first build of a watch
    session should wait for either. Every `compile()` warning now prints once
    per build as `[uxdsl] Warning: <file>:<line>:<column>: <text>`: expect
    Dart Sass's `[import]` deprecation for each `@import` of a partial until
    it becomes a `@use` (item 2). The build config's new `sass` key silences
    a type, `sass: { silenceDeprecations: ['import'] }`; a misspelled key,
    `sass` inside a `builds` entry, or `silenceDeprecations` or `quietDeps`
    written at the top level is now a configuration error that names the
    file.
11. **`--watch` follows every file Dart Sass loaded**, a `.scss` partial and a
    file outside the `watch` patterns included, and starts from the first
    build's dependency graph, so the first edit rebuilds only the entries
    that load the file. A `watch` pattern is still what notices a partial a
    build could not find when it is created: the default patterns match the
    `.uxdsl` files under the entry's directory, so add one to `watch` for a
    `.scss` partial or another directory.
12. **`uxdsl/vite` and `uxdsl/webpack` take `sass`**, with the same keys (an
    unknown one fails the load or the module), and their warnings now read
    `<file>:<line>:<column>: <text>`, the file relative to Vite's root or to
    webpack's `rootContext`.
13. **Six codes are retired.** A script, a test or a CI filter that looks
    for one of them should look for what reports it now:

    | Retired code | What reports it now |
    | --- | --- |
    | `UXD_SCSS_UNSUPPORTED` | Nothing: the construct is Sass, which Dart Sass compiles; where Dart Sass rejects it, its own `UXD_SASS` |
    | `UXD_NESTING_INVALID` | Nothing: `&__item` concatenates the parent selector (`.block__item`) |
    | `UXD_INCLUDE_ARGUMENT` | `UXD_SASS`, in Dart Sass's words (`Only 1 argument allowed, but 2 were passed.`) |
    | `UXD_IMPORT_CYCLE` | `UXD_SASS`: `Module loop: this module is already being loaded.` through `@use`, `This file is already being loaded.` through `@import` |
    | `UXD_VARIABLE_UNDEFINED` | Through `compile()`, `UXD_SASS: Undefined variable.`; with the PostCSS plugin alone, `UXD_SASS_CONTEXT` |
    | `UXD_VARIABLE_CONTEXT` | Through `compile()`, nothing: a `$variable` declared in a rule is Sass, scoped to that rule; with the PostCSS plugin alone, `UXD_SASS_CONTEXT` |

## beta.9 — the theme is emitted only at `@uxdsl theme;`

A stylesheet emits the theme — the `:root` token definitions and the theme's
Google Fonts `@import` — only where it writes `@uxdsl theme;`, itself or in a
file it loads (FEAT-010, DEC-06, MIG-B9-20). The `includeTheme` option, the
CLI's `includeTheme` config key and its `--include-theme`/`--no-include-theme`
flags are removed. A stylesheet without the marker compiles exactly as it did
with `includeTheme: false`.

1. **Write the marker once, in the global stylesheet.** A single entry, a
   Vite or webpack global `.uxdsl`, or a PostCSS-only `globals.css` that
   relied on the default emission now carries only its own rules. Write
   `@uxdsl theme;` once, at its top level, after the prelude (`@charset`,
   comments, `@layer` statements, `@import`s; in a Sass entry, after its
   `@use` rules):

   ```css
   /* the global stylesheet */
   @uxdsl theme;
   body { margin: 0; }
   ```

2. **A generated entry gets it from its theme file.** Run `uxdsl
   generate-entry` again (with no arguments it re-runs each recorded
   invocation; `build --watch` does it on the next add or remove): it writes
   `uxdsl-theme.uxdsl` next to the entry and loads it first. Commit that file
   with the entry. For a component entry whose CSS reads tokens another entry
   defines, add `--no-theme`. A file of your own named `uxdsl-theme.uxdsl`
   next to the entry is refused: rename it.
3. **Drop the option and the flags.** Remove `includeTheme` from
   `uxdsl.config.cjs` (top level and every `builds[]` entry — it is now an
   error, including the top-level form in a `builds` config, which used to be
   ignored without a word), from `compile()` calls, from `uxdsl/vite` and
   `uxdsl/webpack` options and from `postcss.config.js`
   (`'uxdsl/postcss': {}`). Passed to the plugin, `compile()`, Vite or
   webpack, it warns `UXD_OPTION_REMOVED` and is ignored; the CLI flags fail
   `build` and write nothing. The theme entry of a `builds` project writes the
   marker; the component entries leave it out, with no key.
4. **Read the new warning.** The CLI, `vite build` and the webpack loader warn
   `UXD_THEME_MARKER` once per build when no stylesheet reaches the marker
   while the CSS references `--uxdsl__` tokens (a build of plain CSS, or of
   CSS Modules only, says nothing), or when more than one stylesheet emits the
   theme — usually a marker in a partial several stylesheets load: keep it in
   the one global stylesheet. The Vite dev server reports only the second
   case; the PostCSS plugin alone neither, since it sees one file at a time.
5. **Expect a moved comment and a new message.** In a generated entry's CSS, a
   comment that opens the first listed file now follows the theme block, which
   keeps its place before the first rule. The CSS Module leak error now says
   to remove `@uxdsl theme;` from that entry. A script that reads
   `compile()`'s result can use its new `themeEmitted` field.

## beta.9 — breakpoint media queries: `@media (--<breakpoint>)`

A block that applies from a breakpoint up can name the breakpoint instead of
its width (FEAT-010, DEC-07, MIG-B9-30): `(--lg)` in an `@media` prelude
compiles to the theme's query for `lg`, `(min-width: 1024px)` in the base
theme, on both paths. A stylesheet whose `@media` preludes hold no `--`
compiles to the same bytes as before; a breakpoint name written without its
parentheses there, `@media --lg`, now fails as `UXD_BREAKPOINT_CONTEXT`.

1. **Replace a hand-written query that copies a breakpoint.** An
   `@media (min-width: 1024px)` written to match the theme's `lg` becomes
   `@media (--lg)`, and then follows the theme when `lg` moves. Keep a
   literal query for a deliberate local threshold (a 600px that is no
   breakpoint): it is compiled as written. In a `.uxdsl` file the block may
   sit inside the rule, with a directive in it; with `uxdsl/postcss` alone,
   put the rule inside the block.
2. **An undefined `(--name)` now fails.** A `(--name)` in an `@media`
   prelude that is neither a breakpoint of the theme nor a top-level
   `@custom-media` of the stylesheet used to pass through as a block no
   browser applies; it is now `UXD_BREAKPOINT_UNKNOWN`, with a suggestion.
   `(--xs)` (the base, which has no query) is `UXD_BREAKPOINT_CONTEXT`. With
   `uxdsl/postcss` alone each file is compiled on its own, so a custom media
   defined in another file is unknown there: define it in the file, or run a
   plugin that resolves it in the same PostCSS run.
3. **A project `@custom-media` named like a breakpoint is now applied, with
   a warning.** `@custom-media --lg (min-width: 900px);` at the top level of
   a stylesheet replaces the theme's `lg` for `(--lg)` in that stylesheet
   and warns `UXD_BREAKPOINT_SHADOWED` at the definition, which stays in the
   output. Remove it (or rename it, e.g. `--nav-wide`) to use the theme's
   `lg`; to move `lg` everywhere, change `breakpoints.lg` in the theme. With
   `postcss-custom-media` or `postcss-preset-env` in the chain, list
   `uxdsl/postcss` before them.
4. **`UXD_DIRECTIVE_CONTEXT` reads differently.** Its text no longer says
   directives "are not responsive": it shows
   `@media (--md) { .card { @ds-surface(…); } }`. A filter on the code is
   unaffected; one on the old text should match the code instead.

## beta.9 — a role's edge: `border` and `border-color`

In a Surface, Button or Input role, `border` names a Border token (the
edge's width and style, per breakpoint) and the new field `border-color`
paints it; on an Input, `underline` and `underline-color` are the same pair
for the bottom edge. The base roles are written that way (`border(1)` plus
the color each had), so with the base theme nothing looks different. A
project that never set a role's `border`, read one of the variables below or
changed `borders.0`/`borders.1` has nothing to do.

1. **A role's `border` written with its color: move the color to
   `border-color`.** The directive emits `border` and then `border-color`,
   so the role's `border-color` — the base role's when the theme gives none —
   colors the edge. A theme that wrote
   `"surfaces": { "contained": { "border": "2px solid palette(primary.dark)" } }`
   gets a 2px edge in the base role's `palette(surface.dark)`. Write the two
   fields:

   ```json
   {
     "borders": { "2": "xs(2px solid color(gray.300))" },
     "surfaces": {
       "contained": { "border": "border(2)", "border-color": "palette(primary.dark)" }
     }
   }
   ```

   ```css
   .card { @ds-surface(contained); }
   ```

   The same applies to a custom Surface role (it inherits `contained`'s
   `border-color`), to the `outlined` Button's `hover` and `selected`
   states, to the `contained` and `outlined` Inputs' `focus` and `invalid`
   states, and to `underline` on the `underline` Input, whose color is
   `underline-color`. A state the base role gives no `border-color`, such as
   a `contained` Button's `hover`, still takes a whole `border` value. A
   `border` declaration written in a stylesheet after the directive is not
   affected.
2. **Variables read by hand: follow the field.** The states that set only a
   color are named after it:

   | Before | Now |
   | --- | --- |
   | `--uxdsl__button__outlined-hover-border`, `…-selected-border` | `--uxdsl__button__outlined-hover-border-color`, `…-selected-border-color` |
   | `--uxdsl__input__contained-focus-border`, `…-invalid-border` (and `outlined`'s) | `--uxdsl__input__contained-focus-border-color`, `…-invalid-border-color` |
   | `--uxdsl__input__underline-focus-underline`, `…-invalid-underline` | `--uxdsl__input__underline-focus-underline-color`, `…-invalid-underline-color` |

   `--uxdsl__surface__contained-border` and `--uxdsl__surface__outlined-border`
   keep their names and now hold `var(--uxdsl__border__1)`; the color is in
   `--uxdsl__surface__contained-border-color` and
   `--uxdsl__surface__outlined-border-color`.
3. **`borders.0` and `borders.1` now reach the roles.** A theme that changed
   `borders.1` (2px from `md`, say) sees the `contained` and `outlined`
   Surfaces, the Buttons and Inputs built on them and the `underline`
   Input's bottom edge follow it; `flat` and the `underline` Input's other
   three sides follow `borders.0`. To keep a role at 1px, give it a token of
   its own (`"border": "border(hairline)"`, defined in `borders`).
4. **Surface roles `x` and `x-border` cannot coexist**: both would produce
   `--uxdsl__surface__x-border-color`, so the theme fails as
   `UXD_SURFACE_NAME_COLLISION`. Rename one.
5. **At run time**, `applyTheme` changes a `border-color` a role already
   has, and `borders`, live; a `border-color` given to a role or state that
   has none (`flat`, a `contained` Button's `hover`) adds a declaration, so
   it is `UXD_THEME_STRUCTURE`: put it in the theme file and rebuild.

## Antes de actualizar (cualquier versión)

Un cambio de versión puede cambiar defaults en familias que tu tema **nunca
declaró**, y ni `uxdsl theme --diff` ni `--strict` lo muestran: los dos sólo miran
las familias que tu proyecto menciona (así está documentado; no es un defecto).
`uxdsl theme` sin flags imprime el tema **efectivo** completo, todas las familias,
como JSON por stdout. Guárdalo antes y después, y compara:

```bash
npx uxdsl theme > effective.before.json
npm i -D uxdsl@<siguiente>
npx uxdsl theme > effective.after.json
diff effective.before.json effective.after.json
```

Medido con un proyecto cuyo tema sólo fija `typography_details.h1.fontWeight`,
actualizado de `0.5.0-beta.5` a `0.5.0-beta.6` desde el registro: la salida pasa
de 8 438 a 13 159 bytes y de 4 a 15 familias; el `diff` muestra, por ejemplo,
33 claves nuevas en `modes`, 43 nuevas y 5 cambiadas en `palette`, y en `fonts`
1 nueva, 2 cambiadas y 1 quitada — mientras `theme --diff` sólo lista las 78
filas de `typography_details`. (Tabla completa en el README de `uxdsl-cli`,
"Before you upgrade".)

**Lo que este flujo no ve:** compara el *tema*, no el CSS compilado. Un cambio en
cómo el compilador emite CSS a partir del mismo tema — por ejemplo el orden del
`@import` de Google Fonts corregido en `0.5.0-beta.8` — deja los dos archivos
idénticos. Esos cambios sólo los anuncia el
[CHANGELOG](../CHANGELOG.md): leer cada sección `### Visual changes` entre tu
versión y la nueva.

Con `UXDSL_DEBUG=1` definido, `uxdsl theme` añade líneas de descubrimiento a
stdout; no lo definas al guardar las instantáneas.

### Parches locales que ya no hacen falta

Si el proyecto parchea paquetes de UXDSL localmente (`patches/` con
patch-package, o similar), revisa esos parches al actualizar: un parche que
compensaba un defecto ya corregido deja de aplicar — y `patch-package` falla —
o, peor, sigue aplicando sobre código que ya cambió.

1. Antes de actualizar, lista `patches/` y anota qué corrige cada parche de un
   paquete `uxdsl-*` o `postcss-uxdsl`.
2. Después, si `patch-package` falla o el parche ya no tiene sentido, comprueba
   en la fuente **publicada** de la nueva versión (en `node_modules/`) si el
   comportamiento que parcheabas ya está ahí. Si lo está, borra el parche.

Ejemplo verificado: un parche para `uxdsl-cli@0.5.0-beta.1` que reenviaba
`includeTheme` y `references` de `uxdsl.config.cjs` al plugin sobra desde
beta.6 — el `compile()` de `uxdsl-core` publicado los reenvía. Comprobado con
`uxdsl-cli@0.5.0-beta.6` desde el registro: una config con
`includeTheme: false` compila sin `:root`, y un tema cuyo
`palette.primary.main` es `var(--host-token)` falla con `UXD_REFERENCE_MISSING`
sin `references` y compila con `references: { externalTokens: ['--host-token'] }`.
Esto no dice nada de otros parches: cada uno se comprueba igual, contra la
versión que instalas.

## beta.6 — MIG-B6-29: el tema por defecto cambió (publicado el 2026-09-23)

`DEFAULT_THEME` pasó de un subconjunto mínimo (4 familias de palette, 3
familias de fuente, sin `modes.dark` ni `fonts.google`) al JSON base completo
(`postcss-uxdsl/theme/base.json`) que antes sólo usaba el playground. Un
proyecto **sin tema propio** ve un cambio visual real al actualizar. Uno con
tema propio no ve cambio en ninguna clave que su propio tema ya declare —
`deepMergeTheme` sigue mezclando por clave; sólo lo que el proyecto nunca
mencionó cambia.

Para conservar el mismo `main`/`dark`/`contrast`/`ui`/`ui-2`/`code` de
beta.5, agregar este override (sustituye únicamente esas claves; todo lo
demás del JSON base —incluidas las 10 familias de palette nuevas, y las
siete familias densities/borders/radii/shadows/surfaces/buttons/inputs,
sin cambio de valor respecto a beta.5— sigue disponible pero simplemente
no lo usa ningún componente que sólo referencie
`primary`/`surface`/`neutral`/`error`). No es bit-a-bit idéntico a beta.5:
`primary`/`surface`/`neutral`/`error` ganan además variantes que beta.5
nunca definió (mezcla por clave, no hay forma de quitarlas): `light` en las
cuatro, más `contrast` en `neutral`, `dark`/`contrast` en `error` y
`paper`/`subtle` en `surface` — variables CSS de más, sin efecto visual
salvo que el propio proyecto empiece a referenciarlas a propósito. Tampoco
restaura el gris de `border(1..5)`: `colors.gray` 300/400/500/600 pasa de
`#d1d5db`/`#9ca3af`/`#6b7280`/`#4b5563` a `#CBD5E1`/`#94A3B8`/`#64748B`/
`#475569`; para conservarlo, añadir `colors.gray` con los valores de beta.5):

```json
{
  "palette": {
    "primary": { "main": "#7e22ce", "dark": "#581c87", "contrast": "#ffffff" },
    "surface": { "main": "#ffffff", "dark": "#dde5eb", "contrast": "#102a43" },
    "neutral": { "main": "#e2e8f0", "dark": "#cbd5e1" },
    "error": { "main": "#c61625" }
  },
  "fonts": {
    "google": [],
    "families": {
      "ui": "Inter, system-ui, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
      "ui-2": "Roboto, \"Helvetica Neue\", Arial, sans-serif",
      "code": "Menlo, \"SF Mono\", Monaco, Inconsolata, \"Roboto Mono\", \"Source Code Pro\", monospace"
    }
  }
}
```

`fonts.google: []` reemplaza el array completo (no lo vacía por partes) y
evita la petición real a Google Fonts que el nuevo default hace por defecto.

**Esta receta no cubre `typography_details`.** `DEFAULT_THEME.typography_details`
ya no viene de `typography-defaults.ts`'s `DEFAULT_TYPOGRAPHY` (ver más abajo);
viene del JSON base, con una forma de campos distinta (por ejemplo, `h1.lineHeight`
pasa de `xs(1.1) md(1.1)` a `xs(1.2) md(1.3)`; ningún rol trae ya
`textTransform`/`textDecoration`/`fontStyle`, y `fontFamily`/`marginBlockStart`/
`marginBlockEnd` llegan del rol `default` del JSON base — márgenes `"0"` — salvo
que el propio rol los declare). `typography-defaults.ts` se eliminó en beta.6
(MIG-B6-17); para recuperar el aspecto de beta.5, ver "`@ds-typo` emite sólo lo
que define el tema" más abajo.

**`modes.dark` no tiene receta de eliminación.** `deepMergeTheme` mezcla
objetos por clave y nunca borra una clave — no existe un valor de override
que quite `modes.dark` una vez que `DEFAULT_THEME` lo define (`modes: {}`
es un no-op, exactamente como no mencionar `modes` en absoluto: ver la
sección "Zero-config defaults" del README). Esto es una decisión explícita
del dueño de esta historia, no un vacío de esta guía. Lo único soportado:
- Fijar el modo claro en pantalla con `data-theme="light"` en `<html>` — el
  CSS de modo oscuro se sigue emitiendo (el selector `:root:not([data-theme='light'])`
  simplemente no aplica), no es una reducción de bytes, es una fijación visual.
- Si además se quiere que el modo oscuro sea visualmente un no-op (no sólo
  fijado, sino idéntico al claro), sobrescribir cada clave de
  `modes.dark.palette.<familia>` con el mismo valor que su
  `palette.<familia>` correspondiente — sigue emitiéndose el CSS, deja de
  cambiar nada visible.

## beta.6 — MIG-B6-01 (publicado el 2026-09-23)

No requiere cambiar el JSON ni el CSS: `modes` y `typography` legacy dejan de
producir avisos falsos de familia desconocida. Los roles custom de Palette,
fuentes y Typography siguen abiertos; `palete` sigue avisando y `fontsize`
en un rol tipográfico sigue fallando. No cambia `--strict-theme`.
Las herramientas pueden importar `KNOWN_THEME_FAMILIES` desde
`postcss-uxdsl/ds-runtime` desde beta.6, sin duplicar la lista. beta.5 no
lo exporta.

## Contexto beta.2

Beta.2 se publicó en npm el 2026-09-16.
El namespace `--uxdsl__` ya se introdujo en beta.1. Beta.2 añade defaults y
temas parciales; los helpers `space(7)`, `density(2)` y las directivas no cambian.

## De beta.1 a beta.2

1. Instalar versiones coordinadas:

   ```bash
   npm install -D uxdsl-cli@0.5.0-beta.2 postcss-uxdsl@0.5.0-beta.2
   npx uxdsl init
   ```

2. Conservar el build config existente (`entry`, `outFile`, `watch`). `init`
   añade solo archivos y scripts faltantes. Para proyectos nuevos genera
   `src/uxdsl-entry.uxdsl` sin imports legacy: el plugin emite los defaults.
   Un entry antiguo puede seguir importando los packs públicos. Si se retiran,
   revisar primero usos de selectores `.ds-typo`, colores o Palette ampliada
   proporcionados por esos packs; no eliminarlos ciegamente.

3. El tema es opcional. Un **tema parcial** contiene overrides; `resolveTheme`
   lo combina con defaults para obtener el **tema efectivo**. Objetos mezclan
   por clave; arrays, strings responsive y escalares reemplazan; `undefined`
   conserva defaults. **CSS legacy** es una entrada explícita de compatibilidad,
   no un parche JSON. Pasar los mismos overrides a CLI, PostCSS y runtime.

4. Para fuentes Next, elegir una de estas configuraciones:

   ```js
   // uxdsl.theme.config.cjs: fallback válido sin declarar externos
   module.exports = {
     fonts: { families: {
       ui: 'var(--font-geist-sans, Arial, sans-serif)',
       code: 'var(--font-geist-mono, ui-monospace, monospace)'
     } }
   };
   ```

   ```js
   // Alternativa: el host garantiza las variables durante render.
   module.exports = {
     theme: { fonts: { families: { ui: 'var(--font-geist-sans)' } } },
     references: { externalTokens: ['--font-geist-sans'] }
   };
   ```

   `references` del build config gana completo sobre el archivo de tema.
   PostCSS recibe `{ theme, references }`; runtime usa
   `generateThemeCss(theme, references)`. Declarar un externo permite validar,
   pero no crea ni carga la fuente: Next debe aplicar su clase/variable al DOM.

5. Si aún quedan nombres anteriores a beta.1, ejecutar primero el preview:

   ```bash
   node node_modules/postcss-uxdsl/scripts/codemod-namespace.js styles.css theme.json
   node node_modules/postcss-uxdsl/scripts/codemod-namespace.js --write styles.css theme.json
   npm run uxdsl:build
   ```

   Solo `--font-ui` y `--font-ui-2` se migran automáticamente (`--font-code`, de la
   familia plana `typography`, desapareció con esa familia en la fase 3 de estabilidad).
   `--font-geist-sans`, `--font-geist-mono` y fuentes personalizadas se preservan;
   usar `--map mapping.json` para fuentes propias de UXDSL y roles personalizados.
   Un mapping identidad protege un prefijo del host. Las claves lógicas y
   `theme.typography` plano permanecen; revisar sus consumidores manualmente.

6. Importar `../uxdsl.css` desde `src/app/layout.tsx`; ejecutar
   `npm run uxdsl:watch` junto a `next dev`. PostCSS por sí solo no vuelve a
   ejecutar el CLI ni descubre archivos nuevos. `npx uxdsl generate-entry`
   actualiza los imports tras agregar o quitar componentes.

Para CSS Modules, emitir el tema una vez en la entrada global y usar
`includeTheme: false` en módulos con los mismos overrides y `references`.
Sin overrides, ambas entradas usan defaults. No cargar CSS precompilado de
otra versión junto al tema nuevo.

> **Alcance de este documento:** describe la migración desde las versiones
> anteriores hacia beta.1 y las betas siguientes (beta.1 a beta.6 y beta.8
> publicadas con los cinco nombres anteriores; beta.7 nunca se publicó;
> `uxdsl@0.5.0-beta.9` es la primera versión del paquete único). Ver el
> historial de cambios en [`CHANGELOG.md`](../CHANGELOG.md) y el contexto
> completo (hallazgos, prioridades, estado de cada mejora) en el
> [monorepo, FEAT-002](https://github.com/rsantoyo-dev/uxdsl/blob/main/docs/features/FEAT-002-beta-migration-hardening.md).

## Qué cambió y qué no

Ningún cambio de esta ronda (MIG-01 a MIG-06) rompe sintaxis existente por
sí solo. Todo es aditivo u opt-in, excepto la validación de referencias
(MIG-03), que es un cambio de comportamiento: código que antes compilaba
generando CSS con `var()` sin resolver (silenciosamente inválido en el
navegador) ahora **falla el build** con un diagnóstico. Esa es la
intención de MIG-03, no un bug — pero es lo primero que vas a notar al
actualizar.

| Área | Antes | Ahora | Cambio de comportamiento |
| --- | --- | --- | --- |
| Spacing keys | `"space-1"` y `"1"` en el JSON emiten variables distintas (`--uxdsl__space__space-1` vs `--uxdsl__space__1`); density/radius apuntan solo a la forma sin prefijo | Solo la clave sin prefijo (`"1"`); `"space-1"` falla con `UXD_SPACING_KEY` indicando la clave a escribir (fase 3 de estabilidad; en beta.2 ambas formas convivían) | Corrección de bug, no sintaxis nueva |
| Entradas múltiples | Cada archivo compilado emite siempre `:root` completo (foundations, typography, density, shadows, edges, surfaces, buttons, inputs) | `includeTheme: false` en la opción del plugin desactiva esos ocho emisores para una entrada que solo consume tokens de otra | Opt-in; por defecto (`true`) no cambia nada |
| Referencias indefinidas | `var(--token-inexistente)` se emitía igual; el navegador simplemente no aplicaba la propiedad | Falla el build con `UXD_REFERENCE_MISSING`/`UXD_REFERENCE_CYCLE`, indicando la cadena completa de dependencia | Ver "Qué hacer si tu build empieza a fallar" abajo |
| `border(1..5)` | Requería que el tema definiera `colors.gray.{300,400,500,600}` manualmente, o las propiedades quedaban inválidas en silencio | Ese `gray` por defecto se mezcla automáticamente (tus shades ganan por clave si los definís) | Nadie necesita cambiar código; los temas que ya definían `colors.gray` siguen ganando |
| Tamaño de surface/button/input | `@ds-surface(role size)` fija padding y radius juntos; para radio/sombra distintos había que sobreescribir la propiedad a mano después del mixin | `@ds-surface(role size radius(key) shadow(key))` fija radio/sombra de forma independiente | Sintaxis nueva, opt-in; ver tabla de sintaxis abajo |
| Nombres de variables CSS | Cada familia usaba su propia forma: `--space-1`, `--radius-2`, `--surface-contained-padding`, `--h1-size`, y solo palette/color llevaban un namespace (`--ds__palette__primary-main`) | Todas las familias comparten `--uxdsl__<familia>__<clave>`: `--uxdsl__space__1`, `--uxdsl__radius__2`, `--uxdsl__surface__contained-padding`, `--uxdsl__typography__h1-size`, `--uxdsl__palette__primary-main` | Cambio publicado en `0.5.0-beta.1`; requiere migrar referencias directas y no mezclar CSS precompilado antiguo con el tema nuevo |

## Nombres de variables CSS (`--uxdsl__<familia>__<clave>`)

Cada variable CSS que este compilador genera o consume comparte una sola
forma: `--uxdsl__<familia>__<clave>`. Esto es una centralización (todo
pasa por `src/naming.ts`), no un cambio de sintaxis del DSL — `palette()`,
`space()`, `@ds-surface`, etc. y las claves lógicas del tema (`theme.spacing`,
`theme.palette`, ...) no cambian.

| Familia | Ejemplo anterior | Ejemplo actual |
| --- | --- | --- |
| Spacing | `--space-1` | `--uxdsl__space__1` |
| Density | `--density-1` | `--uxdsl__density__1` |
| Radius | `--radius-2` | `--uxdsl__radius__2` |
| Border | `--border-1` | `--uxdsl__border__1` |
| Shadow | `--shadow-2` | `--uxdsl__shadow__2` |
| Surface | `--surface-flat-padding` | `--uxdsl__surface__flat-padding` |
| Button | `--button-contained-hover-bg` | `--uxdsl__button__contained-hover-bg` |
| Input | `--input-outlined-focus-border` | `--uxdsl__input__outlined-focus-border` (desde beta.9, `--uxdsl__input__outlined-focus-border-color`: ver "beta.9 — a role's edge") |
| Typography | `--h1-size` | `--uxdsl__typography__h1-font-size` (fase 3 de estabilidad: el sufijo es el nombre de la propiedad CSS; en beta.1 era `-size`) |
| Font family | `--font-ui` | `--uxdsl__font__ui` |
| Palette | `--ds__palette__primary-main` | `--uxdsl__palette__primary-main` |
| Color | `--ds__color__gray-300` | `--uxdsl__color__gray-300` |

Si tu propio CSS lee o escribe alguna de estas variables directamente
(por ejemplo, `getComputedStyle(el).getPropertyValue('--h1-size')`, o un
`element.style.setProperty('--surface-contained-padding', ...)` fuera del
runtime de UXDSL), actualizá esas referencias al nuevo nombre — este
compilador ya no emite la forma anterior. La única excepción es
`theme.typography` (el mapa plano, no `theme.typography_details`): su
clave JSON pasa a ser el nombre de variable tal cual (`{ typography: {
"h1-size": "2rem" } }` sigue emitiendo `--h1-size: 2rem;`), porque ese
nombre lo elegiste vos, no este compilador.

## Tabla de sintaxis: anterior → equivalente nuevo

| Sintaxis anterior | Equivalente nuevo | Notas |
| --- | --- | --- |
| `spacing: { "space-1": "4px" }` | `{ "1": "4px" }` | Desde la fase 3 de estabilidad el prefijo `space-` falla con `UXD_SPACING_KEY`; en beta.2 ambas formas convivían |
| Un solo archivo con `theme` + componentes | Un archivo con `includeTheme: true` (o sin la opción) + N archivos con `includeTheme: false` y el mismo objeto `theme` | Ver "Guía de 5 entradas" abajo |
| `@ds-surface(contained 2); border-radius: radius(4);` | `@ds-surface(contained 2 radius(4));` | El codemod (`npm run codemod:size-overrides`) automatiza este caso puntual |
| `@ds-button(role size); box-shadow: shadow(1);` | `@ds-button(role size shadow(1));` | Mismo codemod, mismo caso para button/input |
| Colores de `border(1..5)` importados por separado | Nada que hacer si usás los presets por defecto | Si tu tema reemplaza las 5 claves de `borders`, la dependencia de `gray` deja de aplicarse — no hace falta declarar nada |

### Casos sin equivalencia exacta

- **Tamaños compuestos o "recetas" configurables** (por ejemplo, un `size`
  que además ajuste tipografía o densidad de ícono) no están soportados.
  Solo `radius()`/`shadow()` son overridables (a 2026-09-28).
- **`includeTheme: false` sin pasar `theme`** usa defaults desde beta.2; desde
  beta.6, el plugin antes descubre el tema del proyecto en `configRoot` (ver
  MIG-B6-19 abajo). Si hay overrides, compartirlos con la entrada global para que ambas
  compilaciones validen contra el mismo tema efectivo.
- **Migración automática cuando el manual override no es una llamada
  `radius()`/`shadow()` pura** (un literal, `calc()`, o una expresión
  responsive), cuando hay más de una declaración candidata en la regla, o
  cuando tiene `!important` — el codemod deliberadamente no toca esos
  casos; hay que decidirlos a mano (ver más abajo).

## Guía de 5 entradas (tema + 4 paneles con CSS Modules)

```js
// theme.entry.uxdsl — compilado con includeTheme: true (o sin la opción)
uxdsl({ theme, includeTheme: true })

// panel-a.module.uxdsl, panel-b.module.uxdsl, ... — mismo theme, sin :root propio
uxdsl({ theme, includeTheme: false })
```

Puntos clave:

- Las cinco entradas deben compilarse con el **mismo objeto `theme`**
  (mismos breakpoints, misma escala de spacing, mismo palette) — de lo
  contrario los nombres de variable pueden no coincidir entre entradas.
- Con `includeTheme: false`, la validación de referencias de esa entrada se
  hace automáticamente contra lo que la entrada de tema emitiría — no hace
  falta pasar `references.css` a mano para ese caso.
- Ningún panel vuelve a declarar `:root`, así que un loader de CSS Modules
  en modo estricto (que rechaza `:root` como selector "impuro") no debería
  fallar. Esto está verificado a nivel de compilación PostCSS
  (`test/include-theme.test.js`) y con Next.js + `css-loader` desde tarballs
  (`verify:cssmodules-build`), con control negativo y estilos computados en Chrome.

### Desde beta.3: lo mismo, vía `uxdsl-cli` (`builds`)

Hasta beta.2, reproducir esta guía con el CLI (en vez de llamar al plugin
directamente) requería correr `uxdsl build` cinco veces — `includeTheme` no
llegaba del CLI al plugin (era el guard que FEAT-004 identificó y cerró).
Desde beta.3, un `builds` array en `uxdsl.config.cjs` compila las cinco
entradas de una sola invocación, contra el mismo `theme`/`references`/
`breakpoints` compartido:

```js
// uxdsl.config.cjs
module.exports = {
  builds: [
    { entry: './src/theme.uxdsl', outFile: './src/theme.css' }, // includeTheme: true es el default
    { entry: './src/panel-a.module.uxdsl', outFile: './src/panel-a.module.css', includeTheme: false },
    { entry: './src/panel-b.module.uxdsl', outFile: './src/panel-b.module.css', includeTheme: false },
    { entry: './src/panel-c.module.uxdsl', outFile: './src/panel-c.module.css', includeTheme: false },
    { entry: './src/panel-d.module.uxdsl', outFile: './src/panel-d.module.css', includeTheme: false },
  ],
};
```

`builds` no se combina con `entry`/`outFile` de nivel superior. Cada entrada
se compila en memoria antes de escribir cualquier archivo, así que un error
en una no deja a las demás a medio escribir. `--include-theme`/
`--no-include-theme` siguen disponibles y, cuando se pasan, anulan el
`includeTheme` de **todas** las entradas por igual. `uxdsl theme --diff`
muestra qué valores del tema resuelto vienen del proyecto y cuáles de
`DEFAULT_THEME`; `--strict` falla si alguna familia que declaraste quedó
parcialmente completada por defaults. Detalles completos en el
[README de uxdsl-cli](../../uxdsl-cli/README.md) y en
[FEAT-004](../../../docs/features/FEAT-004-beta3-cli-plugin-parity.md).

### Desde beta.4: sin pasos de migración, tres frictions menos

beta.4 ([FEAT-005](../../../docs/features/FEAT-005-beta4-zero-friction-cli.md))
no cambia contratos existentes — es aditivo y opt-in en los tres puntos:

- `uxdsl build --strict-theme` (o `strictTheme: true` en `uxdsl.config.cjs`)
  hace la misma pregunta que `uxdsl theme --strict`, pero como gate de
  build/watch — falla antes de escribir nada si una familia declarada quedó
  parcialmente heredada del default. Por defecto sigue en `false`, así que
  ningún proyecto existente empieza a fallar por actualizar el CLI.
- Editar un módulo que `uxdsl.config.cjs`/`uxdsl.theme.config.cjs` requiere
  transitivamente (`module.exports = require('./real-config.js')`, o un
  tema que lee `require('./theme-data.json')`) ahora dispara rebuild en
  `uxdsl watch` por sí solo — antes solo el archivo de nivel superior
  estaba vigilado.
- `uxdsl init --multi` scaffoldea la forma de "Guía de 5 entradas" de
  arriba directamente (`builds` con una entrada de tema y un panel de
  ejemplo), en vez de escribirla a mano.

### Desde beta.5: `--strict-theme` con alcance por familia

beta.5 ([FEAT-006](../../../docs/features/FEAT-006-beta5-scoped-strict-theme.md))
corrige un falso positivo real de `--strict-theme`/`uxdsl theme --strict`:
declarar solo `typography_details.h2.fontSize` (un override parcial por
clave, el uso previsto) marcaba **toda** la familia como incompleta —
y lo mismo le pasa al ejemplo de `palette.primary.main` de la sección
"Zero-config defaults" del README de este paquete. Si usás `--strict-theme`
en CI, acotalo a las familias que de verdad querés completas:

```bash
uxdsl build --strict-theme=palette,breakpoints
```

`strictTheme: true`/`--strict-theme` sin acotar siguen funcionando
exactamente igual que en beta.4 — no hace falta cambiar nada si no usabas
el flag, o si tu tema ya especifica cada familia por completo. Además,
`uxdsl build`/`watch` ahora avisan (sin fallar el build) si una familia de
tema top-level es desconocida — antes ese aviso solo lo veía el editor del
playground. beta.5 también avisaba de claves desconocidas *dentro* de
`typography_details`/`palette`/`fonts.families`; ese segundo aviso era un
falso positivo y beta.6 lo retira (ver abajo).

### Desde beta.6: sin warnings falsos en registros abiertos

beta.6 ([FEAT-007](../../../docs/features/FEAT-007-beta6-pre1-foundations.md),
MIG-B6-01) elimina el aviso `Unknown <familia> key` que beta.5 introdujo
para `typography_details`, `palette` y `fonts.families`. Esas tres
familias son **registros abiertos**: el nombre de cada role o tag lo
define tu proyecto y se compila igual, esté o no en los defaults mínimos
del paquete. El aviso comparaba contra las claves de `DEFAULT_THEME` —
que es un fallback para no romper en zero-config, no un catálogo de
nombres permitidos — así que cualquier tema con una paleta más rica que
las 4 roles por defecto (o una fuente propia, o un tag tipográfico
propio) recibía en cada build un aviso incorrecto de que su tema "no se
compilará", sin flag que lo pidiera.

No hay pasos de migración: si veías esos avisos, desaparecen. Lo que
sigue igual:

- el aviso de familia top-level desconocida (`palete` por `palette`)
  sigue existiendo — ese conjunto sí es cerrado;
- un campo mal escrito dentro de un tag tipográfico (`fontsize` por
  `fontSize`) sigue siendo error duro `UXD_TYPO_FIELD`, no un aviso;
- `--strict-theme` y su alcance por familia no cambian.

### Desde beta.6: flags del CLI estrictos (MIG-B6-22)

beta.6 corrige tres formas en las que `uxdsl-cli` aceptaba un flag mal
escrito o un valor inválido en silencio, en vez de fallar:

- **Un flag desconocido, o de otro comando, ahora falla.**
  Un script que hoy pasa `--strict-thme` (typo) o `--strict` a `build`
  (ese flag es de `theme`, la forma correcta es `--strict-theme`) dejaba de
  aplicar esa opción sin ningún aviso; ahora falla con exit 1 y "Unknown
  option ...", más "Did you mean ...?" cuando hay un flag cercano (`--strict`
  en `build` no lo tiene). Revisá tus scripts de build/CI si usan
  flags que nunca existieron o que pertenecen a otro comando — antes
  "funcionaban" porque `uxdsl` los ignoraba.
- **`--include-theme=false`/`=true` ahora sí surten efecto.** Antes solo
  la forma sin `=` (`--include-theme`/`--no-include-theme`) cambiaba algo;
  `--include-theme=false` se leía como texto y cambiaba, en la práctica,
  el criterio de omitir la tabla. Si tu build dependía de que
  `--include-theme=false` **no** desactivara el tema (comportamiento
  previo, no documentado como contrato), usá `--no-include-theme`
  explícitamente para conservar el tema.
- **`--strict-theme=true`/`--strict-theme=false` (y `theme --strict=...`)
  ahora significan lo mismo que la forma sin `=`.** Antes se interpretaban
  como una familia de tema llamada literalmente "true"/"false" (que nunca
  existe, así que el chequeo no hacía nada). Un proyecto que ya pasaba
  `--strict-theme=true` esperando el chequeo completo empieza a recibirlo
  de verdad a partir de beta.6 — puede que un build que antes pasaba en
  silencio ahora falle con una familia parcial real; ver la sección
  "`--strict-theme` con alcance por familia" arriba para acotarlo.
- **Un nombre de familia inválido en `--strict-theme`/`--strict`/
  `strictTheme` falla con sugerencia** (`Unknown theme family "pallete"...
  Did you mean "palette"?`) en vez de aceptarse y no comprobar nada.
- **Una coma suelta en la lista de familias también falla.**
  `--strict-theme=,` o `--strict-theme=palette,,fonts` antes descartaban el
  elemento vacío en silencio (el primer caso, sin ninguna familia real,
  terminaba desactivando el chequeo por completo); ahora fallan con "A
  family list cannot contain an empty entry". `--include-theme=0`/`=1`
  fallan igual que `=banana` — antes se leían como texto y se ignoraban.
  Si tu proyecto tiene un `postcss-uxdsl` anterior a beta.6 (sin el
  registro de familias), acotar `--strict-theme`/`--strict` a familias
  específicas falla pidiendo actualizar el paquete, en vez de aceptar
  cualquier nombre sin validarlo; la forma sin acotar (`--strict-theme`
  a secas, o `=false`) sigue funcionando igual.

Ningún cambio afecta la semántica de `--strict-theme` en sí (qué cuenta
como "familia parcialmente heredada de los defaults") — solo qué formas de
escribir el flag el CLI reconoce y valida. Ver la sección "Strict flag
parsing" del [README de uxdsl-cli](../../uxdsl-cli/README.md) para la
tabla completa de formas aceptadas por flag.

### Desde beta.6: cero salidas silenciosas del lenguaje (MIG-B6-14)

beta.6 corrige tres casos en los que la salida no reflejaba la entrada, y
nadie avisaba (los dos primeros puntos), y cambia dos cosas más:

- **Una directiva (`@ds-typo`/`@ds-surface`/`@ds-button`/`@ds-input`) que no
  es hija directa de la regla que estiliza ahora falla** con
  `UXD_DIRECTIVE_CONTEXT` en vez de compilar sin cambios y que el navegador
  la descarte en silencio junto con todo lo que había adentro. Esto incluye
  la directiva en la raíz del documento y una directiva anidada dentro de
  `@media`/`@supports` bajo la regla — las directivas no son responsive por
  sí mismas; poné el valor responsive en cada propiedad
  (`padding: xs(1rem) md(2rem);`), no en la directiva. Un at-rule del
  namespace reservado `ds`/`ds-*` que no es ninguna de esas cuatro
  directivas (un typo, o un alias que nunca existió como `@ds-h1`/`@ds(h1)`)
  falla como `UXD_DIRECTIVE_UNKNOWN`, con sugerencia cuando hay una
  directiva real a distancia de edición 1. Si tu build tenía contenido con
  este error — un componente real de este mismo repo lo tenía
  (`@ds-surface nombre-de-clase { ... }` en vez de `.nombre-de-clase { ... }`,
  ver el commit de esta story) — sus estilos nunca llegaron al navegador;
  corregilo a la sintaxis de regla normal.
- **Una función de nivel superior que no es un breakpoint configurado ni una
  función CSS conocida ahora falla** con `UXD_BREAKPOINT_UNKNOWN` cuando
  aparece junto a una función de breakpoint real en el mismo valor, o está a
  distancia de edición 1 de un breakpoint configurado —
  `padding: xs(1rem) xxl(2rem);` con `xxl` no configurado, o
  `padding: xd(1rem);` a secas. Antes compilaba con el texto inválido tal
  cual. La lista de funciones CSS conocidas (`KNOWN_CSS_FUNCTIONS` en
  `./language`) se consulta antes que la distancia de edición, así que
  `log(...)` nunca se confunde con un typo de `lg`.
- **`color()` ahora distingue un token de la sintaxis nativa por la forma
  del primer argumento**, no por una lista fija de espacios de color:
  `color(from red srgb r g b / 0.5)` y `color(display-p3 1 0 0)` pasan sin
  cambios; `color(primary)`/`color(blue.500)` siguen siendo tokens. Si tu
  build fallaba antes con `UXD_TOKEN_KEY: Expected a token key.` al usar
  sintaxis de color relativo o un espacio de color que esa lista fija no
  cubría, ahora compila.
- **Un `$var` con una expresión responsive se expande igual con el plugin
  usado solo**, no solo desde el CLI: `$gap: xs(1rem) md(2rem); .a { gap:
  $gap; }` produce el valor base más el `@media`, en vez de compilar el
  texto sin expandir `gap: xs(1rem) md(2rem);` (CSS inválido, sin error).

Ninguno de esos tres casos (los dos primeros puntos) altera el resultado de una compilación
que ya era correcta — solo convierten una salida silenciosamente inválida en
un error accionable. Revisá tu contenido `.uxdsl` si alguno de estos errores
aparece al actualizar: probablemente ya estaba mal, solo que nadie lo veía.

### Desde beta.6: un solo `compile()` compartido entre `uxdsl-cli` y `uxdsl-core` (MIG-B6-18)

`uxdsl-cli` ya no arma su propio pipeline PostCSS in-line; ahora llama al
`compile()` de `uxdsl-core`, el mismo que usan desde beta.6 los
adaptadores de Vite y Webpack (MIG-B6-20, abajo). `uxdsl-core` en sí mismo pasó de un inliner
de `@import` basado en strings (que cortaba comentarios línea por línea,
sin entender `url(...)` ni bloques `/* */`) a un pipeline real basado en
`postcss-scss`/`postcss-import`/`postcss-advanced-variables`. Esto no
cambia la sintaxis `.uxdsl` ni las opciones del CLI — cambia qué builds que
antes compilaban en silencio ahora fallan, o qué salidas que antes se
corrompían en silencio ahora salen intactas:

- **Un `@import` inexistente ahora falla** con un error ubicado (archivo y
  línea de origen, más `Failed to find '...' in [...]`), en vez de dejar la
  línea `@import` sin resolver en la salida (CSS inválido, sin ningún
  error).
- **Un ciclo de `@import` real (`a.uxdsl` → `b.uxdsl` → `a.uxdsl`) ahora
  falla siempre**, nombrando la cadena completa de archivos, en vez de
  duplicar el contenido una vez en silencio.
- **Un `url(...)` sin comillas que contiene `//`** (por ejemplo
  `background: url(https://ejemplo.com/a.png);`) y **un comentario de
  bloque `/* ... */` que contiene una URL** ya no se corrompen: el inliner
  anterior cortaba todo lo que seguía a un `//` en cada línea, sin entender
  que estaba dentro de un `url()` o de un comentario de bloque.
- Un comentario `//` real (fuera de cualquier `url()`) se sigue eliminando
  de la salida, como lo haría un compilador Sass real.

`processUxdsl(source, options)` de `uxdsl-core` conserva su firma y su
`Promise<string>`; `compile(input, config)` es una exportación nueva. Ver
[`uxdsl-core`'s README](../../uxdsl-core/README.md#compileinput-config)
para su contrato completo.

### Desde beta.6: el plugin descubre el tema del proyecto solo, y `init` deja de escribir `breakpoints` (MIG-B6-19)

Usado directamente (por ejemplo desde el `postcss.config.js` propio de un
proyecto Next.js), el plugin ya no valida siempre contra el tema por
defecto. Si se omite `theme`, busca un `uxdsl.theme.config.{cjs,js,json}` o
`uxdsl.theme.json` convencional en `configRoot` (por defecto
`process.cwd()`) — el mismo descubrimiento que `uxdsl-cli` siempre tuvo,
ahora compartido vía `postcss-uxdsl/config`. Si tu `postcss.config.js`
necesitaba pasar `theme` a mano porque el tema real vivía en un archivo así,
ya no hace falta: quitalo y dejá que el plugin lo descubra, o pasá
`discoverTheme: false` si preferís seguir validando contra el tema por
defecto a propósito.

Quien use `postcss-uxdsl/config` directamente (un adaptador de bundler, o
una integración propia) encuentra ahí `findThemeConfigPath`,
`loadThemeConfigAsync`/`loadThemeConfigSync`, `discoverThemeAsync`/
`discoverThemeSync`, `normalizeThemeExport` y `warnIfLooksLikeBuildConfig` —
la misma resolución que antes vivía sólo dentro de `uxdsl-cli`. La versión
sync (la que usa el plugin) rechaza un archivo de tema que exporta una
función async, con un mensaje que indica pasar `theme` ya resuelto en su
lugar.

Aparte, `uxdsl init` ya no escribe `breakpoints:` en el `uxdsl.config.cjs`
que genera. Si tenías un `uxdsl.config.cjs` generado por una versión
anterior con el mapa completo de breakpoints por defecto copiado ahí, y
también declarás `breakpoints` en tu `uxdsl.theme.config.*`, ese
`uxdsl.config.cjs` viejo va a seguir ganando clave por clave (sin cambios de
precedencia) — pero ahora vas a ver un aviso una vez, nombrando los dos
archivos, en vez de que el valor del tema desaparezca en silencio. Si el
tema es la fuente real, borrá `breakpoints` de `uxdsl.config.cjs` para que
el aviso desaparezca y el tema mande.

### Desde beta.6: Vite y Webpack entregan CSS real, no un `<style>` inyectado en runtime (MIG-B6-20)

**`vite-plugin-uxdsl`:** un `import './panel.uxdsl'` ya no compila a un módulo
JS que inserta un `<style>` en `document.head` en tiempo de ejecución. Ahora
compila a un id que Vite reconoce como CSS, así que `vite build` extrae un
`.css` real, el HMR es el nativo de Vite (no uno propio) y SSR recibe un
módulo vacío en vez de un `typeof document !== 'undefined'` que nunca era
`true` en el servidor. Si tu código hacía `import css from './panel.uxdsl'`
esperando el string compilado, cambialo a
`import css from './panel.uxdsl?inline'` — el mismo sufijo que ya usa
cualquier import CSS de Vite. Se eliminó también la inyección automática de
los packs legacy `default-*.css`/`.uxdsl` (tema, spacing, colors,
typography, densities, radii, shadows, borders, surfaces, inputs, buttons):
el `compile()` que corre ahora ya emite las mismas definiciones globales
cuando `includeTheme` es `true` (el default), así que esos packs nunca
hicieron falta para un proyecto usando el compilador real. El modo
`scss: 'auto'` (activado en silencio si el proyecto tenía `sass` instalado
por cualquier motivo) se eliminó; `scss: 'on'` sigue andando igual, ahora
como opción explícita únicamente. El plugin también descubre
`uxdsl.theme.config.*`/`uxdsl.theme.json` del proyecto solo, igual que
`uxdsl-cli` (ver la sección de MIG-B6-19 arriba) — si le pasabas `theme`
manualmente sólo para que compile contra el tema real, ya no hace falta.

**`uxdsl-webpack-loader`:** encadenalo antes de `css-loader` (con
`style-loader` o `MiniCssExtractPlugin.loader` delante de ese) — antes
devolvía `module.exports = "css compilado como string"`, que `css-loader`
no podía interpretar como CSS real en absoluto. El loader ahora también
llama a `this.addDependency()` por cada parcial importado (y por el archivo
de tema descubierto), así que el caché y el modo watch de Webpack ven sus
ediciones; antes no los veían en absoluto. Las opciones llegan por
`this.getOptions()` (la API real de Webpack 5), no por `this.query`.

**Los cuatro caminos (CLI, `uxdsl-core` usado directo, Vite, Webpack)**
ahora comparten exactamente el mismo `compile()` y dan el mismo CSS para la
misma entrada y el mismo tema — verificado en `fixtures/parity/`. Un efecto
colateral real de unificar Webpack sobre `compile({ source, from })`: un
ciclo de `@import` alcanzado sólo por ese camino (nunca por `{ entry }`) no
fallaba antes de esta story, aunque sí fallaba correctamente vía `{ entry }`
desde MIG-B6-18 — corregido en el mismo cambio, para los cuatro caminos por
igual.

### Desde beta.6: `uxdsl watch` sobrevive errores, escribe sólo lo que cambió, y recompila selectivamente (MIG-B6-23)

Antes, un error de compilación inicial (o un `uxdsl.config.cjs`/tema roto
al arrancar) terminaba el proceso — con `concurrently
--kill-others-on-fail`, eso además tumbaba el `next dev`/`vite`/etc. que
corría en paralelo. Ahora `uxdsl watch` (y `uxdsl build --watch`) imprime
el error y sigue vigilando: un config roto se recupera solo al corregirlo,
sin reiniciar el proceso. `uxdsl build` sin `--watch` no cambia — sigue
saliendo con código 1 ante cualquier error, como siempre.

Cada rebuild ahora también:

- **Escribe sólo lo que cambió, atómicamente.** Una entrada cuya salida
  compilada es idéntica byte a byte a la que ya está en disco no se
  reescribe — mismo mtime, mismo inode — en vez de reescribirse siempre.
  Si tenías un flujo que dependía de que el archivo *siempre* se
  reescribiera (por ejemplo, para forzar un reload en una herramienta que
  no mira el contenido), ese comportamiento cambió a propósito: es
  exactamente lo que evita que un HMR externo recargue hojas de estilo que
  no cambiaron.
- **Recompila sólo las entradas afectadas** en un `builds` con más de una
  entrada — editar un parcial que sólo importa la entrada B ya no
  recompila (ni reescribe) la entrada A. Editar el config, el tema, o
  cualquier `require()` de cualquiera de los dos sigue recompilando todo,
  como corresponde a algo compartido entre entradas.

Ninguno de los dos cambios altera qué CSS final produce una entrada dada —
sólo cuándo y con qué frecuencia se escribe a disco, y cuáles otras
entradas un cambio dispara.

### Desde beta.6: una entrada `.module.css` que emitiría `:root` ahora falla antes de escribir (MIG-B6-24)

En un `builds` con una entrada de tema y varios paneles CSS Modules, una
entrada cuyo `outFile` termina en `.module.css` pero cuyo `includeTheme`
efectivo sigue siendo `true` (u otra vía, como un import legacy, sigue
introduciendo `:root`/`#uxdsl-bp-meta`) ahora falla, antes de escribir nada,
en vez de compilar en silencio un archivo que Next.js (u otro loader de CSS
Modules) rechaza igual en tiempo de build real ("Selector :root is not
pure"). El mensaje nombra la entrada exacta y sugiere el fix:

```
[uxdsl] Error: builds[1] (src/panel.module.css): this entry would emit :root and #uxdsl-bp-meta, which CSS Modules reject ("Selector :root is not pure"). Set includeTheme: false for component entries.
```

Si tu `uxdsl.config.cjs` nombra la entrada de tema compartida con sufijo
`.module.css` (por ejemplo, `theme.module.css`, para mantener una
convención de nombres uniforme con los paneles), renombrala sin ese sufijo
— `theme.css` — y dejá `.module.css` sólo para las entradas
`includeTheme: false` que de verdad se importan como CSS Modules. La
detección es sobre el CSS ya compilado (un selector real, vía parseo, no
una búsqueda de texto), así que un comentario o un `content: ":root"` en
tu propio CSS nunca la dispara.

Por separado, más de una entrada emitiendo el tema (con cualquier nombre de
archivo) ahora avisa una sola vez, sin fallar — normalmente es un error de
configuración, no necesariamente algo que rompa un CSS Modules build:

```
[uxdsl] Warning: 2 entries emit the theme (builds[0], builds[1]); usually only one theme entry should.
```

## Qué hacer si tu build empieza a fallar con `UXD_REFERENCE_MISSING`

1. Leé la cadena completa del mensaje (`consumer -> ... -> token`): te dice
   exactamente qué propiedad, en qué archivo/línea, depende de qué
   variable indefinida.
2. Si el token es tuyo (por ejemplo `--uxdsl__palette__brand-secondary` de un
   `palette(brand-secondary)` que escribiste), definilo en el tema
   (`theme.palette.brand = { secondary: '...' }`).
3. Si el token lo genera un preset por defecto que no usás con esa forma
   (por ejemplo cambiaste todos los `borders[1..5]` pero uno quedó sin
   override), revisá que el override esté completo.
4. Si el token lo provee una hoja de estilos externa que vos mismo
   escribiste (no generada por UXDSL), declaralo explícitamente:
   `references: { externalTokens: ['--mi-variable'] }`.
5. Si necesitás una migración gradual antes de resolver todo, `references:
   { mode: 'warn' }` imprime los mismos diagnósticos como warnings en vez
   de fallar el build — pensado como paso intermedio, no como
   configuración final.

## Codemod: `radius()`/`shadow()` en argumentos de mixin

Parado en `packages/postcss-uxdsl` (o en la raíz de este paquete si lo
instalaste solo):

```bash
# Vista previa (no escribe nada)
npm run codemod:size-overrides -- src/**/*.uxdsl

# Aplica los cambios
npm run codemod:size-overrides -- --write src/**/*.uxdsl

# Equivalente directo
node scripts/codemod-size-overrides.js [--write] <archivos...>

# Desde un proyecto que tiene el paquete instalado (rutas relativas al proyecto)
node node_modules/postcss-uxdsl/scripts/codemod-size-overrides.js [--write] <archivos...>
```

Qué hace: busca `@ds-surface(role size)` (o `@ds-button`/`@ds-input`)
seguido, en la misma regla, por una declaración `border-radius: radius(N);`
y/o `box-shadow: shadow(N);` posterior al mixin — y las funde en
`@ds-surface(role size radius(N) shadow(N))`, eliminando la declaración
manual redundante.

Es **idempotente**: correrlo dos veces sobre el mismo archivo no produce
cambios la segunda vez. Preserva comentarios, el resto de las
declaraciones, y el orden. Nunca inventa un tamaño ni descarta información
— los siguientes casos se reportan como `SKIPPED` para revisión manual en
vez de tocarse:

- Más de una declaración `border-radius`/`box-shadow` candidata en la
  misma regla.
- El valor no es una llamada `radius()`/`shadow()` pura (un literal,
  `calc()`, una expresión responsive).
- La declaración tiene `!important` (el argumento del mixin no puede
  expresarlo).
- Hay una segunda llamada a `@ds-surface`/`@ds-button`/`@ds-input` en la
  misma regla antes de la declaración candidata — la declaración se asigna
  a la llamada más cercana, nunca a una anterior.
- Una declaración `border-top-left-radius` (u otra esquina, incluidas las
  lógicas `border-start-start-radius`, etc.) queda entre el mixin y el
  `border-radius` candidato — fundir el shorthand ahí cambiaría cuál gana
  en esa esquina.
- Una declaración `all` (`all: initial`, `all: unset`, `all: revert`, ...)
  queda entre el mixin y la declaración candidata — `all` resetea
  cualquier propiedad, así que mover el radio/sombra al argumento del
  mixin (que corre *antes* del `all`) haría que ese `all` posterior lo
  borre, cuando hoy la declaración manual corre *después* del `all` y
  sobrevive.
- Una regla o at-rule anidada (`@media`, `@supports`, `&:hover`, etc.)
  queda entre el mixin y la declaración candidata — su posición relativa a
  la declaración final es justamente lo que hoy decide qué gana; fundir la
  declaración final la eliminaría de esa posición y podría dejar que la
  regla anidada empiece a aplicar (o deje de ser sobrescrita) sin forma
  genérica de saberlo. Cualquier regla/at-rule anidada en el medio se trata
  como barrera, sin inspeccionar su contenido.

## Decisión de compatibilidad de FEAT-002

La versión de destino de este contrato es **0.5.0-beta.1**, ya publicada.
Se adopta una migración explícita a
`--uxdsl__<familia>__<clave>`, sin aliases automáticos. Los consumidores
existentes deben migrar definiciones y referencias en la misma actualización;
no mezclar CSS precompilado antiguo con un tema generado por la versión nueva.
Esto no depende de asumir que no existen consumidores publicados.

Ejecutar desde el paquete instalado, primero sin `--write`:

```bash
node node_modules/postcss-uxdsl/scripts/codemod-namespace.js styles.css theme.json
node node_modules/postcss-uxdsl/scripts/codemod-namespace.js --write styles.css theme.json
```

La vista previa muestra un diff por línea. Solo seleccionar archivos cuyos
prefijos antiguos pertenecen a UXDSL; también se actualizan referencias en
JSON, overrides CSS y listas `externalTokens`. Las claves lógicas JSON no
cambian. El comando no cambia nombres de propiedades de `theme.typography`
plano: ese escape hatch requiere revisión manual de sus claves y consumidores.
No infiere que `--primary-main` sea un token de Palette.

Para roles tipográficos personalizados y nombres que pertenecen al host,
pasar `--map mapping.json`: un objeto de nombre anterior a nombre destino.
Un mapeo a sí mismo protege un token externo que coincida con un prefijo de
UXDSL. Ejemplo: `{ "--space-host": "--space-host",
"--custom-title-size": "--uxdsl__typography__custom-title-font-size" }`.
Revisar el diff antes de escribir; conservar el commit anterior permite
revertir la migración. Una segunda ejecución no produce cambios adicionales.

El modo estricto exige un **tema efectivo completo** para las dependencias de
los presets emitidos (incluyendo Spacing 1–16 y Palette de controles). Desde
beta.2, `resolveTheme` combina los overrides con los defaults canónicos antes
de validar. Las referencias desconocidas siguen fallando; no se desactiva la
validación. CSS externo sin DSL permanece fuera de esa validación; proveedores
externos alcanzados desde tokens deben declararse explícitamente.

La validación estática prueba `:root`, selectores idénticos y condiciones
reconocidas; no sustituye un motor CSS para selectores arbitrarios, herencia,
capas o estados combinados. La fixture de navegador comprueba el contrato
responsive usado por el consumidor. Antes de reemplazar una hoja runtime,
generar el CSS completo correctamente; ante una excepción conservar la hoja
y el último tema válido.

### Desde beta.6: `@ds-typo` emite sólo lo que define el tema (MIG-B6-17)

`@ds-typo(rol)` emitía 10-11 declaraciones fijas por uso, con valores de
respaldo que venían de un mapa dentro del compilador, no del tema. Ahora emite
**una declaración por campo que el tema efectivo define para ese rol**, sin
ningún respaldo literal.

Cambios visibles, todos deliberados:

- **Los enlaces conservan su subrayado.** Antes se aplicaba
  `text-decoration: none` a todo uso de `@ds-typo`, incluso sobre un `<a>`
  (problema de WCAG 1.4.1).
- **Los márgenes ya no rompen flex ni grid.** `auto` colapsa a `0` en flujo
  normal pero *absorbe el espacio libre* dentro de un contenedor flex o grid.
  `theme/base.json` ahora define `marginBlockStart`/`marginBlockEnd` como
  `"0"`: el render en flujo normal es idéntico, sin la trampa.
- **`caption` y `small` ya no se atenúan con `opacity: 0.8`.** Reducía el
  contraste y era imposible de sobrescribir desde el tema, porque `opacity`
  no es un campo de tipografía. Si se quiere un caption atenuado, expresarlo
  con un color de palette en el componente.
- **`text-transform` y `font-style` ya no se resetean.** Sus valores iniciales
  de CSS ya son `none`/`normal`, así que en aislamiento no cambia nada — pero
  ambos se heredan, así que un elemento con `@ds-typo` dentro de un padre en
  mayúsculas o en cursiva ahora hereda ese padre en vez de resetearlo.
- `code` y `pre` ahora sí emiten `font-weight` y `letter-spacing`: el tema ya
  los definía, la directiva simplemente nunca los leía.
- Un rol que el tema efectivo no define falla como `UXD_TYPO_REFERENCE`,
  señalando la directiva y listando los roles disponibles. Nunca cae en
  silencio a `default`.

**Para recuperar el aspecto de beta.5**, definir los campos en el propio tema.
Ahora son campos de tipografía normales, así que además son sobrescribibles,
cosa que los respaldos hardcodeados nunca fueron:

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

`opacity` no tiene equivalente: nunca fue un campo de tipografía, así que no
se puede restaurar desde el tema. Aplicarlo en el componente si hace falta.

Tamaño de salida: una fixture con 100 usos de `@ds-typo` sobre 13 roles pasa
de 63.455 a 40.296 bytes (−36,5%).

## Cómo verificar el contraste de tu override (0.5.0-beta.6)

Sobrescribir `palette.primary.main` conserva el `dark`, el `light` y el
`contrast` del tema base. Es la filosofía del producto —escribes sólo lo que
cambia— pero hasta beta.6 no había forma de verlo ni de comprobar el resultado.

```bash
uxdsl theme --diff       # cada valor, etiquetado "project" o "default"
uxdsl theme --contrast   # ¿los pares resultantes cumplen WCAG?
```

`--diff` imprime ahora, por **stderr**, una línea por cada entrada mezclada:

```text
[uxdsl] palette.primary mixes your values (main) with base values (light, dark, contrast)
```

stdout no cambia: sigue siendo un único documento JSON, porque ya hay scripts
que lo parsean.

`--contrast` comprueba el tema efectivo contra WCAG e imprime el reporte
completo en stdout, saliendo con 1 si algo falla. Un verde `#00aa00` contra el
`contrast` blanco heredado da ~3,11:1, por debajo del 4,5:1 exigido para texto,
y el reporte nombra el par con su modo, componente, tono, estado, breakpoint y
ratio medido (no incluye los colores resueltos).

Carga además las excepciones que se publican con el tema base. Como esas
excepciones casan también por color resuelto, si sobrescribes uno de esos
colores dejas de heredar la excepción y se reporta como obsoleta, en vez de
seguir disculpando un par que ya cambiaste.

`--contrast` **no** forma parte de `build`, y no se combina con `--diff` ni con
`--strict`: cada uno imprime su propio documento en stdout.

Ten en cuenta al ejecutarlo por primera vez que el tema base no pasa su propia
comprobación (a 2026-09-28, `uxdsl theme --contrast` en un proyecto sin override
reporta 123 pares fallidos y sale con 1). Esos fallos son reales y están documentados
(MIG-B6-29), no son un problema de tu configuración: fíjate en los pares que
introduce tu propio override.

## Tema en runtime: de los setters por token a `applyTheme` (0.5.0-beta.6)

Hasta beta.5, cambiar un tema en el navegador se hacía token a token:
`updatePalette('primary.main', '#e11d48')`, `updateColor`, `updateSpacing`,
`breakpoints.update(...)`. Cada uno escribía un *estilo inline* en `<html>` y,
opcionalmente, una de cuatro claves de `localStorage`.

Desde beta.6 hay un solo modelo: el mismo JSON que compila el build.

```ts
import { applyTheme } from 'postcss-uxdsl/ds-runtime'

// Una vez, al arrancar: el override con el que se compiló el proyecto.
applyTheme(projectOverride, { replace: true, styleId: 'uxdsl-ssr-theme' })

// Después: un parche se mezcla sobre lo aplicado.
const result = applyTheme({ palette: { primary: { main: '#e11d48' } } })
if (!result.ok) console.error(result.error.message)
```

| Antes | Ahora |
| --- | --- |
| `updatePalette('primary.main', v)` | `applyTheme({ palette: { primary: { main: v } } })` |
| `updateColor('gray.300', v)` | `applyTheme({ colors: { gray: { 300: v } } })` |
| `updateSpacing(4, v)` | `applyTheme({ spacing: { 4: v } })` |
| `breakpoints.update('md', 800)` | No equivale: mover un umbral exige recompilar (ver abajo) |
| `loadPersisted()` y sus tres variantes | `loadPersistedTheme()`, que además migra las cuatro claves |
| `subscribe(({ type, detail }) => …)` | `subscribeTheme((override) => …)` |

**Nada se ha eliminado en beta.6.** Los setters antiguos, sus getters, el
`reset` por token, los links entre tokens y el evento `{ type, detail }` de
`subscribe` siguen exactamente igual. Son dos APIs conviviendo, no un rename.

### Lo que no es un wrapper equivalente

Tres capacidades de los setters antiguos **no** tienen equivalente en
`applyTheme`, y conviene saberlo antes de migrar:

- **Scope por elemento.** `updatePalette(token, valor, { scope: '#panel' })`
  escribe en ese elemento. `applyTheme` gestiona una hoja global por documento;
  no aplica un scope local a `:root`. Si necesitas un valor sólo dentro de un
  subárbol, sigue usando el setter con `scope`, o escribe tu propia regla CSS.
- **Mover breakpoints en caliente.** `breakpoints.update('md', 800)` reescribe
  el texto de las media queries ya compiladas. `applyTheme` **rechaza** mover un
  umbral con `UXD_THEME_STRUCTURE`, porque las reglas de tus componentes se
  compilaron con el valor anterior y cambiar sólo las variables las dejaría
  inconsistentes. El adaptador antiguo sigue disponible para quien acepte esa
  reescritura textual; la vía soportada es recompilar.
- **Links entre tokens.** `link(alias, source)` propaga un cambio de un color a
  los tokens de paleta que lo usan. No hay equivalente: en el modelo JSON eso se
  expresa escribiendo el valor en los dos sitios, o refiriendo uno al otro con
  `var()` en el propio tema.

### Qué rechaza `applyTheme`

`applyTheme` sustituye variables; no puede reescribir las reglas que tu build ya
compiló. Un parche que cambie *qué declaraciones emitiría una directiva* falla
con `UXD_THEME_STRUCTURE`, nombrando cada cambio y pidiendo recompilar: añadir o
quitar un campo de `typography_details`, introducir un estado como
`focusvisible`, cambiar el Surface del que compone un Button o un Input, mover
un umbral existente, o que una familia de Palette deje de tener
`main`/`dark`/`contrast`. Cambiar valores, expresiones responsive sobre los
mismos umbrales, colores de modo oscuro y añadir tokens nuevos se aplica con
normalidad.

### Migración del almacenamiento

La primera llamada a `loadPersistedTheme()` que no encuentre nada bajo
`uxdsl:theme` convierte las cuatro claves antiguas en un único override, lo
aplica, escribe la clave nueva, **la vuelve a leer** y sólo entonces borra las
antiguas. Un parche rechazado, una escritura bloqueada o una que el navegador
descarte en silencio dejan las cuatro claves intactas: nunca te quedas sin
ninguna de las dos copias. `{ migrateLegacy: false }` lo desactiva.

Deshacer el formato antiguo no se hace partiendo por guiones —
`primary-dark-hover` es `primary` + `dark-hover` mientras que
`brand-accent-main` es `brand-accent` + `main`, y la cadena sola no lo
distingue. El corte se resuelve contra los nombres de familia que declara tu
tema, de más largo a más corto; un token que no case con ninguno se reporta en
`warnings` y se omite, en vez de archivarse bajo una familia inventada.

Una clave `uxdsl:theme` válida gana siempre y no se mezcla con las antiguas. Una
clave nueva **corrupta** es un error, no un silencioso volver a las antiguas:
eso sustituiría tu tema por otro distinto y lo llamaría éxito.

## Verificación

Los bloques de tema JSON (y cualquier bloque CSS/UXDSL) de este documento se
validan con el compilador real en `npm test` (`scripts/doc-examples.test.js`; `npm run
verify:doc-examples` desde la raíz del monorepo imprime el reporte). Los
casos de las primeras secciones tienen además tests propios:
`test/spacing-normalization.test.js`, `test/include-theme.test.js`,
`test/border-colors.test.js`, `test/size-overrides.test.js`,
`test/codemod-size-overrides.test.js`, `test/naming.test.js` — `npm test`
corre los casos, incluidos estos. `fixtures/mig07-consumer/` (`npm run
verify:consumer-fixture` desde la raíz del monorepo) verifica además el
nombrado `--uxdsl__<familia>__<clave>` instalando el paquete desde un
tarball real, no desde el código fuente del monorepo.
