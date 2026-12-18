import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { ShadowLayers, ShadowLift, ShadowNamedBy, ShadowNow, ShadowScale, ShadowSheet } from './ShadowLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/shadows, in reading order. The page holds the Shadows part of the
// Live theme handler (ThemePartHere) right after the introduction, and every value, table and
// box in these sections that can follow it does (ShadowLive.tsx reads the same theme and the
// reader's window). The compiled example (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what a shadow token is, why a component names it, and what the box under it does. */
export function ShadowsIntro() {
  return (
    <div className="doc-section">
      <p>
        Shadows give a component its depth. <code>shadow(2)</code> is a <code>box-shadow</code> with a name: one or more layers,
        each an offset, a blur, a spread and a color. A component names the token, and the theme says what it is, at each width
        if it changes. In your window <code>shadow(2)</code> is made of <ShadowNow token="2" />.
      </p>
      <p>
        It is a token so that depth is decided once. A card, a menu and a dialog sit at depths that mean the same everywhere, and
        a softer shadow under every card is one edit to the theme.
      </p>
      <p>
        The box below is the Shadows part of the <Link href={themePartHref('shadows')}>Live theme handler</Link>, the same
        component as on its own page. Change a shadow in it and this page follows: its own cards, the tables and the boxes under
        it.
      </p>
    </div>
  )
}

/** The shadows: every token as it is in the reader's window, and who names it. */
export function ShadowTokens() {
  return (
    <section className="doc-section" aria-labelledby="shadow-tokens">
      <h2 id="shadow-tokens">The shadows</h2>
      <p>
        Each row is a Shadow token of this page as it is in your window, read from the theme the page is running: what it looks
        like, its layers, and the values of the theme that name it.
      </p>
      <ShadowScale />
      <ul>
        <li>
          <strong>A key is a name, not a strength.</strong> Only what the theme writes makes <code>shadow(3)</code> deeper than{' '}
          <code>shadow(2)</code>. It is not a <code>z-index</code> either: a shadow does not change what is on top. A key can be a
          word too: <code>shadow(focus)</code>.
        </li>
        <li>
          <strong><code>shadow(0)</code> is no shadow.</strong> It is a token like the others, so a flat component written with
          it is still a decision of the theme.
        </li>
        <li>
          <strong>A shadow can step at breakpoints.</strong> <code>xs(…) md(…)</code> is one shadow below <code>md</code> and
          another from it up. A token written with breakpoints needs its base, <code>xs</code>, or it is{' '}
          <Code code="UXD_SHADOW_BASE" />.
        </li>
        <li>
          <strong>Its color decides what dark mode does.</strong> A layer written <code>rgba(0, 0, 0, 0.12)</code> is the same
          in both modes, and a black shadow hardly shows on a dark canvas. One written <code>palette(primary.main, 0.3)</code> follows the role, dark mode included (
          <Link href="/docs/palette">Palette</Link>).
        </li>
      </ul>
    </section>
  )
}

/** What a shadow is made of: its layers, read one by one. */
export function ShadowAnatomy() {
  return (
    <section className="doc-section" aria-labelledby="shadow-layers">
      <h2 id="shadow-layers">A shadow is a list of layers</h2>
      <p>
        Pick a shadow to read its layers in your window. The base theme writes each of its shadows from 1 to 5 as two layers: a tight
        one close to the box and a wider, softer one around it. <code>shadow(0)</code> is <code>none</code>.
      </p>
      <ShadowLayers />
      <ul>
        <li>
          <strong>A layer is offsets, a blur, a spread and a color.</strong> <code>0 2px 6px rgba(0, 0, 0, 0.12)</code> sits two
          pixels down and is blurred over six. The spread is optional, and <code>inset</code> draws the layer inside the box.
        </li>
        <li>
          <strong>A comma starts the next layer.</strong> The first one is drawn on top. A color keeps its own commas:{' '}
          <code>rgba(0, 0, 0, 0.1)</code> is one word of its layer.
        </li>
        <li>
          <strong>A length can be a size of the scale.</strong> <code>0 space(1) space(3) color(black, 0.12)</code> follows the{' '}
          <Link href="/docs/spacing">Spacing</Link> scale.
        </li>
        <li>
          <strong>A color can come from the theme.</strong> <code>color(black, 0.12)</code> is the black of the{' '}
          <Link href="/docs/colors">collection</Link> at 12%; the number after the comma is its opacity.
        </li>
      </ul>
    </section>
  )
}

