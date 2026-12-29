# `uxdsl/next` — Next.js

> Import `.uxdsl` files in a Next.js app the way you import `.scss`: a global
> stylesheet from the root layout, CSS Modules from components.

Part of the [`uxdsl`](../../README.md) package (`npm i -D uxdsl`).

**[Visit the Official Documentation & Playground](https://uxdsl.io/)**

---

## Overview

Next.js reads `.css`, `.scss` and `.sass` files and nothing else: on its own it
refuses `import './styles.uxdsl'` (`Module parse failed` under webpack,
`Unknown module type` under Turbopack). `withUxdsl` from `uxdsl/next` wraps the
app's Next config so that a `.uxdsl` file goes through Next's own CSS pipeline
— its PostCSS config, css-loader, CSS Modules and CSS extraction — with
[`uxdsl/webpack`](webpack.md) compiling it first. That loader runs
[`compile()`](compile.md), so the file is SCSS plus UXDSL, compiled by Dart Sass
and then by UXDSL, exactly as the CLI and the Vite plugin compile it.

| Bundler | Next.js | Tested |
| --- | --- | --- |
| webpack | 13.5 and later, the App Router and the Pages Router | 13.5, 14 (the Pages Router too), 15 and 16 (`--webpack`), `next build` and `next dev` |
| Turbopack | 15.3 and later (the default of Next 16) | 15.5 (`next dev --turbopack`) and 16 (`next build`, `next dev`) |

## Install

`uxdsl/next` is in `uxdsl` 0.5.0-beta.9.1 and later:

```bash
npm i -D uxdsl
```

`npm ls uxdsl` shows the installed version. With an earlier one, loading the
config fails with `ERR_PACKAGE_PATH_NOT_EXPORTED` (`Package subpath './next'
is not defined by "exports"`); that version compiles `.uxdsl` for Next.js
through [the CLI](cli.md#nextjs-css-modules-written-in-uxdsl) instead.

If the project pins an older PostCSS 8, such as `"postcss": "8.4.30"` in some
starters, install `postcss@^8.4.31` first (see
[the package README](../../README.md#install)).

## Setup

```js
// next.config.js
const { withUxdsl } = require('uxdsl/next');

module.exports = withUxdsl({
  // the app's own Next config, unchanged
});
```

```js
// next.config.mjs
import { withUxdsl } from 'uxdsl/next';

export default withUxdsl({});
```

```ts
// next.config.ts
import { withUxdsl } from 'uxdsl/next';

export default withUxdsl({});
```

`withUxdsl` takes the config object or a config function
(`(phase, { defaultConfig }) => config`), keeps every key of it, runs the
app's own `webpack` function after its own changes, and keeps the app's
`turbopack.rules` (a rule of the app's for `*.uxdsl` or `*.module.uxdsl` wins).
Restart `next dev` after changing `next.config.*`: Next reads it once, at start.

## The global stylesheet

One `.uxdsl` file is the app's global stylesheet. It starts with
`@uxdsl theme;`, which is where the theme (every `--uxdsl__` token) is emitted,
and the root layout imports it once:

```scss
// app/styles.uxdsl
@uxdsl theme;

body {
  margin: 0;
}

.page {
  padding: density(4);
  @ds-typo(body);
}
```

```tsx
// app/layout.tsx
import './styles.uxdsl';
```

In the Pages Router, `pages/_app` imports it, as it would a global `.css`, and
Next's own error for a global stylesheet imported from any other file applies
to it.
Without the marker the tokens resolve to nothing: the CSS compiles, and
`density(4)` reads a custom property no stylesheet defines. The stylesheet can
`@use` partials and other `.uxdsl` or `.scss` files: Dart Sass loads them, and
`next dev` follows each one.

## CSS Modules

A file named `*.module.uxdsl` is a CSS Module, imported where it is used. It
uses tokens and directives and never writes `@uxdsl theme;`: the theme comes
from the global stylesheet, and css-loader refuses a `:root` in a module.

```scss
// app/card.module.uxdsl
.card {
  @ds-surface(contained);
  padding: density(3);
}
```

```tsx
// app/card.tsx
import styles from './card.module.uxdsl';

export function Card({ children }: { children: React.ReactNode }) {
  return <div className={styles.card}>{children}</div>;
}
```

## TypeScript

Next.js declares `.css` and `.scss` imports for TypeScript; `uxdsl/next`
declares `.uxdsl` the same way — a CSS Module is an object of class names, and
a global stylesheet is a side-effect import (which TypeScript 7 checks:
`TS2882` without a declaration).

- With `next.config.ts`, nothing to add: it imports `uxdsl/next`, and the
  declarations come with it.
- With `next.config.js` or `.mjs`, add one file to the project, for example
  `uxdsl-env.d.ts` next to `next-env.d.ts`:

  ```ts
  /// <reference types="uxdsl/next" />
  ```

## The theme

The project's theme file (`uxdsl.theme.json`, or `uxdsl.theme.js`/`.cjs`) is
discovered from Next's project directory, as the CLI discovers it, and a save
of it reaches `next dev`. To pass a theme or other loader options instead,
give them as the second argument:

```js
module.exports = withUxdsl({}, { discoverTheme: false, theme: require('./brand-theme.json') });
```

The options are `uxdsl/webpack`'s — `theme`, `references`, `discoverTheme`,
`configRoot` and `sass` — passed to the loader under both bundlers. Turbopack
hands loader options to its workers as JSON, so they are plain data.

## How it works

- **webpack.** Each of Next's own rules for `.scss` gets a `.uxdsl` twin: a
  rule that runs sass-loader is copied with `uxdsl/webpack` in sass-loader's
  place (and without resolve-url-loader), and a rule that only names `.scss`
  — the server's global-stylesheet rule, the error for a stylesheet imported
  where none may be — names `.uxdsl` too. The App Router collects a server
  component's stylesheets for the browser by their path (`.css`, `.scss` or
  `.sass`, a query allowed), so each `.uxdsl` request gets the query
  `?uxdsl.css`: without it the module builds and no CSS reaches the page.
- **Turbopack.** `turbopack.rules` gets `*.module.uxdsl` as `*.module.css` and
  every other `*.uxdsl` as `*.css`, both through the loader; the module rule
  comes first, since the first rule whose glob matches a file applies. The
  rules are added only when the Next.js the app resolves is 15.3 or later.

## Limits

- Turbopack before Next 15.3 (`next dev --turbo` on 13 and 14, `--turbopack`
  on 15.0 to 15.2) reads no `turbopack.rules`, and `withUxdsl` adds none there:
  run those versions with webpack, their default for `next build` and
  `next dev`.
- `withUxdsl` extends Next's own webpack rules and relies on how the App Router
  recognizes a stylesheet; both are Next's internals. The repository's
  `fixtures/next-adapter` builds and serves a real app on Next 13.5 and 16
  from the packed tarball and reads it in Chrome, so a Next release that
  changes them shows up there first.
- A `.uxdsl` import that carries a query of its own (`./x.uxdsl?raw`) is not
  rewritten, and is not a stylesheet to the App Router.

## Other ways in Next.js

- **The CLI** compiles `.uxdsl` files into one `.css` file the layout imports
  ([`uxdsl init`](cli.md#nextjs-css-modules-written-in-uxdsl) sets it up, with
  `uxdsl:watch` beside `next dev`). No Next internals, one extra process.
- **The PostCSS plugin alone** compiles UXDSL written in `.css` files, without
  Sass ([README](../../README.md#uxdsl-theme-with-the-postcss-plugin-alone-eg-nextjs)).
