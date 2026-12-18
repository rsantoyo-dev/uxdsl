import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { BreakpointChips, BreakpointInspector, BreakpointScale, BreakpointWidth } from './BreakpointLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/breakpoints, in reading order. The page holds the Breakpoints part
// of the Live theme handler (ThemePartHere) right after the introduction, and every number,
// table and example in these sections that can follow it does (BreakpointLive.tsx reads the
// same breakpoints). The compiled examples (WriteGet) are compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what a breakpoint is, and what the box under it does. */
export function BreakpointIntro() {
  return (
    <div className="doc-section">
      <p>
        A breakpoint is a name for a window width: on this page <code>md</code> means “<BreakpointWidth name="md" /> and wider”. The
        theme lists the names once, under <code>breakpoints</code>. Use{' '}
        <code>md(row)</code> for one value or <code>@media (--md)</code> for a block, and UXDSL writes the media query.
      </p>
      <p>
        The editor below also appears in the <Link href={themePartHref('breakpoints')}>Live theme handler</Link>. Moving a threshold updates the live tables, layout and chips.
        The compiled examples below keep their own theme with <code>md</code> at 800px.
      </p>
    </div>
  )
}

/** The scale: which breakpoints there are, what each covers and how it is written. */
export function BreakpointScaleSection() {
  return (
    <section className="doc-section" aria-labelledby="breakpoint-scale">
      <h2 id="breakpoint-scale">The scale</h2>
      <p>Each row is a breakpoint of this page, read from the theme the page is running, with the two ways a stylesheet names it.</p>
      <BreakpointScale />
      <ul>
        <li>
          <strong>A name is a width, not a device.</strong> <code>md</code> does not mean “tablet”; it means the window is at least that
          wide. Breakpoints measure the viewport: for a component that follows its container, write native <code>@container</code>{' '}
          next to UXDSL.
        </li>
        <li>
          <strong>A breakpoint applies from its width up.</strong> Each nonzero breakpoint compiles to a <code>min-width</code> query, so a rule for{' '}
          <code>md</code> also applies at <code>lg</code> and <code>xl</code>, until one of them says something else.
        </li>
        <li>
          <strong><code>xs</code> is the base.</strong> Its width is 0, so it has no media query: what is written for <code>xs</code> is
          the plain rule, and every other breakpoint adds to it.
        </li>
      </ul>
    </section>
  )
}

/** One value per breakpoint: the function form, how a value persists, and what it compiles to. */
export function BreakpointValues() {
  return (
    <section className="doc-section" aria-labelledby="breakpoint-values">
      <h2 id="breakpoint-values">One value per breakpoint</h2>
      <p>
        Put the breakpoint’s name around the value: <code>flex-direction: xs(column) md(row);</code>. Read it from left to right: a
        column from 0, a row from <code>md</code>. <code>lg</code> and <code>xl</code> say nothing, so they keep <code>md</code>’s
        row: a value stays until a later breakpoint replaces it. It steps at the threshold; it does not grow between two of them.
      </p>
      <p>
        The table resolves three declarations with this page’s breakpoints. A dimmed cell keeps the value of an earlier breakpoint.
        Try one pixel below <code>md</code>, then the exact threshold. Next, enter the width of <code>lg</code>. The display value changes to <code>block</code> while the layout keeps the row direction from <code>md</code>. The inspector changes only the table.
      </p>
      <BreakpointInspector />
      <p>
        This example compiles the first declaration with <code>md</code> set to 800px. The layout stays in a column at 799px and switches to a row at 800px.
      </p>
      <WriteGet id="breakpoints" />
      <ul>
        <li>
          <strong>Start with <code>xs</code> when small windows need a value.</strong> <code>md(row)</code> alone sets nothing below{' '}
          <code>md</code>.
        </li>
        <li>
          <strong>Prefer <Link href="/docs/densities">Density</Link> for shared spacing.</strong> The layout uses <code>density(3)</code> for its gap. Use breakpoint values for local decisions such as when to switch to a row.
        </li>
      </ul>
    </section>
  )
}

