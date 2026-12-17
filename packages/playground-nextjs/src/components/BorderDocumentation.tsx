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
        Use <code>border(1)</code> for a shared border and <code>radius(2)</code> for the corners.
        The numbers identify two independent presets. At your current viewport width,
        {' '}<code>radius(2)</code> resolves to <RadiusNow token="2" />.
      </p>
      <pre><code className="language-css">{`.card {
  border: border(1);
  border-radius: radius(2);
}`}</code></pre>
      <p>
        Try editing <code>radius(2)</code> in the <Link href={themePartHref('edges')}>Live theme handler</Link> below.
        Watch the shared and draft cards change together. The live tables and samples follow your edits.
        The compiled example uses a separate theme excerpt.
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
          <strong>Read the preset in the theme.</strong> The base theme defines <code>radius(2)</code> as
          {' '}<code>xs(space(2)) lg(space(3))</code>. It uses <code>0.25rem</code> below 1024px and <code>0.5rem</code>
          {' '}from 1024px up. Both values come from <Link href="/docs/spacing">Spacing</Link>.
        </li>
        <li>
          <strong>Give responsive presets a starting value.</strong> A border or radius written with breakpoint
          functions needs a base step such as <code>xs(0)</code>. Omitting it triggers <Code code="UXD_EDGE_BASE" />.
        </li>
        <li>
          <strong>Choose a shape.</strong> The base theme uses <code>radius(0)</code> for square corners.
          The built-in <code>radius(pill)</code> compiles to <code>9999px</code> and <code>radius(circle)</code>
          {' '}to <code>50%</code>. Equal width and height give a circle. A wider box with 50% rounding gives an ellipse.
        </li>
        <li>
          <strong>Check child content.</strong> Rounded corners alone leave overflowing children visible.
          If an image needs clipping, apply <code>overflow: hidden</code> to its wrapper and check that focus indicators stay visible.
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
          <strong>Choose the color source.</strong> The base <code>border(1)</code> uses <code>color(gray.300)</code>
          in both modes. A preset using <code>1px solid palette(divider.main)</code> follows the
          {' '}<Link href="/docs/palette">Palette</Link> in each mode.
        </li>
        <li>
          <strong>Check the role’s color.</strong> The base <code>outlined</code> Surface applies <code>border(1)</code>
          and then <code>border-color: palette(neutral.main)</code>. The preset still controls width and style.
          To change the color for that role, edit <code>surfaces.outlined.border-color</code>.
        </li>
        <li>
          <strong>Remove a shared border.</strong> The base theme defines <code>border(0)</code> as <code>none</code>.
          The <code>flat</code> Surface uses this preset.
        </li>
      </ul>
    </section>
  )
}

/** In a component: the two functions, what they compile to, and the one exception a component needs. */
export function EdgesUse() {
  return (
    <section className="doc-section" aria-labelledby="edges-use">
      <h2 id="edges-use">Keep a local override across breakpoints</h2>
      <p>
        In this example the card and its draft version share the same border and radius. Apply both classes
        to the draft card with <code>class=&quot;card card--draft&quot;</code>. Only the draft uses a dashed border.
      </p>
      <WriteGet id="borders" />
      <p>
        At 768px both borders grow from 1px to 2px. The draft stays dashed because its <code>border-style</code>
        follows the shared <code>border</code> declaration. At 1024px both cards switch from <code>space(2)</code>
        to <code>space(3)</code> for their corners. The theme updates the CSS variables at each step.
      </p>
      <p>Compare those example values with the active theme at your current width.</p>
      <p>
        <EdgeInCss kind="radii" token="2" />
        <EdgeInCss kind="borders" token="1" />
      </p>
      <p>
        These live samples use the active theme. The draft below also changes the color. Edit the width of
        {' '}<code>border(1)</code> and compare the shared and draft cards.
      </p>
      <EdgeCases />
      <ul>
        <li>
          <strong><code>border()</code> takes the key only.</strong> <code>border(1, red, dashed)</code> is{' '}
          <Code code="UXD_EDGE_ARGUMENT" />: the color and the style of one component are longhands,{' '}
          <code>border-color</code> and <code>border-style</code>, written after <code>border: border(1)</code>.
        </li>
        <li>
          <strong>Round individual corners.</strong> <code>border-radius: radius(2) radius(2) 0 0</code> rounds the top two corners.
          Use <code>border-top-left-radius: radius(3)</code> to change just the top left.
        </li>
        <li>
          <strong>Check the available keys.</strong> The base theme defines numbered borders and radii from 0 to 5.
          An undefined key such as <code>radius(9)</code> triggers <Code code="UXD_EDGE_REFERENCE" />.
          The old forms <code>radius(full)</code> and <code>rounded()</code> trigger <Code code="UXD_SYNTAX_REMOVED" />.
          Use <code>radius(pill)</code> for a pill and <code>radius(k)</code> for a preset.
        </li>
      </ul>
      <h3 id="edges-surface-size">Choose padding and corners on a Surface</h3>
      <p>
        The size in <code>@ds-surface(outlined 3)</code> selects <code>density(3)</code> for padding and
        {' '}<code>radius(3)</code> for corners. Those tokens can change at different widths.
        An explicit radius overrides only the corners.
      </p>
      <pre><code className="language-css">{`.panel { @ds-surface(outlined 3); }
.panel-tight-corners { @ds-surface(outlined 3 radius(2)); }

.panel-roomy {
  @ds-surface(outlined radius(2));
  padding: density(6);
}`}</code></pre>
      <p>
        Why set the last padding separately? A numeric size must exist in both scales, even with an explicit radius.
        The base theme has <code>density(6)</code> but lacks <code>radius(6)</code>, so size 6 triggers
        {' '}<Code code="UXD_SURFACE_SIZE" />. See <Link href="/docs/surfaces">Surfaces</Link> for the other arguments.
      </p>
    </section>
  )
}

