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
        Use <code>shadow(2)</code> to apply a shared <code>box-shadow</code>. In the active theme at this width,
        {' '}<code>shadow(2)</code> has <ShadowNow token="2" />.
      </p>
      <pre><code className="language-css">{`.card { box-shadow: shadow(2); }`}</code></pre>
      <p>
        In the <Link href={themePartHref('shadows')}>Live theme handler</Link> below, select <code>shadow(2)</code>.
        With the base theme, choose <code>xs</code> and increase the blur of the second layer.
        Watch the card, button and menu change together. The tables follow your edits.
        The compiled example further down uses its own theme excerpt.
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
        Compare the presets at the current viewport width. The last column lists direct references in the active theme.
        Stylesheets can also use a token without appearing in that list.
      </p>
      <ShadowScale />
      <ul>
        <li>
          <strong>Choose by appearance.</strong> The number identifies a preset. Each theme defines its own progression.
          A shadow leaves the stacking order unchanged. Use CSS stacking rules to control which element appears on top.
        </li>
        <li>
          <strong>Check the scope.</strong> In the base theme, the contained Surface uses <code>shadow(1)</code>
          and the contained Input uses <code>shadow(2)</code> on focus. Changing a shared preset affects those consumers too.
        </li>
        <li>
          <strong>Remove a shadow.</strong> The base theme sets <code>shadow(0)</code> to <code>none</code>.
          Use that token to follow the theme, or <code>box-shadow: none</code> for a local exception.
        </li>
        <li>
          <strong>Check both modes.</strong> A literal such as <code>rgba(0, 0, 0, 0.12)</code> stays the same.
          A layer using <code>palette(primary.main, 0.3)</code> follows the active
          {' '}<Link href="/docs/palette">Palette</Link>. Its visibility also depends on the background.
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
        Select a preset to inspect each layer. The base theme gives <code>shadow(1)</code> through <code>shadow(5)</code>
        two outer layers each. Select <code>shadow(0)</code> to see the empty state.
      </p>
      <ShadowLayers />
      <ul>
        <li>
          <strong>Start with two offsets.</strong> In <code>0 2px 6px rgba(0, 0, 0, 0.12)</code>, the shadow moves
          0 horizontally and 2px down. The third length sets the blur radius to 6px.
        </li>
        <li>
          <strong>Adjust the edges.</strong> A fourth length sets the spread. Blur and spread both default to zero.
          For example, <code>0 0 0 3px currentColor</code> draws a sharp ring. Add <code>inset</code> to draw
          a shadow inside the box.
        </li>
        <li>
          <strong>Separate layers with commas.</strong> The first shadow paints above later shadows of the same kind.
          Commas inside <code>rgba()</code>, <code>color()</code> or <code>palette()</code> stay inside that function.
        </li>
        <li>
          <strong>Reuse theme values.</strong> In <code>0 space(1) space(3) color(black, 0.12)</code>,
          {' '}<Link href="/docs/spacing">Spacing</Link> controls the vertical offset and blur.
          The <Link href="/docs/colors">Color</Link> reference uses black at 12% opacity.
          Omitting the color uses the element’s <code>currentColor</code>.
        </li>
      </ul>
    </section>
  )
}

