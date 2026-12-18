import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { BorderScale, EdgeCases, EdgeInCss, EdgeNamedBy, RadiusNow, RadiusScale } from './EdgeLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/borders, in reading order. The page holds the Borders & radii part
// of the Live theme handler (ThemePartHere) right after the introduction, and every value,
// table and box in these sections that can follow it does (EdgeLive.tsx reads the same theme
// and the reader's window). The compiled example (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what the two tokens are, why a component names them, and what the box under it does. */
export function EdgesIntro() {
  return (
    <div className="doc-section">
      <p>
        Borders and radii give a component its edge and its corners. <code>border(1)</code> is a whole edge: a width, a style and
        a color. <code>radius(2)</code> is a corner. A component names the token, and the theme says what it is, at each width if
        it changes. In your window <code>radius(2)</code> is <RadiusNow token="2" />.
      </p>
      <p>
        They are tokens so that edges and corners are decided once. Rounder cards, or a heavier edge on wide screens, is one edit
        to the theme: no component carries a pixel of its own.
      </p>
      <p>
        The box below is the Borders &amp; radii part of the <Link href={themePartHref('edges')}>Live theme handler</Link>, the
        same component as on its own page. Change a token in it and this page follows: its own cards and tables, and the boxes
        under it.
      </p>
    </div>
  )
}

/** The corners: every Radius token, what it looks like, and its value from each breakpoint up. */
export function EdgeCorners() {
  return (
    <section className="doc-section" aria-labelledby="edge-corners">
      <h2 id="edge-corners">The corners</h2>
      <p>
        Each row is a Radius token of this page, read from the theme the page is running, with its value from each breakpoint
        up. A dimmed value is kept from the breakpoint before it.
      </p>
      <RadiusScale />
      <ul>
        <li>
          <strong>A key is a name, not a size.</strong> <code>radius(2)</code> is not two pixels: it is what the theme says, here
          a size of the <Link href="/docs/spacing">Spacing</Link> scale. A key can be a word too: <code>radius(card)</code>.
        </li>
        <li>
          <strong>A corner steps at breakpoints.</strong> <code>xs(space(2)) lg(space(3))</code> is one corner below{' '}
          <code>lg</code> and another from it up; it does not grow in between. A token written with breakpoints needs its base,{' '}
          <code>xs</code>, or it is <Code code="UXD_EDGE_BASE" />.
        </li>
        <li>
          <strong>Two shapes are built in.</strong> <code>radius(pill)</code> rounds the short side whole and{' '}
          <code>radius(circle)</code> makes a circle of a box with equal sides. They belong to the language, not to the theme, so
          no theme changes them.
        </li>
        <li>
          <strong><code>radius(0)</code> is a square corner.</strong> It is a token like the others, so a square corner written
          with it is still a decision of the theme.
        </li>
        <li>
          <strong>A size on a directive picks the corner.</strong> <code>@ds-surface(outlined 3)</code> takes{' '}
          <code>radius(3)</code> for its corners, with <code>density(3)</code> for its padding (
          <Link href="/docs/surfaces">Surfaces</Link>).
        </li>
        <li>
          <strong>A radius does not clip.</strong> A child with its own background still shows past the corner. Add{' '}
          <code>overflow: hidden</code> where it must not.
        </li>
      </ul>
    </section>
  )
}

/** The edges: every Border token as it is in the reader's window, and who names it. */
export function EdgeBorders() {
  return (
    <section className="doc-section" aria-labelledby="edge-borders">
      <h2 id="edge-borders">The edges</h2>
      <p>
        Each row is a Border token of this page as it is in your window: its width, its style and its color, and the values of
        the theme that name it.
      </p>
      <BorderScale />
      <ul>
        <li>
          <strong>A border is three decisions in one.</strong> <code>border: border(1)</code> sets the width, the style and the
          color together, on the four sides. One side takes it too: <code>border-bottom: border(1)</code>.
        </li>
        <li>
          <strong>Its width can be a size of the scale.</strong> <code>space(1) solid color(gray.300)</code> is as thick as{' '}
          <code>space(1)</code>, so it follows the Spacing scale.
        </li>
        <li>
          <strong>Its color can follow a role.</strong> <code>1px solid palette(divider.main)</code> follows the{' '}
          <Link href="/docs/palette">Palette</Link>, dark mode included. The base theme writes its borders with a gray of the{' '}
          <Link href="/docs/colors">collection</Link>, the same in both modes, and its Surfaces paint the edge with a role on
          top of it (<code>border-color</code>).
        </li>
        <li>
          <strong><code>border(0)</code> is no edge.</strong> Write it, not <code>none</code>, to take a shared edge away: the
          intent stays a token the theme can change.
        </li>
        <li>
          <strong>A border steps like a corner.</strong> <code>xs(1px solid …) md(2px solid …)</code> is a heavier edge from{' '}
          <code>md</code> up, with the same base rule.
        </li>
      </ul>
    </section>
  )
}

