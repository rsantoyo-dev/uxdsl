import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { DensityCompare, DensityNow, DensityScale } from './DensityLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/densities, in reading order. The page holds the Density part of the
// Live theme handler (ThemePartHere) right after the introduction, and every value, table and
// example in these sections that can follow it does (DensityLive.tsx reads the same theme).
// The compiled example (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what a density is, why it comes first, and what the box under it does. */
export function DensityIntro() {
  return (
    <div className="doc-section">
      <p>
        A density is spacing that changes with the window. <code>density(4)</code> is not one size: the theme gives it a size of
        the <Link href="/docs/spacing">Spacing</Link> scale for each breakpoint, and the compiled CSS switches between them. On this
        page, at your window’s width, <code>density(4)</code> is <DensityNow token="4" />. A component writes{' '}
        <code>padding: density(4)</code> and never writes a media query.
      </p>
      <p>
        It is the token to reach for first. Padding and gaps written with densities tighten on a phone and open up on a wide
        screen together, on every component, and one edit to the theme changes all of them.
      </p>
      <p>
        The box below is the Density part of the <Link href={themePartHref('density')}>Live theme handler</Link>, the same component
        as on its own page. Change a density in it and this page follows: its own spacing, the table and the examples under it.
      </p>
    </div>
  )
}

/** The scale: which densities there are and what each is from every breakpoint up. */
export function DensityScaleSection() {
  return (
    <section className="doc-section" aria-labelledby="density-scale">
      <h2 id="density-scale">The scale</h2>
      <p>
        Each row is a density of this page, read from the theme the page is running. Each column is a breakpoint: the cell is what
        the density is from that width up. A dimmed cell keeps the value of the breakpoint before it.
      </p>
      <DensityScale />
      <ul>
        <li>
          <strong>A key is a name, not a measure.</strong> <code>density(4)</code> is not four pixels and not four times a unit: it
          is the entry <code>4</code> of the theme’s <code>densities</code>. So <code>density(2.5)</code> is{' '}
          <Code code="UXD_TOKEN_KEY" />, and a key the theme does not define is <Code code="UXD_DENSITY_REFERENCE" />, with the keys
          that exist.
        </li>
        <li>
          <strong>A density steps; it does not stretch.</strong> It changes at a breakpoint’s width and stays the same between two of
          them. A breakpoint its definition does not name keeps the size before it.
        </li>
        <li>
          <strong><code>density(4)</code> is not <code>space(4)</code>.</strong> In the base theme the two are the same size on a
          phone and different from <code>md</code> up. A component that should follow the window names the density, even where the
          two match today.
        </li>
        <li>
          <strong><code>density(0)</code> is zero.</strong> Write it to remove a padding or a gap, so the intent stays a token.
        </li>
      </ul>
    </section>
  )
}

/** In a component: the token, next to the size that does not step, and what it compiles to. */
export function DensityUse() {
  return (
    <section className="doc-section" aria-labelledby="density-use">
      <h2 id="density-use">Write the token, not the ladder</h2>
      <p>
        Use a density wherever a component needs room: its <code>padding</code>, the <code>gap</code> between its items, the margin
        between two blocks. The two boxes below are the same box with one difference: the first names a density, the second a size
        of the Spacing scale. Resize the window, or edit density 4 in the handler above: only the first follows.
      </p>
      <DensityCompare />
      <p>
        This is what the compiler writes. The component gets one custom property; the theme’s stylesheet changes that property at
        each breakpoint the definition names:
      </p>
      <WriteGet id="density" />
      <ul>
        <li>
          <strong>Do not copy the ladder into a component.</strong> <code>padding: xs(space(4)) md(space(5)) xl(space(6))</code>{' '}
          gives the same pixels today, but the component stops following the theme: when <code>densities.4</code> changes, it stays
          behind. Keep <Link href="/docs/breakpoints">breakpoint functions</Link> for what belongs to one component, a direction or
          a number of columns.
        </li>
        <li>
          <strong>It is a CSS value like any other.</strong> A shorthand takes several (<code>padding: density(1) density(3)</code>)
          and <code>calc()</code> takes one (<code>calc(density(4) * -1)</code>).
        </li>
        <li>
          <strong>The size of a role is a density.</strong> The number in <code>@ds-surface(outlined 2)</code>,{' '}
          <code>@ds-button(contained primary 2)</code> or <code>@ds-input(outlined 2)</code> gives the role{' '}
          <code>density(2)</code> as its padding and <code>radius(2)</code> as its corners (
          <Link href="/docs/surfaces">Surfaces</Link>).
        </li>
        <li>
          <strong>When not to use one.</strong> A size that must not change with the window (an icon, an avatar, the thickness of a
          rule) is a <Link href="/docs/spacing">Spacing</Link> size, <code>space(n)</code>. A one-off that belongs to no scale is
          plain CSS.
        </li>
      </ul>
      <pre><code className="language-css">{`.card { padding: density(4); }
.list { display: grid; gap: density(3); }
.toolbar { padding: density(1) density(3); }
.bleed { margin-inline: calc(density(4) * -1); }
.notice { @ds-surface(outlined primary 2); }
.card { padding: density(2.5); }  /* UXD_TOKEN_KEY: a key is a name, not a number to scale */`}</code></pre>
    </section>
  )
}