/** In a component: the function, what it compiles to, and a state as another token. */
export function ShadowsUse() {
  return (
    <section className="doc-section" aria-labelledby="shadows-use">
      <h2 id="shadows-use">Change the layers at a breakpoint</h2>
      <p>
        To change only the cards, define a separate <code>card</code> preset. Here it has one layer below 768px.
        From <code>md</code> up, the new value replaces the entire list. It repeats the first layer and adds a softer one.
      </p>
      <WriteGet id="shadows" />
      <p>
        The card keeps both layers at <code>lg</code> and <code>xl</code>. The component always reads
        {' '}<code>var(--uxdsl__shadow__card)</code>. The media query changes the variable in the theme stylesheet.
        Responsive presets need a base value. Omitting <code>xs</code> here triggers <Code code="UXD_SHADOW_BASE" />.
      </p>
      <h3 id="shadow-states">Switch presets on hover and keyboard focus</h3>
      <p>
        Hover over the button or use Tab to focus it. This live example switches from <code>shadow(1)</code>
        {' '}to <code>shadow(4)</code>. The keyboard focus outline remains visible independently of the shadow.
      </p>
      <ShadowLift />
      <ul>
        <li>
          <strong>Pass one key.</strong> <code>shadow(1, 2)</code> triggers <Code code="UXD_SHADOW_ARGUMENT" />.
          The base theme has no <code>shadow(9)</code>, so that reference triggers <Code code="UXD_SHADOW_REFERENCE" />.
          Replace the removed <code>elevation(3)</code> spelling with <code>shadow(3)</code>
          {' '}(<Code code="UXD_SYNTAX_REMOVED" />).
        </li>
        <li>
          <strong>Use these presets with <code>box-shadow</code>.</strong> CSS <code>text-shadow</code> and
          {' '}<code>drop-shadow()</code> reject spread lengths and <code>inset</code>. A single <code>drop-shadow()</code>
          also expects just one shadow.
        </li>
        <li>
          <strong>Check for clipping.</strong> An ancestor with <code>overflow: hidden</code> can clip an outer
          shadow or focus outline where it extends past that ancestor’s bounds.
        </li>
      </ul>
    </section>
  )
}

/** Where a shadow is defined, what its value may be, and changing one on a running page. */
export function ShadowsDefinition() {
  return (
    <section className="doc-section" aria-labelledby="shadows-definition">
      <h2 id="shadows-definition">Combine outer and inset shadows</h2>
      <p>
        Add named presets under <code>shadows</code> in your theme JSON. This example keeps the base presets,
        adds an inset shadow for a panel and defines a ring that follows the primary color.
      </p>
      <pre><code className="language-json">{`{
  "shadows": {
    "inset": "inset 0 space(1) space(3) color(black, 0.2)",
    "focus": "0 0 0 3px palette(primary.main, 0.3)"
  }
}`}</code></pre>
      <pre><code className="language-css">{`.well { box-shadow: shadow(1), shadow(inset); }

.field:focus-visible {
  outline: 2px solid palette(primary.main);
  outline-offset: 2px;
  box-shadow: shadow(focus);
}`}</code></pre>
      <ul>
        <li>
          <strong>Count the layers.</strong> With the base <code>shadow(1)</code>, the well has two outer layers
          and one inset layer. A preset that resolves to <code>none</code> must stand alone.
          Mixing <code>none</code> into a list invalidates the whole CSS value.
        </li>
        <li>
          <strong>Use a nonempty string.</strong> A JSON number triggers <Code code="UXD_THEME_INVALID" />.
          A missing Color, Palette or Spacing reference in a preset triggers <Code code="UXD_REFERENCE_MISSING" />.
        </li>
        <li>
          <strong>Decide who should change.</strong> In the live theme, <code>shadow(1)</code> is referenced by
          {' '}<ShadowNamedBy token="1" />. To change only one <Link href="/docs/surfaces">Surface</Link>,
          select another preset in its rule, for example <code>@ds-surface(contained shadow(3))</code>.
        </li>
      </ul>

      <h3 id="shadows-runtime">Update a shadow at runtime</h3>
      <p>
        After initializing the <Link href="/docs/runtime">runtime</Link>, this patch replaces the entire <code>shadow(2)</code> definition with one layer at every width. It also changes the base contained Input’s focus shadow.
      </p>
      <pre><code className="language-js">{`applyTheme({
  shadows: { "2": "0 8px 24px color(black, 0.18)" }
})`}</code></pre>
      <p>
        You can update layers and use existing breakpoints without rebuilding. Moving a breakpoint threshold itself
        requires a rebuild. The stylesheet below shows the live theme’s current shadow variables.
      </p>
      <ShadowSheet />
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Choose a preset.', <>Use <code>box-shadow: shadow(2)</code> for shared styling.</>],
  ['Check its layers.', <>Only commas outside functions separate layers.</>],
  ['Check the breakpoints.', <>Each step replaces the entire shadow list.</>],
  ['Check the states.', <>Keep keyboard focus visible in both modes.</>],
  ['Remove a shadow.', <>Use <code>shadow(0)</code> on its own in the base theme.</>],
  ['Check the scope.', <>Trace shared consumers before editing a preset.</>],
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