/** The block form. The chips are styled by breakpoints.uxdsl, one @media (--name) block each. */
export function BreakpointBlocks() {
  return (
    <section className="doc-section" aria-labelledby="breakpoint-blocks">
      <h2 id="breakpoint-blocks">A whole block from a breakpoint up</h2>
      <p>
        When several declarations, nested rules or a directive apply from a breakpoint up, write{' '}
        <code>@media (--md) {'{'} … {'}'}</code>. <code>(--md)</code> is CSS custom-media syntax; UXDSL replaces it with the theme’s
        query for <code>md</code>, the one <code>md()</code> produces, so the block moves when the theme’s <code>md</code> moves. The
        rest of the query stays as written and combines with it: <code>@media print and (--md)</code>.
      </p>
      <p>
        Each chip below is one such block: outlined below its breakpoint, filled from it up. Resize the window, or move a breakpoint
        in the handler above, and a chip changes at the new width:
      </p>
      <BreakpointChips />
      <WriteGet id="breakpoint-blocks" />
      <ul>
        <li>
          <strong>Where the block goes.</strong> In a <code>.uxdsl</code> file the block may sit inside the rule, as above: Dart Sass
          moves it out around the rule. With <code>uxdsl/postcss</code> alone, put the rule inside the block; that form works on both
          paths.
        </li>
        <li>
          <strong>The base has no block.</strong> <code>xs</code> has no query, so <code>(--xs)</code> is{' '}
          <Code code="UXD_BREAKPOINT_CONTEXT" />: write those rules outside <code>@media</code>.
        </li>
        <li>
          <strong>Check the name.</strong> The compiler reports <Code code="UXD_BREAKPOINT_UNKNOWN" /> for <code>(--lgg)</code> unless the theme or a top-level <code>@custom-media</code> defines it.
          For the base theme’s large breakpoint, write <code>(--lg)</code>.
        </li>
        <li>
          <strong>A literal query is left alone.</strong> <code>@media (min-width: 600px)</code> compiles as written. Keep one for a
          threshold that belongs to a single component; for a width that is a breakpoint, name the breakpoint.
        </li>
      </ul>
      <p>This form works with both compilation paths. The sidebar appears from <code>lg</code> up and stays hidden in print.</p>
      <pre><code className="language-css">{`.sidebar { display: none; }

@media (--lg) {
  .sidebar {
    display: block;
    @ds-surface(flat);
  }
}

@media print and (--lg) {
  .sidebar { display: none; }
}`}</code></pre>
    </section>
  )
}

/** Where a width is written, and why a running page cannot move it. */
export function BreakpointThresholds() {
  return (
    <section className="doc-section" aria-labelledby="breakpoint-thresholds">
      <h2 id="breakpoint-thresholds">Where a width is written</h2>
      <p>
        In one place: <code>breakpoints</code> in the theme file. Write only what changes; a name you leave out keeps the base
        theme’s width. A new name is a new breakpoint, with its function and its <code>(--name)</code>:
      </p>
      <pre><code className="language-json">{`{
  "breakpoints": { "md": 800, "xxl": 1600 }
}`}</code></pre>
      <pre><code className="language-css">{`.grid {
  display: grid;
  grid-template-columns: xs(1fr) md(1fr 1fr) xxl(repeat(4, 1fr));
}
@media (--xxl) { .grid { gap: density(5); } }`}</code></pre>
      <p>At 799px the grid has one column. At 800px it has two, including at <code>lg</code> and <code>xl</code>. At 1600px it switches to four columns and adds a gap.</p>
      <p>
        A width is a number of pixels: a string such as <code>&quot;768&quot;</code> is <Code code="UXD_THEME_INVALID" />. The base
        stays at 0 and the widths are distinct and non-negative; anything else is <Code code="UXD_BP_INVALID" />.
      </p>

      <h3 id="breakpoint-runtime">Why a running page cannot move one</h3>
      <p>
        A color or a size is a custom property, so <code>applyTheme</code> can change it on a page that is already open. A
        breakpoint is different: every <code>md()</code> and <code>@media (--md)</code> is already compiled to{' '}
        <code>@media (min-width: …)</code>, and a media query cannot read a custom property. So{' '}
        <code>applyTheme({'{'} breakpoints: {'{'} md: 900 {'}'} {'}'})</code> is refused with <Code code="UXD_THEME_STRUCTURE" /> and
        nothing changes. Moving a breakpoint is an edit to the theme file and a rebuild.
      </p>
      <p>
        The handler at the top of this page is a preview, for this site only: it rewrites the media rules the browser already
        loaded, so a width can be seen before it is written. It gives the JSON to paste into <code>uxdsl.theme.json</code>, and a
        reload brings back the compiled widths.
      </p>
      <ul>
        <li>
          <strong>To ask instead of move:</strong> <code>inspectResponsiveValue</code> (<code>uxdsl/language</code>) says what a value
          is at a width, without a document. The table of values above is that function.
        </li>
        <li>
          <strong>One stylesheet with its own query:</strong> a top-level <code>@custom-media --md …;</code> replaces the theme’s{' '}
          <code>md</code> for <code>(--md)</code> in that stylesheet only, with the warning <Code code="UXD_BREAKPOINT_SHADOWED" />;{' '}
          <code>md()</code> keeps the theme’s. To move a breakpoint everywhere, change the theme.
        </li>
      </ul>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['The theme owns the widths.', <>Set shared thresholds in <code>breakpoints</code> and use their names in components.</>],
  ['A value applies from its breakpoint up.', <>It stays until a later breakpoint replaces it, and it steps: no interpolation.</>],
  ['One property: a responsive value.', <><code>xs(column) md(row)</code>, starting at <code>xs</code>.</>],
  ['Several declarations or a directive: a block.', <><code>@media (--md) {'{'} … {'}'}</code>, never <code>(--xs)</code>.</>],
  ['Spacing: a density.', <>Keep breakpoints for layout changes that belong to the component.</>],
  ['Moving a width is a rebuild.', <>Edit the theme file; <code>applyTheme</code> refuses it.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function BreakpointRules() {
  return (
    <section className="doc-section" aria-labelledby="breakpoint-rules">
      <h2 id="breakpoint-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-breakpoints-guide">For AI agents</Link>.</p>
    </section>
  )
}
