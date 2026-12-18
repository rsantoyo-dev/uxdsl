import type { ReactNode } from 'react'
import Link from 'next/link'
import { TYPOGRAPHY_PROPERTIES } from 'uxdsl/engine'
import WriteGet from './WriteGet'
import { TypeFields, TypeFonts, TypeNow, TypeScale } from './TypographyLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/typography, in reading order. The page holds the Typography part of
// the Live theme handler (ThemePartHere) right after the introduction, and every value, table
// and sample in these sections that can follow it does (TypographyLive.tsx reads the same
// theme and the reader's window). The compiled example (WriteGet) is compiled when the site is
// built. The field list is the engine's own.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what a text role is, why a component names it, and what the box under it does. */
export function TypographyIntro() {
  return (
    <div className="doc-section">
      <p>
        Use <code>@ds-typo(h1)</code> to give page titles a shared style. In your current theme and viewport,
        the <code>h1</code> role sets the font size to <TypeNow role="h1" />.
      </p>
      <p>
        Choose the HTML element for the document hierarchy. For example, this section heading keeps its <code>&lt;h2&gt;</code> semantics while using the same visual style as a page title.
      </p>
      <pre><code className="language-html">{`<h2 class="delivery-title">Delivery options</h2>`}</code></pre>
      <pre><code className="language-css">{`.delivery-title { @ds-typo(h1); }`}</code></pre>
      <p>
        Try changing the <code>h1</code> size in the <Link href={themePartHref('typography')}>Live theme handler</Link> below.
        The live tables and samples follow your edits. The compiled example uses its own theme excerpt.
      </p>
    </div>
  )
}

/** The roles: every one, what it looks like, and its size from each breakpoint up. */
export function TypographyRolesSection() {
  return (
    <section className="doc-section" aria-labelledby="typography-roles">
      <h2 id="typography-roles">The roles</h2>
      <p>
        Each row is a text role of this page, read from the theme the page is running, with its font size from each breakpoint up.
        A dimmed size is kept from the breakpoint before it.
      </p>
      <TypeScale />
      <ul>
        <li>
          <strong>Check what changes at each width.</strong> In the base theme, <code>h1</code> uses <code>space(7)</code>
          {' '}below <code>md</code> and <code>space(8)</code> from <code>md</code> until <code>lg</code>.
          The <code>body</code> size stays at <code>space(5)</code> while its line height changes at <code>md</code>.
        </li>
        <li>
          <strong>Give each responsive field a base value.</strong> Use <code>xs(space(7)) md(space(8))</code>.
          Writing only <code>md(space(8))</code> in a typography field triggers <Code code="UXD_TYPO_BASE" />.
        </li>
        <li>
          <strong>Choose the size source.</strong> Use <code>space(9)</code> to follow the shared <Link href="/docs/spacing">Spacing</Link> scale.
          A CSS value such as <code>1.125rem</code> or <code>clamp(2rem, 5vw, 4rem)</code> can give a role its own sizing rule.
        </li>
        <li>
          <strong>Keep the intended line-height units.</strong> A unitless <code>1.3</code> scales with the font size.
          At 20px it gives a 26px line height. A length such as <code>24px</code> stays at 24px as the font size changes.
        </li>
      </ul>
    </section>
  )
}

