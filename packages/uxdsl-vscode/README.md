# UXDSL for VS Code

Language support for **UXDSL** (User Experience Design System Language)
`.uxdsl` files.

## Features

- **Syntax highlighting**, generated from the compiler's own language
  metadata (`uxdsl`'s `LANGUAGE_COMPLETIONS`) — never hand-typed,
  so it can't silently drift from what actually compiles:
  - Directives: `@ds-surface`, `@ds-typo`, `@ds-button`, `@ds-input`.
  - Functions: `palette()`, `color()`, `space()`, `density()`, `radius()`,
    `border()`, `shadow()`, and the built-in
    default breakpoints (`xs()`, `sm()`, `md()`, `lg()`, `xl()`) — a
    breakpoint name your project's own theme adds is not highlighted as a
    UXDSL function or completed.
  - Breakpoint media queries: `(--sm)`, `(--md)`, `(--lg)`, `(--xl)` in an
    `@media` prelude, at the top level and nested in a rule (injected into
    the CSS grammar's `@media` header and rule body). The base (`--xs`, which
    has no query), a project's own names and a dashed name inside a
    function (`var(--lg)`, which is not a media feature) are not
    highlighted; completion inside a prelude is not implemented yet.
  - Standard CSS syntax, via the built-in `source.css` grammar.
- **Context-aware completion** — functions only inside a declaration's
  value, directives only after `@`, and role/tone/size/override arguments
  once inside `@ds-surface(`/`@ds-button(`/`@ds-input(`. Nothing is
  suggested inside a selector, a comment, or a string.
- **CSS IntelliSense** for the same directives via `uxdsl.custom-data.json`
  (VS Code's built-in CSS language service reads this directly). The file
  follows VS Code's CSS custom data format; other editors that read that
  format may be able to use it, but only VS Code has been tested.

### Known gaps (out of scope for this release)

Completion based on your project's *own* theme (roles/tones/sizes it
actually resolves to), live diagnostics, breakpoint hover, go-to-definition,
and real CSS IntelliSense *inside* `.uxdsl` files (e.g. property-value
validation) are not implemented yet — deferred by FEAT-008 to MIG-B6-08,
post-0.5.0 (see `docs/features/FEAT-008/MIG-B6-26-*.md`'s own "Fuera de
alcance" section); as of 2026-09-28 its project-theme completion/hover part is
MIG-B7-13 in FEAT-009, blocked on an owner decision (D-11). Today's role/tone/size completions are generated from
the compiler's *built-in default* theme — accurate for a project that
hasn't customized those families, not necessarily for one that has.
MIG-B6-29 (FEAT-008) grew that built-in default theme from 4 to 14 palette
families, so `@ds-surface(`/`@ds-button(`/`@ds-input(` tone completions now
offer 11 tones (every family with `main`/`dark`/`contrast`) instead of 2 —
no change to this extension's own code was needed for that; it was already
deriving the list from the compiler's defaults at generation time.

In the meantime, `.uxdsl` files can be associated with the `scss` language
instead, trading this extension's UXDSL-aware grammar for full IntelliSense
of the parts of the file that *are* valid SCSS:

```json
// .vscode/settings.json
{ "files.associations": { "*.uxdsl": "scss" } }
```

This is a real trade-off, not a strict upgrade: UXDSL-specific syntax
(`@ds-*` directives, `xs()`/`md()` responsive functions) won't highlight or
complete correctly under the `scss` grammar, since none of it is real SCSS.
The association wins over this extension: with it in a workspace's or the
user's settings, `.uxdsl` files open as SCSS even with the extension
installed. Remove it to use the extension (the status bar shows the
language a file opened in: `UXDSL`, not `SCSS`).

## Installation (from source)

The extension is not on the Marketplace or Open VSX (publishing is tracked
in `docs/features/FEAT-009/MIG-B7-05-publicar-extension.md`). Package it
yourself, in this folder of a clone of the repository:

```bash
npm install
npm run package        # writes uxdsl-vscode-<version>.vsix in this folder
```

Then, in VS Code:

1. Command Palette → "Extensions: Install from VSIX..." and pick that file.
   From a terminal, `code --install-extension uxdsl-vscode-<version>.vsix`
   does the same once "Shell Command: Install 'code' command in PATH" has
   put `code` on the PATH.
2. "Developer: Reload Window", then close and reopen any `.uxdsl` file that
   was already open: an open editor keeps the language it opened in.
3. With a `.uxdsl` file open, the status bar shows `UXDSL`. `SCSS` there
   means a `files.associations` setting maps `*.uxdsl` to scss (see above).

To remove it: Extensions view → "UXDSL Support" → Uninstall. A `.vsix` built
and validated by CI will replace "package it yourself" once that pipeline
exists (MIG-B7-04, FEAT-009).

It runs in desktop VS Code. It has no browser build and is not on Open VSX,
the registry editors in the browser install from, so in StackBlitz, bolt.new
or vscode.dev `.uxdsl` files compile as usual but without this extension's
highlighting and completion.

For a consuming app, this extension is one of two mechanisms: the typed
`uxdsl.config.cjs` that `uxdsl init` writes and the theme JSON `$schema` work
without it. See
[uxdsl-cli's "Editor support"](https://github.com/rsantoyo-dev/uxdsl/blob/main/packages/uxdsl/docs/integrations/cli.md#editor-support).

## Development

```bash
npm install
npm run compile   # or `npm run watch` while editing
npm test          # completion-context.test.js + grammar.test.js (node --test)
```

`F5` in this folder launches a real Extension Development Host window to
try highlighting/completion interactively against a `.uxdsl` file.

The grammar (`syntaxes/uxdsl.tmLanguage.json`), the CSS custom data
(`uxdsl.custom-data.json`) and the completion data
(`src/generated-completions.ts`) are all generated —
`npm run generate:language` at the repository root regenerates them from
`uxdsl`'s compiled `LANGUAGE_COMPLETIONS`/engine defaults. Do not
hand-edit any of the three; `node scripts/generate-language-artifacts.js
--check` (run from the repo root) fails if they drift from source.

## Typography configuration

Use `@ds-typo(h1)` (or another configured role) in component styles. Define
its responsive fields in `typography_details` in the theme JSON, alongside
`fonts`, `spacing`, and `breakpoints`. PostCSS and runtime use the same
Typography compiler; the playground is an editor and consumer of that
contract.

## Connect & Support

- **Website**: [uxdsl.io](https://uxdsl.io)
- **Twitter**: [@rsantoyo_dev](https://twitter.com/rsantoyo_dev)
- **LinkedIn**: [Ricardo Santoyo](https://www.linkedin.com/in/ricardo-santoyo)
- **GitHub**: [rsantoyo-dev/uxdsl](https://github.com/rsantoyo-dev/uxdsl)
