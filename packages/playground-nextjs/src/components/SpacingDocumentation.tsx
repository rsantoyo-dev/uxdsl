import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { SpaceNow, SpacingScale, SpacingStable } from './SpacingLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/spacing, in reading order. The page holds the Spacing part of the
// Live theme handler (ThemePartHere) right after the introduction, and every value, table and
// example in these sections that can follow it does (SpacingLive.tsx reads the same theme).
// The compiled example (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what the scale is, who uses it, and what the box under it does. */
export function SpacingIntro() {
  return (
    <div className="doc-section">
      <p>
        Spacing is the list of sizes the theme allows. <code>space(4)</code> is <SpaceNow token="4" /> on this page, at every window
        width. The theme lists the sizes once, under <code>spacing</code>; a stylesheet names a size and never writes the length.
      </p>
      <p>
        Most of the time it is the theme that names them. A <Link href="/docs/densities">Density</Link> is a size per breakpoint, and
        a radius, a border or a text size is often a size too. So Spacing is the foundation: change a size and everything built
        from it moves. A component’s padding and gap are written with a density; <code>space(n)</code> is for a size that must not
        change with the window.
      </p>
      <p>
        The box below is the Spacing part of the <Link href={themePartHref('spacing')}>Live theme handler</Link>, the same component
        as on its own page. Change a size in it and this page follows: its own spacing, the table and the examples under it.
      </p>
    </div>
  )
}

/** The scale: every size, its value, and what the theme builds from it. */
export function SpacingScaleSection() {
  return (
    <section className="doc-section" aria-labelledby="spacing-scale">
      <h2 id="spacing-scale">The scale</h2>
      <p>
        Each row is a size of this page, read from the theme the page is running, with everything in that theme that names it.
        Before changing a size, read its last column: those tokens and roles change with it.
      </p>
      <SpacingScale />
      <ul>
        <li>
          <strong>A key is a position, not a measure.</strong> <code>space(4)</code> is the entry <code>4</code> of the theme’s{' '}
          <code>spacing</code>: not four pixels, and not four times a unit as in other frameworks. The sizes do not grow evenly, so
          read the value. A key the theme does not define is <Code code="UXD_SPACE_REFERENCE" />, which names the nearest ones.
        </li>
        <li>
          <strong>One value at every width.</strong> <code>space(n)</code> never changes at a breakpoint. That is its job, and the
          reason a component’s padding is a density instead.
        </li>
        <li>
          <strong>The same at every width is not a fixed number of pixels.</strong> The base theme writes its sizes in{' '}
          <code>rem</code>, so they follow the reader’s font size. The pixel column assumes a root of 16px.
        </li>
        <li>
          <strong><code>space(0)</code> is zero.</strong> Write it to remove a size, so the intent stays a token.
        </li>
      </ul>
    </section>
  )
}

/** In a stylesheet: when a size is the right token, and what it compiles to. */
export function SpacingUse() {
  return (
    <section className="doc-section" aria-labelledby="spacing-use">
      <h2 id="spacing-use">When to write a size yourself</h2>
      <p>
        When something should measure the same on a phone and on a wide screen: an icon, an avatar, a thumbnail, the room around a
        rule. These three squares are drawn with <code>space()</code>: resize the window and they stay; change their size in the
        handler above and they follow.
      </p>
      <SpacingStable />
      <p>This is what the compiler writes: one custom property for each size, and no media query.</p>
      <WriteGet id="spacing" />
      <ul>
        <li>
          <strong>Padding and gap of a component: a density.</strong> <code>density(4)</code> changes at the theme’s breakpoints,
          with every other component (<Link href="/docs/densities">Density</Link>).
        </li>
        <li>
          <strong>Do not choose <code>space(4)</code> because it matches <code>density(4)</code> today.</strong> In the base theme they
          match below <code>md</code> and differ from it up. Choose by what the element should do when the window changes.
        </li>
        <li>
          <strong>Do not write the length.</strong> <code>0.75rem</code> looks the same as <code>space(4)</code> and stops following
          the theme.
        </li>
        <li>
          <strong>For arithmetic, use <code>calc()</code>.</strong> <code>calc(space(4) * 2)</code> compiles. A Sass operator or{' '}
          <code>math.div()</code> does not work on a token, which is a string to Sass.
        </li>
      </ul>
      <pre><code className="language-css">{`.icon { width: space(6); height: space(6); }
.avatar { width: space(8); height: space(8); border-radius: radius(circle); }
.rule { border-block-start: border(1); margin-block: space(5); }
.double { width: calc(space(4) * 2); }
.icon { width: space(17); }  /* UXD_SPACE_REFERENCE: did you mean space(16)? */`}</code></pre>
    </section>
  )
}

/** Where a size is defined, what follows it, and changing one on a running page. */
export function SpacingDefinition() {
  return (
    <section className="doc-section" aria-labelledby="spacing-definition">
      <h2 id="spacing-definition">Where a size is written</h2>
      <p>
        In one place: <code>spacing</code> in the theme file, a key and one CSS length. Write only what changes; a key you leave out
        keeps the base theme’s value. A new key is a new size:
      </p>
      <pre><code className="language-json">{`{
  "spacing": { "4": "0.875rem", "gutter": "1.25rem" }
}`}</code></pre>
      <pre><code className="language-css">{`.toolbar { display: flex; gap: space(4); }
.page { max-width: calc(100% - space(gutter) * 2); }`}</code></pre>

      <h3 id="spacing-consumers">What moves with a size</h3>
      <p>
        Changing <code>spacing.4</code> changes every <code>space(4)</code> in a stylesheet and every density, radius, border and
        text role of the theme that names it: the last column of the table above. Changing <code>densities.4</code> changes only{' '}
        <code>density(4)</code>. So to make one card roomier, give the card another token; edit a size only when everything built
        from it should change.
      </p>

      <h3 id="spacing-runtime">Changing one on a running page</h3>
      <p>
        A size is a custom property, so it can change on a page that is already open:{' '}
        <code>applyTheme({'{'} spacing: {'{'} 4: &apos;1rem&apos; {'}'} {'}'})</code> replaces it, and everything that names it
        follows. The handler at the top of this page calls the same function. It does not write your theme file: the handler gives
        the JSON to paste into <code>uxdsl.theme.json</code>.
      </p>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Spacing is the scale.', <>One value per size, the same at every width; the theme owns the values.</>],
  ['A key is a position.', <>Read its value; do not assume pixels or a multiplier.</>],
  ['A component’s padding and gap: a density.', <>It is built from these sizes and changes with the window.</>],
  ['A size that must not step: space(n).', <>An icon, an avatar, the room around a rule.</>],
  ['Never the length.', <><code>space(4)</code>, not <code>0.75rem</code>; <code>calc()</code> for arithmetic.</>],
  ['A size is shared.', <>Changing one moves every density, radius, border and text role built from it.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function SpacingRules() {
  return (
    <section className="doc-section" aria-labelledby="spacing-rules">
      <h2 id="spacing-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-spacing-guide">For AI agents</Link>.</p>
    </section>
  )
}
