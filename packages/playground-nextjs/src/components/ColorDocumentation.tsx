import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { ColorFamilies, ColorNow, ColorScrims } from './ColorLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/colors, in reading order. The page holds the Colors part of the
// Live theme handler (ThemePartHere) right after the introduction, and every value, table and
// example in these sections that can follow it does (ColorLive.tsx reads the same theme). The
// compiled example (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what the collection is, who uses it, and what the box under it does. */
export function ColorIntro() {
  return (
    <div className="doc-section">
      <p>
        Colors are the collection the theme may use: families of shades, such as <code>gray.50</code> to <code>gray.950</code>, and
        single names, such as <code>white</code>. <code>color(purple.700)</code> is <ColorNow token="purple.700" /> on this page, in
        light and in dark mode. The theme lists them once, under <code>colors</code>.
      </p>
      <p>
        Most of the time it is the theme that names them. A <Link href="/docs/palette">Palette</Link> role is written{' '}
        <code>color(purple.700)</code> and components name the role. So the collection is the foundation: change a shade and every
        role that names it moves. A stylesheet writes <code>color()</code> itself only when the color is the point.
      </p>
      <p>
        The box below is the Colors part of the <Link href={themePartHref('colors')}>Live theme handler</Link>, the same component
        as on its own page. Change a shade in it and this page follows: its own colors, the table and the examples under it.
      </p>
    </div>
  )
}

/** The collection: every family, its shades, and the roles that draw from it. */
export function ColorCollectionSection() {
  return (
    <section className="doc-section" aria-labelledby="color-collection">
      <h2 id="color-collection">The collection</h2>
      <p>
        Each row is a family of this page, read from the theme the page is running, with the Palette roles that name one of its
        shades. Before changing a shade, read its last column for the roles that name it; the handler above also lists the roles linked
        to those and the borders that name the shade.
      </p>
      <ColorFamilies />
      <ul>
        <li>
          <strong>A shade number is a position, not a value.</strong> <code>gray.450</code> sits between <code>400</code> and{' '}
          <code>500</code> in its family’s order from light to dark; the number promises nothing about lightness or contrast. Read
          the value.
        </li>
        <li>
          <strong>A color has one value in both modes.</strong> Dark mode changes which shade a role points at, never the shade.
        </li>
        <li>
          <strong><code>color(white)</code> and <code>color(black)</code> always exist.</strong> They are in the base theme, so
          they work in a project that has no theme of its own.
        </li>
        <li>
          <strong>A family no role names is only a color.</strong> It costs nothing to keep one for swatches or charts; it becomes
          part of the interface when a role points at it.
        </li>
      </ul>
    </section>
  )
}

/** In a stylesheet: when a color is the right token, the alpha, and what it compiles to. */
export function ColorUse() {
  return (
    <section className="doc-section" aria-labelledby="color-use">
      <h2 id="color-use">When to write a color yourself</h2>
      <p>
        When the color itself is the point: a swatch, a chart series, a brand mark, a scrim over an image. These should not be
        recolored when the theme changes what <code>primary</code> means, so they name the color. The three boxes below are the
        same text under <code>color(black)</code> at three alphas:
      </p>
      <ColorScrims />
      <p>This is what the compiler writes: one custom property for each color, the same in both modes.</p>
      <WriteGet id="colors" />
      <ul>
        <li>
          <strong>The parts of an interface: a role.</strong> Actions, text, surfaces and states are written{' '}
          <code>palette(role.variant)</code>, so a theme can recolor them and dark mode reaches them (
          <Link href="/docs/palette">Palette</Link>).
        </li>
        <li>
          <strong>Do not choose <code>color(purple.700)</code> because it is what <code>primary</code> is today.</strong> They
          match in one theme and one mode. Choose by whether the element should follow the role.
        </li>
        <li>
          <strong>A translucent color is the color with an alpha.</strong> <code>color(black, 0.5)</code>, from 0 to 1, compiles to{' '}
          <code>color-mix()</code> with transparent; anything else there is <Code code="UXD_TOKEN_ALPHA" />. To lighten or mix,
          write CSS <code>color-mix()</code>: a Sass function such as <code>darken()</code> does not work on a token, which is a
          string to Sass.
        </li>
        <li>
          <strong>The path is dotted.</strong> <code>color(gray-300)</code> is <Code code="UXD_COLOR_SYNTAX" />; a shade the theme
          does not have is <Code code="UXD_COLOR_REFERENCE" />, which names its neighbours.
        </li>
      </ul>
      <pre><code className="language-css">{`.swatch { background: color(purple.700); }
.scrim { background: color(black, 0.5); }
.glass { background: color(white, 0.6); }
.series-2 { fill: color(sky.700); }
.tint { background: color-mix(in oklch, color(purple.700) 30%, color(white)); }
.swatch { background: color(gray.350); }  /* UXD_COLOR_REFERENCE: did you mean 340 or 400? */`}</code></pre>
    </section>
  )
}

/** Where a color is defined, what follows it, and changing one on a running page. */
export function ColorDefinition() {
  return (
    <section className="doc-section" aria-labelledby="color-definition">
      <h2 id="color-definition">Where a color is written</h2>
      <p>
        In one place: <code>colors</code> in the theme file. An entry is a family of shades or a single name, and each value is a
        CSS color, in any notation CSS has. Write only what changes; a shade you leave out keeps the base theme’s value. A new entry is a new color:
      </p>
      <pre><code className="language-json">{`{
  "colors": {
    "purple": { "700": "#6d28d9" },
    "ocean": { "300": "#7dd3fc", "700": "#0369a1" },
    "ink": "oklch(21% 0.04 266)"
  }
}`}</code></pre>
      <pre><code className="language-css">{`.swatch { background: color(ocean.700); }
.title { color: color(ink); }`}</code></pre>

      <h3 id="color-consumers">What moves with a shade</h3>
      <p>
        Changing <code>colors.purple.700</code> changes every <code>color(purple.700)</code> in a stylesheet and every role that
        names it (the last column of the table above), with the roles linked to those and any border that names it (the list in
        the handler). Changing{' '}
        <code>palette.primary.main</code> changes only what is primary. So “make purple 700 a bit bluer everywhere” is an edit
        here, and “primary actions should be sky” is an edit to the role.
      </p>

      <h3 id="color-runtime">Changing one on a running page</h3>
      <p>
        A color is a custom property, so it can change on a page that is already open:{' '}
        <code>applyTheme({'{'} colors: {'{'} purple: {'{'} 700: &apos;#6d28d9&apos; {'}'} {'}'} {'}'})</code> replaces it, and
        everything that names it follows. The handler at the top of this page calls the same function. It does not write your
        theme file: the handler gives the JSON to paste into <code>uxdsl.theme.json</code>.
      </p>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Colors are the collection.', <>Families of shades and single names; one value each, in both modes.</>],
  ['A shade number is a position.', <>Read its value; it promises no lightness and no contrast.</>],
  ['An interface color: a role.', <>The Palette points at these colors, and components name the role.</>],
  ['The color itself is the point: color().', <>A swatch, a scrim, a chart series.</>],
  ['Never the hex.', <><code>color(purple.700)</code>, with an alpha when it is translucent.</>],
  ['A shade is shared.', <>Changing one moves every role and border that names it.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function ColorRules() {
  return (
    <section className="doc-section" aria-labelledby="color-rules">
      <h2 id="color-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-colors-guide">For AI agents</Link>.</p>
    </section>
  )
}