/** In a component: the directive, what it writes, and where each field comes from. */
export function TypographyUse() {
  return (
    <section className="doc-section" aria-labelledby="typography-use">
      <h2 id="typography-use">Apply a role with @ds-typo</h2>
      <p>
        Place the directive inside the rule that styles the text. UXDSL emits one declaration for each field the role uses.
        This example overrides two fields of <code>h2</code>. Its breakpoints and sizes can differ from the live table above.
      </p>
      <WriteGet id="typography" />
      <p>
        Below 768px this heading uses <code>space(6)</code> and a line height of <code>1.25</code>.
        At 768px both change to <code>space(7)</code> and <code>1.3</code>. At 1280px only the size changes,
        to <code>space(9)</code>. The line height stays at <code>1.3</code>.
      </p>
      <p>
        Why does the CSS include seven declarations? The example keeps the base <code>h2</code> weight and letter spacing.
        The <code>default</code> role supplies the font family and both block margins.
        Select a role below to trace each field in the live theme.
      </p>
      <TypeFields />
      <ul>
        <li>
          <strong>Each field has its own progression.</strong> The project theme overrides the base role field by field.
          Then <code>default</code> supplies any missing fields. A role with <code>&quot;lineHeight&quot;: &quot;xs(1.2)&quot;</code> uses
          {' '}<code>1.2</code> at every width, even if <code>default</code> defines an <code>md</code> step.
        </li>
        <li>
          <strong>Other CSS still applies.</strong> If neither the role nor <code>default</code> defines <code>fontStyle</code>,
          the directive leaves <code>font-style</code> to the CSS cascade, including inheritance and browser styles.
        </li>
        <li>
          <strong>Place local overrides after the directive.</strong> In the example below, <code>margin: 0</code> removes
          the bottom margin that the base <code>h1</code> role gives this title. Other titles keep their margins.
        </li>
        <li>
          <strong>Muted text is a color.</strong> There is no <code>opacity</code> field (<Code code="UXD_TYPO_FIELD" />): write{' '}
          <code>color: palette(text.secondary)</code> on the component (<Link href="/docs/palette">Palette</Link>).
        </li>
        <li>
          <strong>Pass one configured role.</strong> With the base theme, <code>@ds-typo(hero)</code> triggers
          {' '}<Code code="UXD_TYPO_REFERENCE" /> because <code>hero</code> is undefined.
          Passing a second argument triggers <Code code="UXD_TYPO_ARGUMENT" />.
        </li>
      </ul>
      <pre><code className="language-css">{`.page-title { @ds-typo(h1); margin: 0; }
.eyebrow { @ds-typo(caption); text-transform: uppercase; }
.muted { @ds-typo(body-sm); color: palette(text.secondary); }`}</code></pre>
    </section>
  )
}

/** The fonts: where a family is named, what loads it, and which roles it is the font of. */
export function TypographyFonts() {
  return (
    <section className="doc-section" aria-labelledby="typography-fonts">
      <h2 id="typography-fonts">Fonts</h2>
      <p>
        A font is named once, in <code>fonts.families</code>, and each family is a custom property: <code>ui</code> is{' '}
        <code>--uxdsl__font__ui</code>. A role’s <code>fontFamily</code> points at it, so changing the family changes every role
        that names it. These are the families of this page:
      </p>
      <TypeFonts />
      <ul>
        <li>
          <strong>Load the font files.</strong> For each <code>fonts.google</code> entry UXDSL generates a Google Fonts <code>@import</code> in the theme stylesheet. To host fonts yourself, set <code>&quot;google&quot;: []</code> and
          supply your own <code>@font-face</code> rules.
        </li>
        <li>
          <strong>Keep the entries you need.</strong> The project replaces the entire <code>fonts.google</code> list.
          This example keeps Inter and adds Playfair Display at weight 700 for headings and quotes.
        </li>
        <li>
          <strong>Load the weights your roles request.</strong> If a weight is missing, the browser may choose another
          available weight or synthesize bold text.
        </li>
        <li>
          <strong>A role can name a family that may not be there.</strong> The base theme writes <code>h5</code>, <code>h6</code>,{' '}
          <code>small</code> and <code>caption</code> as <code>var(--uxdsl__font__ui-2, var(--uxdsl__font__ui))</code>: a second
          family once a theme defines <code>ui-2</code>, the first one until then. Without that fallback, a family the theme does
          not have is <Code code="UXD_REFERENCE_MISSING" />.
        </li>
      </ul>
      <pre><code className="language-json">{`{
  "fonts": {
    "google": ["Inter:wght@400;500;600;700", "Playfair Display:wght@700"],
    "families": { "display": "\\"Playfair Display\\", serif" }
  },
  "typography_details": {
    "h1": { "fontFamily": "var(--uxdsl__font__display)" }
  }
}`}</code></pre>
      <pre><code className="language-css">{`.page-title { @ds-typo(h1); }
.pull-quote { font-family: var(--uxdsl__font__display); font-weight: 700; }`}</code></pre>
    </section>
  )
}