/** Where a density is defined, what a definition may say, and changing one on a running page. */
export function DensityDefinition() {
  return (
    <section className="doc-section" aria-labelledby="density-definition">
      <h2 id="density-definition">Where a density is written</h2>
      <p>
        In one place: <code>densities</code> in the theme file. A definition is a key and, for each breakpoint that changes it, a
        size. Write only what changes; a key you leave out keeps the base theme’s definition. A new key is a new token:
      </p>
      <pre><code className="language-json">{`{
  "densities": {
    "4": "xs(space(4)) md(space(6)) xl(space(7))",
    "gutter": "xs(space(5)) lg(space(7))"
  }
}`}</code></pre>
      <pre><code className="language-css">{`.card { padding: density(4); }
.page { padding-inline: density(gutter); }`}</code></pre>
      <ul>
        <li>
          <strong>Start at <code>xs</code>.</strong> A definition needs a value for the base: <code>md(space(5))</code> alone is{' '}
          <Code code="UXD_DENSITY_BASE" />.
        </li>
        <li>
          <strong>Name sizes of the scale.</strong> A step is usually <code>space(k)</code>, so a size edited in Spacing moves every
          density built from it. A CSS length (<code>1rem</code>) is valid too, and stands alone. A <code>space(k)</code> the theme
          does not define is <Code code="UXD_REFERENCE_MISSING" />.
        </li>
        <li>
          <strong>The breakpoints are the theme’s.</strong> A definition may name any of them (
          <Link href="/docs/breakpoints">Breakpoints</Link>), and when one moves, every density moves at the new width.
        </li>
      </ul>

      <h3 id="density-runtime">Changing one on a running page</h3>
      <p>
        A density is a custom property that the theme’s stylesheet sets at each breakpoint. So, unlike a breakpoint’s width, it can
        change on a page that is already open:{' '}
        <code>applyTheme({'{'} densities: {'{'} 4: &apos;xs(space(5)) xl(space(7))&apos; {'}'} {'}'})</code> replaces the definition
        and every <code>density(4)</code> on the page follows. That call is what the handler at the top of this page makes. It
        does not write your theme file: the handler gives the JSON to paste into <code>uxdsl.theme.json</code>.
      </p>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Padding and gap: a density.', <>It is the default for the room a component needs.</>],
  ['The component names the token.', <><code>density(4)</code>; the theme says what it is at each breakpoint.</>],
  ['A key is a name.', <>Read its definition; do not assume pixels, a multiplier or <code>space()</code> of the same number.</>],
  ['No ladder in a component.', <>If the progression is shared, it is a density; change it in the theme.</>],
  ['A size that must not step: Spacing.', <><code>space(n)</code>, on purpose.</>],
  ['One edit, every consumer.', <>In the theme file, or with <code>applyTheme</code> on a running page.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function DensityRules() {
  return (
    <section className="doc-section" aria-labelledby="density-rules">
      <h2 id="density-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-density-guide">For AI agents</Link>.</p>
    </section>
  )
}