/** Where a token is defined, what its value may be, and changing one on a running page. */
export function EdgesDefinition() {
  return (
    <section className="doc-section" aria-labelledby="edges-definition">
      <h2 id="edges-definition">Where a token is written</h2>
      <p>
        Define shared edges in <code>borders</code> and corners in <code>radii</code>. Omitted keys keep their base values.
        Here the project overrides <code>border(1)</code> and adds two named presets for a focus indicator and a card.
      </p>
      <pre><code className="language-json">{`{
  "borders": {
    "1": "xs(1px solid palette(divider.main)) md(2px solid palette(divider.main))",
    "focus": "2px solid palette(primary.main)"
  },
  "radii": {
    "card": "xs(space(4)) md(space(6))"
  }
}`}</code></pre>
      <pre><code className="language-css">{`.card { border: border(1); border-radius: radius(card); }
.field:focus-visible { outline: border(focus); outline-offset: space(1); }`}</code></pre>
      <ul>
        <li>
          <strong>Use CSS strings.</strong> Write <code>&quot;8px&quot;</code> for a radius. A JSON number such as
          {' '}<code>8</code> triggers <Code code="UXD_THEME_INVALID" />. A missing Spacing, Color or Palette reference
          in a preset triggers <Code code="UXD_REFERENCE_MISSING" />.
        </li>
        <li>
          <strong>Check who shares a preset.</strong> In the live theme, <code>radius(2)</code> appears in
          {' '}<EdgeNamedBy kind="radii" token="2" /> and <code>border(1)</code> in <EdgeNamedBy kind="borders" token="1" />.
          These lists show direct theme references. Also check stylesheets and controls that use those Surfaces.
        </li>
        <li>
          <strong>Limit the change to cards.</strong> In the example, <code>radius(card)</code> changes from
          {' '}<code>space(4)</code> to <code>space(6)</code> at <code>md</code>. Other uses of <code>radius(2)</code>
          keep their original progression. The focus outline sits outside the field and leaves its layout size unchanged.
        </li>
      </ul>

      <h3 id="edges-runtime">Changing one on a running page</h3>
      <p>
        After initializing the runtime, use <code>applyTheme({'{'} radii: {'{'} 2: &apos;xs(space(3)) lg(space(5))&apos; {'}'} {'}'})</code>
        {' '}to update every use of <code>radius(2)</code>. Changing the preset at existing breakpoints updates its CSS
        variable. Moving the <code>lg</code> threshold itself requires a rebuild.
        See <Link href="/docs/runtime">Runtime</Link> for initialization and error handling.
      </p>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Corners.', <>Use <code>border-radius: radius(2)</code> for shared rounding.</>],
  ['Borders.', <>Use <code>border: border(1)</code> for a shared width, style and color.</>],
  ['Shapes.', <>Use <code>radius(pill)</code> or <code>radius(circle)</code> for built-in shapes.</>],
  ['Local changes.', <>Write <code>border-style: dashed</code> after the shared border.</>],
  ['Surface size.', <>Check that both Density and Radius define the size key.</>],
  ['Shared changes.', <>Inspect every consumer before editing the preset.</>],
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