/** In a component: the function, what it compiles to, and a state as another token. */
export function ShadowsUse() {
  return (
    <section className="doc-section" aria-labelledby="shadows-use">
      <h2 id="shadows-use">Name the depth</h2>
      <p>
        Write <code>box-shadow: shadow(k)</code>. It compiles to a custom property the theme’s stylesheet sets, and sets again at
        each breakpoint where the shadow changes:
      </p>
      <WriteGet id="shadows" />
      <p>
        A component that rises under the pointer does not get a shadow of its own. It names another token for that state:
      </p>
      <ShadowLift />
      <ul>
        <li>
          <strong>A state is another token.</strong> Resting on <code>shadow(1)</code> and rising to <code>shadow(4)</code> keeps
          both depths in the theme.
        </li>
        <li>
          <strong><code>shadow()</code> takes the key only.</strong> A second argument, <code>shadow(2, 3)</code>, is{' '}
          <Code code="UXD_SHADOW_ARGUMENT" />. A key
          the theme does not have is <Code code="UXD_SHADOW_REFERENCE" />, with the keys that exist and the nearest one. The
          former <code>elevation()</code> is <Code code="UXD_SYNTAX_REMOVED" />, with what to write.
        </li>
        <li>
          <strong>One flat component.</strong> <code>box-shadow: shadow(0)</code> keeps it a token. A plain{' '}
          <code>box-shadow: none</code> takes the shadow away from that component whatever the theme says.
        </li>
        <li>
          <strong>It is made for <code>box-shadow</code>.</strong> A shadow with a spread or an <code>inset</code> is not a
          valid <code>text-shadow</code> or <code>drop-shadow()</code>, and <code>drop-shadow()</code> takes one layer only, so
          none of the base theme’s two-layer shadows works in it. The compiler does not check that, and the browser drops
          the declaration.
        </li>
        <li>
          <strong>A shadow can be cut.</strong> It is drawn outside the box, so an ancestor with <code>overflow: hidden</code>{' '}
          clips it.
        </li>
      </ul>
      <pre><code className="language-css">{`.card { box-shadow: shadow(2); }
.card:hover { box-shadow: shadow(4); }
.card--flat { box-shadow: shadow(0); }
.menu { box-shadow: shadow(9); }  /* UXD_SHADOW_REFERENCE: the theme has no shadow 9 */
.dialog { box-shadow: elevation(3); }  /* UXD_SYNTAX_REMOVED: write shadow(3) */`}</code></pre>
    </section>
  )
}

/** Where a shadow is defined, what its value may be, and changing one on a running page. */
export function ShadowsDefinition() {
  return (
    <section className="doc-section" aria-labelledby="shadows-definition">
      <h2 id="shadows-definition">Where a shadow is written</h2>
      <p>
        In one family of the theme file: <code>shadows</code>, a key and its value. Write only what changes; a shadow you leave
        out keeps the base theme’s value. A new key is a new token:
      </p>
      <pre><code className="language-json">{`{
  "shadows": {
    "2": "xs(0 1px 2px color(black, 0.08)) md(0 2px 4px color(black, 0.06), 0 6px 16px color(black, 0.14))",
    "focus": "0 0 0 3px palette(primary.main, 0.3)",
    "inset": "inset 0 1px 3px color(black, 0.2)"
  }
}`}</code></pre>
      <pre><code className="language-css">{`.card { box-shadow: shadow(2); }
.field:focus { box-shadow: shadow(focus); }
.well { box-shadow: shadow(1), shadow(inset); }`}</code></pre>
      <ul>
        <li>
          <strong>A value is a text.</strong> A <code>box-shadow</code> as CSS writes it, <code>none</code>, or a responsive
          expression of them. A number where a text belongs is <Code code="UXD_THEME_INVALID" />.
        </li>
        <li>
          <strong>What it names must exist.</strong> A color, a role or a <code>space(k)</code> the theme does not have is{' '}
          <Code code="UXD_REFERENCE_MISSING" />. The message names the chain to the missing token; for a <code>space(k)</code> it also
          lists the keys that exist.
        </li>
        <li>
          <strong>Two tokens can share a box.</strong> <code>box-shadow: shadow(1), shadow(inset)</code> draws both, the first
          on top.
        </li>
        <li>
          <strong>The theme names them too.</strong> On this page <code>shadow(1)</code> is named by{' '}
          <ShadowNamedBy token="1" />. Change the token and each of them follows; change that field to move only that role (
          <Link href="/docs/surfaces">Surfaces</Link>).
        </li>
        <li>
          <strong>To retune, edit the token.</strong> “Softer shadows under every card” is one edit to <code>shadows.1</code>,
          keeping its layers; the components keep saying <code>shadow(1)</code>. For one card with less depth, name another
          token on that card.
        </li>
      </ul>

      <h3 id="shadows-runtime">Changing one on a running page</h3>
      <p>
        Each shadow is a custom property (<code>--uxdsl__shadow__2</code>), so it can change on a page that is already open:{' '}
        <code>applyTheme({'{'} shadows: {'{'} 2: &apos;0 8px 24px color(black, 0.18)&apos; {'}'} {'}'})</code> deepens every
        component that names it. The handler at the top of this page calls the same function. A change to this family is always a
        change of values, a new token and a shadow that steps at other breakpoints included: nothing a component was compiled to
        changes, so none needs a rebuild.
      </p>
      <ShadowSheet />
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Depth: a token.', <><code>box-shadow: shadow(2)</code>.</>],
  ['A key is a name.', <>Not a strength, not a <code>z-index</code>.</>],
  ['The theme writes the layers.', <>Offsets, blur, spread and color, at each breakpoint if they change.</>],
  ['A state is another token.', <>Rest on <code>shadow(1)</code>, rise to <code>shadow(4)</code>.</>],
  ['shadow(0) is no shadow.', <>Still a token.</>],
  ['To retune, edit the token.', <>Not the component.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function ShadowsRules() {
  return (
    <section className="doc-section" aria-labelledby="shadows-rules">
      <h2 id="shadows-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-shadows-guide">For AI agents</Link>.</p>
    </section>
  )
}