/** In a component: the two functions, what they compile to, and the one exception a component needs. */
export function EdgesUse() {
  return (
    <section className="doc-section" aria-labelledby="edges-use">
      <h2 id="edges-use">Name the token, then the exception</h2>
      <p>
        Write <code>border: border(k)</code> and <code>border-radius: radius(k)</code>. Each compiles to a custom property the
        theme’s stylesheet sets, and sets again at each breakpoint where the token changes:
      </p>
      <WriteGet id="borders" />
      <p>
        <EdgeInCss kind="radii" token="2" />
        <EdgeInCss kind="borders" token="1" />
      </p>
      <p>
        When one component differs, keep the token and write what differs after it. Each box below is drawn by the declarations
        under it:
      </p>
      <EdgeCases />
      <ul>
        <li>
          <strong><code>border()</code> takes the key only.</strong> <code>border(1, red, dashed)</code> is{' '}
          <Code code="UXD_EDGE_ARGUMENT" />: the color and the style of one component are longhands,{' '}
          <code>border-color</code> and <code>border-style</code>, written after <code>border: border(1)</code>.
        </li>
        <li>
          <strong>A longhand after it stays.</strong> The token changes at its breakpoints through its custom property, so{' '}
          <code>border-style: dashed</code> holds at every width without being repeated.
        </li>
        <li>
          <strong>A corner per side.</strong> <code>border-radius: radius(2) radius(2) 0 0</code> rounds the top only;{' '}
          <code>border-top-left-radius: radius(3)</code> names one corner.
        </li>
        <li>
          <strong>A key the theme does not have fails.</strong> <code>radius(9)</code> is <Code code="UXD_EDGE_REFERENCE" />,
          with the keys that exist and the nearest one. The former <code>radius(full)</code> and <code>rounded()</code> are{' '}
          <Code code="UXD_SYNTAX_REMOVED" />, with what to write.
        </li>
      </ul>
      <pre><code className="language-css">{`.card { border: border(1); border-radius: radius(2); }
.card--draft { border: border(1); border-style: dashed; border-color: palette(primary.main); }
.tab { border-bottom: border(2); border-radius: radius(2) radius(2) 0 0; }
.chip { border-radius: radius(pill); }
.tag { border-radius: radius(full); }  /* UXD_SYNTAX_REMOVED: write radius(pill) */
.note { border: border(1, red, dashed); }  /* UXD_EDGE_ARGUMENT: the key only, then the longhands */`}</code></pre>
    </section>
  )
}

/** Where a token is defined, what its value may be, and changing one on a running page. */
export function EdgesDefinition() {
  return (
    <section className="doc-section" aria-labelledby="edges-definition">
      <h2 id="edges-definition">Where a token is written</h2>
      <p>
        In two families of the theme file: <code>borders</code> and <code>radii</code>, a key and its value. Write only what
        changes; a token you leave out keeps the base theme’s value. A new key is a new token:
      </p>
      <pre><code className="language-json">{`{
  "borders": {
    "1": "xs(1px solid palette(divider.main)) md(2px solid palette(divider.main))",
    "focus": "2px solid palette(primary.main)"
  },
  "radii": {
    "2": "xs(space(3)) lg(space(4))",
    "card": "xs(space(4)) md(space(6))"
  }
}`}</code></pre>
      <pre><code className="language-css">{`.card { border: border(1); border-radius: radius(card); }
.field:focus { border: border(focus); }`}</code></pre>
      <ul>
        <li>
          <strong>A value is a text.</strong> A CSS value (<code>8px</code>, <code>1px solid currentcolor</code>), a token (
          <code>space(3)</code>, <code>palette(divider.main)</code>) or a responsive expression of them. A number where a text
          belongs (<code>8</code> for <code>&quot;8px&quot;</code>) is <Code code="UXD_THEME_INVALID" />.
        </li>
        <li>
          <strong>What it names must exist.</strong> A <code>space(k)</code>, a color or a role the theme does not have is{' '}
          <Code code="UXD_REFERENCE_MISSING" />. The message names the chain to the missing token; for a <code>space(k)</code> it also
          lists the keys that exist.
        </li>
        <li>
          <strong>The theme names them too.</strong> On this page <code>radius(2)</code> is named by{' '}
          <EdgeNamedBy kind="radii" token="2" />, and <code>border(1)</code> by <EdgeNamedBy kind="borders" token="1" />. Change
          the token and each of them follows; change one of those fields to move only that role.
        </li>
        <li>
          <strong>To retune, edit the token.</strong> “Cards should be rounder on desktop” is one edit to{' '}
          <code>radii.2</code>; the components keep saying <code>radius(2)</code>. For one exceptional card, choose another token
          or write the longhand after it.
        </li>
      </ul>

      <h3 id="edges-runtime">Changing one on a running page</h3>
      <p>
        Each token is a custom property (<code>--uxdsl__radius__2</code>, <code>--uxdsl__border__1</code>), so it can change on a
        page that is already open: <code>applyTheme({'{'} radii: {'{'} 2: &apos;xs(space(3)) lg(space(5))&apos; {'}'} {'}'})</code>{' '}
        rounds every card, button and field that names it. The handler at the top of this page calls the same function. A change
        to these two families is always a change of values, a new token and a token that steps at other breakpoints included:
        nothing a component was compiled to changes, so none needs a rebuild.
      </p>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Corners: a token.', <><code>border-radius: radius(2)</code>.</>],
  ['Edges: a token.', <><code>border: border(1)</code>, a width, a style and a color.</>],
  ['The theme writes the value.', <>At each breakpoint, if it changes.</>],
  ['pill and circle are built in.', <>The same in every theme.</>],
  ['One exception: a longhand after the token.', <><code>border-style: dashed</code>.</>],
  ['To retune, edit the token.', <>Not the component.</>],
]

/** The page in six lines, then where the coding agents' guides are. */
export function EdgesRules() {
  return (
    <section className="doc-section" aria-labelledby="edges-rules">
      <h2 id="edges-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>
        The guides for coding agents are on For AI agents: <Link href="/docs/for-ai-agents#ai-borders-guide">Borders</Link> and{' '}
        <Link href="/docs/for-ai-agents#ai-radii-guide">Radii</Link>.
      </p>
    </section>
  )
}