/** Where a role is defined, what a field may be, and changing one on a running page. */
export function TypographyDefinition() {
  const fields = Object.keys(TYPOGRAPHY_PROPERTIES)
  return (
    <section className="doc-section" aria-labelledby="typography-definition">
      <h2 id="typography-definition">Where a role is written</h2>
      <p>
        Define roles in <code>typography_details</code>. This example replaces the entire <code>h1</code> size progression
        with two steps and adds a new role called <code>eyebrow</code>. At <code>md</code> the title still uses
        {' '}<code>space(8)</code>. It switches to <code>space(11)</code> at <code>lg</code> and keeps it at <code>xl</code>.
      </p>
      <pre><code className="language-json">{`{
  "typography_details": {
    "h1": { "fontSize": "xs(space(8)) lg(space(11))", "letterSpacing": "-0.03em" },
    "eyebrow": {
      "fontSize": "xs(space(4))",
      "fontWeight": "600",
      "letterSpacing": "0.08em",
      "textTransform": "uppercase"
    }
  }
}`}</code></pre>
      <pre><code className="language-css">{`.page-title { @ds-typo(h1); }
.kicker { @ds-typo(eyebrow); }`}</code></pre>
      <ul>
        <li>
          <strong>The fields.</strong> {fields.map((field, i) => <span key={field}>{i ? ', ' : ''}<code>{field}</code></span>)}. Each
          must be a nonempty string containing a CSS value, a token or a responsive expression. Any other field is <Code code="UXD_TYPO_FIELD" />, and a
          number in place of a string (<code>700</code> for <code>&quot;700&quot;</code>) is <Code code="UXD_THEME_INVALID" />.
        </li>
        <li>
          <strong>A new role starts from <code>default</code>.</strong> <code>eyebrow</code> above writes four fields and takes the
          rest, its font and its line height among them, from <code>default</code>.
        </li>
        <li>
          <strong>Check the scope.</strong> Editing <code>typography_details.h1</code> changes every use of
          {' '}<code>@ds-typo(h1)</code>. For a single title, choose another role or add a local declaration after the directive.
        </li>
        <li>
          <strong>Check spacing references.</strong> An undefined <code>space(k)</code> in the theme triggers{' '}
          <Code code="UXD_REFERENCE_MISSING" />. Check the effective spacing scale before choosing a key.
        </li>
      </ul>

      <h3 id="typography-runtime">Changing one on a running page</h3>
      <p>
        Once the runtime is initialized, change an existing field with{' '}
        <code>applyTheme({'{'} typography_details: {'{'} h1: {'{'} fontWeight: &apos;600&apos; {'}'} {'}'} {'}'})</code>.
        This changes the requested weight from 700 to 600 for consumers of the base <code>h1</code> role.
        The base theme already requests both weights.
      </p>
      <p>
        Adding <code>textTransform</code> to the base <code>h1</code> would require a new CSS declaration.
        Changing the set of fields an existing role emits triggers <Code code="UXD_THEME_STRUCTURE" /> and requires a rebuild.
        The runtime can add a new role’s variables, but compiling <code>@ds-typo</code> for that role requires its definition
        in the build theme.
      </p>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Choose semantic HTML.', <>Use the heading level that fits the document.</>],
  ['Select a visual role.', <>Apply <code>@ds-typo(h1)</code> to share a title style.</>],
  ['Check each field.', <>Size and line height can change at different widths.</>],
  ['Inspect defaults.', <><code>default</code> supplies missing fields after the theme merge.</>],
  ['Check font loading.', <>Match the family and weights to the files you load.</>],
  ['Choose the scope.', <>Edit the role for all consumers or add a local declaration after the directive.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function TypographyRules() {
  return (
    <section className="doc-section" aria-labelledby="typography-rules">
      <h2 id="typography-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-typography-guide">For AI agents</Link>.</p>
    </section>
  )
}
