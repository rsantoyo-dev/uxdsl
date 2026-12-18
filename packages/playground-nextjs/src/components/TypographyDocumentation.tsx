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
        Typography gives text its roles. <code>h1</code> is the look of a page’s title, <code>p</code> of its running text,{' '}
        <code>caption</code> of the small print under a figure. A component names the role, <code>@ds-typo(h1)</code>, and the theme
        says what it looks like: its font, its weight, its line height and its size at each width. In your window the size of{' '}
        <code>h1</code> is <TypeNow role="h1" />.
      </p>
      <p>
        It is the text token to reach for first. A component that names a role carries no font size of its own, so the whole type
        scale can be retuned from the theme, and text grows with the window without a media query in any component.
      </p>
      <p>
        The box below is the Typography part of the <Link href={themePartHref('typography')}>Live theme handler</Link>, the same
        component as on its own page. Change a role or a font in it and this page follows: its own text, the tables and the samples
        under it.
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
          <strong>A role is a look, not an element.</strong> <code>@ds-typo(h1)</code> styles whatever rule it is written in: an{' '}
          <code>&lt;h2&gt;</code> can wear it. Choose the element for the document’s outline and the role for how the text should
          look.
        </li>
        <li>
          <strong>A size steps at breakpoints.</strong> <code>xs(space(7)) md(space(8))</code> is one size below <code>md</code> and
          another from it up; it does not grow in between. A field written with breakpoints needs its base, <code>xs</code>, or it
          is <Code code="UXD_TYPO_BASE" />.
        </li>
        <li>
          <strong>Sizes come from the Spacing scale.</strong> <code>space(9)</code> is a size of{' '}
          <Link href="/docs/spacing">Spacing</Link>, so retuning the scale retunes the type with it. Any CSS length works too:{' '}
          <code>1.125rem</code>, <code>clamp(2rem, 5vw, 4rem)</code>.
        </li>
        <li>
          <strong>Line height has no unit.</strong> <code>1.3</code> is 1.3 times the font size, whatever the size is at that width.
          Keep it a plain number.
        </li>
      </ul>
    </section>
  )
}

/** In a component: the directive, what it writes, and where each field comes from. */
export function TypographyUse() {
  return (
    <section className="doc-section" aria-labelledby="typography-use">
      <h2 id="typography-use">Name the role, not the size</h2>
      <p>
        Write <code>@ds-typo(role)</code> in the rule of the text it styles. It writes one declaration per field the role has, each
        pointing at a custom property the theme’s stylesheet sets, and sets again at each breakpoint where the field changes:
      </p>
      <WriteGet id="typography" />
      <p>
        A role’s fields are its own over those of <code>default</code>, the role under every role. Pick one to see where each of
        its fields comes from, and what it is in your window:
      </p>
      <TypeFields />
      <ul>
        <li>
          <strong><code>default</code> fills what a role leaves out.</strong> A role’s own field replaces the whole value, breakpoints
          included: a role that writes <code>lineHeight: xs(1.2)</code> no longer has the <code>md</code> step of{' '}
          <code>default</code>.
        </li>
        <li>
          <strong>Nothing is reset.</strong> A field neither of them writes is not in the CSS, so the element keeps what it inherits.
          The directive does not undo a <code>text-transform</code> or a <code>font-style</code> set elsewhere.
        </li>
        <li>
          <strong>What comes after the directive wins.</strong> <code>{'.eyebrow { @ds-typo(caption); margin: 0; }'}</code> keeps{' '}
          <code>margin: 0</code>. That is the place for the one exception a component needs.
        </li>
        <li>
          <strong>Muted text is a color.</strong> There is no <code>opacity</code> field (<Code code="UXD_TYPO_FIELD" />): write{' '}
          <code>color: palette(text.secondary)</code> on the component (<Link href="/docs/palette">Palette</Link>).
        </li>
        <li>
          <strong>One role, one word.</strong> A role the theme does not have is <Code code="UXD_TYPO_REFERENCE" />, with the ones
          that exist; it never falls back to <code>default</code>. A second word is <Code code="UXD_TYPO_ARGUMENT" />.
        </li>
      </ul>
      <pre><code className="language-css">{`.page-title { @ds-typo(h1); }
.eyebrow { @ds-typo(caption); margin: 0; text-transform: uppercase; }
.muted { @ds-typo(body-sm); color: palette(text.secondary); }
.title { @ds-typo(hero); }  /* UXD_TYPO_REFERENCE: the theme has no hero role */`}</code></pre>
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
          <strong><code>fonts.google</code> loads them.</strong> Each entry is a Google Fonts family with the weights to fetch (
          <code>Inter:wght@400;500;600;700</code>); the theme’s stylesheet starts with its <code>@import</code>. An empty list
          loads nothing, for fonts the project hosts itself.
        </li>
        <li>
          <strong>It is a list, and a list is replaced whole.</strong> A theme that adds a font repeats the entries it keeps.
        </li>
        <li>
          <strong>Fetch the weights the roles use.</strong> A role’s <code>fontWeight</code> that was not fetched is drawn by the
          browser from the nearest one it has.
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
.pull-quote { font-family: var(--uxdsl__font__display); }`}</code></pre>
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
        In one place: <code>typography_details</code> in the theme file, a role and its fields. Write only what changes; a field you
        leave out keeps the base theme’s value. A new key is a new role:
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
          is a text: a CSS value, a token or a responsive expression. Any other field is <Code code="UXD_TYPO_FIELD" />, and a
          number where a text belongs (<code>700</code> for <code>&quot;700&quot;</code>) is <Code code="UXD_THEME_INVALID" />.
        </li>
        <li>
          <strong>A new role starts from <code>default</code>.</strong> <code>eyebrow</code> above writes four fields and takes the
          rest, its font and its line height among them, from <code>default</code>.
        </li>
        <li>
          <strong>To retune, edit the role.</strong> “Titles should be larger on desktop” is one edit to{' '}
          <code>typography_details.h1</code>; the components keep saying <code>@ds-typo(h1)</code>. For one exceptional title,
          choose another role or write the CSS after the directive.
        </li>
        <li>
          <strong>A size points at the scale.</strong> A <code>space(k)</code> the theme does not have is{' '}
          <Code code="UXD_REFERENCE_MISSING" />, with the sizes that exist.
        </li>
      </ul>

      <h3 id="typography-runtime">Changing one on a running page</h3>
      <p>
        Each field of each role is a custom property (<code>--uxdsl__typography__h1-font-size</code>), so it can change on a page
        that is already open: <code>applyTheme({'{'} typography_details: {'{'} h1: {'{'} fontWeight: &apos;500&apos; {'}'} {'}'}{' '}
        {'}'})</code> makes every title lighter, and a font chosen in <code>fonts</code> is fetched and applied the same way. The
        handler at the top of this page calls the same function. A new role applies too. One change it refuses: a field a role did
        not have, or one taken away, changes what <code>@ds-typo</code> was compiled to, so it is{' '}
        <Code code="UXD_THEME_STRUCTURE" /> and needs a rebuild.
      </p>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['Text: a role.', <><code>@ds-typo(h1)</code>, chosen by how the text should look.</>],
  ['The element is the document’s.', <>An <code>&lt;h2&gt;</code> can wear the <code>h1</code> role.</>],
  ['The theme writes the look.', <>Font, weight, line height, and a size per breakpoint.</>],
  ['default is under every role.', <>A role’s own field replaces it, whole.</>],
  ['A font is named once.', <><code>fonts.families</code>, loaded by <code>fonts.google</code>.</>],
  ['To retune, edit the role.', <>Not the component.</>],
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
