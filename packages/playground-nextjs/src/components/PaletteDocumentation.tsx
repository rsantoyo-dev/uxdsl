import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { PaletteMode, PaletteModeButton, PaletteNow, PalettePairs, PaletteRoles } from './PaletteLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/palette, in reading order. The page holds the Palette part of the
// Live theme handler (ThemePartHere) right after the introduction, and every value, table and
// example in these sections that can follow it does (PaletteLive.tsx reads the same theme and
// the page's mode). The compiled example (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what a role is, why a component names it, and what the box under it does. */
export function PaletteIntro() {
  return (
    <div className="doc-section">
      <p>
        The Palette gives colors their jobs. <code>primary</code> is the color of the main action, <code>surface</code> the page
        behind it, <code>error</code> what went wrong. A component names the job, <code>palette(primary.main)</code>, and the theme
        says which color does it: on this page, in <PaletteMode /> mode, that is <PaletteNow role="primary.main" />.
      </p>
      <p>
        It is the color token to reach for first. A component that names roles can be recolored from the theme, follows dark mode
        without knowing about it, and never has to be found and edited when the brand changes.
      </p>
      <p>
        The box below is the Palette part of the <Link href={themePartHref('palette')}>Live theme handler</Link>, the same component
        as on its own page. Recolor a role in it and this page follows: its own colors, the table and the examples under it.
      </p>
    </div>
  )
}

/** The roles: every family, its variants, and what each is written as in the two modes. */
export function PaletteRolesSection() {
  return (
    <section className="doc-section" aria-labelledby="palette-roles">
      <h2 id="palette-roles">The roles</h2>
      <p>
        Each row is a role of this page, read from the theme the page is running. A role is a family of variants; each variant is
        written once for light mode and, where it differs, once for dark. A dimmed dark value keeps the light one.
      </p>
      <PaletteRoles />
      <ul>
        <li>
          <strong>A role is a job, not a color.</strong> <code>primary</code> does not mean purple: it is purple in this theme and
          something else in the next. Choose a role by what the element is for.
        </li>
        <li>
          <strong>A variant is a member of the family.</strong> Most roles have <code>main</code>, <code>light</code>,{' '}
          <code>dark</code> and <code>contrast</code>; <code>text</code> has <code>primary</code>, <code>secondary</code> and{' '}
          <code>disabled</code>. Here <code>dark</code> is a deeper shade of the role, for a hover or a border; it is not dark mode.
        </li>
        <li>
          <strong>A value can follow another role.</strong> <code>text.primary</code> is written{' '}
          <code>palette(surface.contrast)</code>: recolor the surface’s text and it follows, in each mode.
        </li>
        <li>
          <strong>A tone is a role with <code>main</code>, <code>dark</code> and <code>contrast</code>.</strong> Those are the roles a
          directive takes as its color: <code>@ds-button(contained success)</code>. A family without them, such as{' '}
          <code>divider</code>, is not one: <Code code="UXD_SURFACE_TONE" />, <Code code="UXD_BUTTON_TONE" /> or{' '}
          <Code code="UXD_INPUT_TONE" />, by the directive that names it.
        </li>
        <li>
          <strong><code>surface</code>, <code>light</code> and <code>dark</code> are the page itself.</strong> As a tone, use them
          only on a filled role (<code>contained</code>): outlined or flat, their <code>main</code> would be drawn on the page it is
          the color of.
        </li>
      </ul>
    </section>
  )
}

/** In a component: the role, the pair, the alpha, and what it compiles to. */
export function PaletteUse() {
  return (
    <section className="doc-section" aria-labelledby="palette-use">
      <h2 id="palette-use">Name the role, not the color</h2>
      <p>
        Write <code>palette(family.variant)</code> wherever an interface needs a color: <code>background: palette(primary.main)</code>.
        A role’s <code>contrast</code> is the color to put in front of its <code>main</code>, so the two are written together. Each
        sample below is that pair for one tone of this page, with the contrast ratio the theme gives it in the mode the page is in:
      </p>
      <PalettePairs />
      <p>
        This is what the compiler writes. The component gets one custom property per variant it names; the theme’s stylesheet sets it, and sets
        it again for dark mode:
      </p>
      <WriteGet id="palette" />
      <ul>
        <li>
          <strong><code>palette(primary)</code> is <code>palette(primary.main)</code>.</strong> The family alone means its{' '}
          <code>main</code>.
        </li>
        <li>
          <strong>A translucent role is the role with an alpha.</strong> <code>palette(primary.main, 0.15)</code>, from 0 to 1,
          compiles to <code>color-mix()</code> with transparent. Anything else there (<code>1.5</code>, <code>50%</code>) is{' '}
          <Code code="UXD_TOKEN_ALPHA" />.
        </li>
        <li>
          <strong><code>contrast</code> is an assignment, not a guarantee.</strong> It is the foreground the theme chose; whether it
          is readable is measured, as above and for every pair by the <Link href="/docs/accessibility">contrast gate</Link>.
        </li>
        <li>
          <strong>The path is dotted.</strong> <code>palette(primary-main)</code> is <Code code="UXD_PALETTE_SYNTAX" />; a variant or
          a family the theme does not have is <Code code="UXD_PALETTE_REFERENCE" />, with the ones that exist.
        </li>
        <li>
          <strong>When not to use one.</strong> When the color itself is the point (a swatch, a scrim, a chart series) name the
          color, <code>color(sky.700)</code> (<Link href="/docs/colors">Colors</Link>).
        </li>
      </ul>
      <pre><code className="language-css">{`.cta { background: palette(primary.main); color: palette(primary.contrast); }
.cta:hover { background: palette(primary.dark); }
.badge { background: palette(success.main, 0.15); color: palette(success.main); }
.muted { color: palette(text.secondary); }
.save { @ds-button(contained success); }
.badge { color: palette(primary.mian); }  /* UXD_PALETTE_REFERENCE: primary has main, light, dark, contrast */`}</code></pre>
    </section>
  )
}

/** Dark mode: where it is written, how a page switches, and what a component has to do (nothing). */
export function PaletteDarkMode() {
  return (
    <section className="doc-section" aria-labelledby="palette-dark">
      <h2 id="palette-dark">Dark mode</h2>
      <p>
        Dark mode is a second set of values for the same roles, under <code>modes.dark.palette</code>. Write only the variants that
        change; one you leave out keeps its light value. Nothing else has a dark variant: spacing, radii, shadows and type are the
        same in both modes.
      </p>
      <pre><code className="language-json">{`{
  "palette": { "primary": { "main": "color(purple.700)", "contrast": "color(white)" } },
  "modes": { "dark": { "palette": { "primary": { "main": "color(purple.200)", "contrast": "color(black)" } } } }
}`}</code></pre>
      <pre><code className="language-css">{`.cta { background: palette(primary.main); color: palette(primary.contrast); }`}</code></pre>
      <PaletteModeButton />
      <ul>
        <li>
          <strong>The component does not know the mode.</strong> It names the role and gets the right value in each. Do not write a
          second theme, a <code>.dark</code> class or a media query in a component.
        </li>
        <li>
          <strong>The switch is <code>data-theme</code> on <code>&lt;html&gt;</code>.</strong> With no attribute the reader’s system
          setting decides (<code>prefers-color-scheme</code>); <code>data-theme=&quot;light&quot;</code> or{' '}
          <code>&quot;dark&quot;</code> pins one. UXDSL never sets it: a switcher writes it, and remembers it.
        </li>
        <li>
          <strong><code>dark</code> is the only mode and <code>palette</code> the only thing in it.</strong> Any other key under{' '}
          <code>modes</code> is <Code code="UXD_THEME_INVALID" />.
        </li>
      </ul>
    </section>
  )
}

/** Where a role is defined, what a value may be, and changing one on a running page. */
export function PaletteDefinition() {
  return (
    <section className="doc-section" aria-labelledby="palette-definition">
      <h2 id="palette-definition">Where a role is written</h2>
      <p>
        In one place: <code>palette</code> in the theme file, a family and its variants. Write only what changes; a variant you leave
        out keeps the base theme’s value. A new family is a new role:
      </p>
      <pre><code className="language-json">{`{
  "palette": {
    "primary": { "main": "color(sky.700)", "dark": "color(sky.800)" },
    "brand": { "main": "color(pink.600)", "dark": "color(pink.700)", "contrast": "color(white)" }
  }
}`}</code></pre>
      <pre><code className="language-css">{`.cta { background: palette(primary.main); }
.logo { color: palette(brand.main); }
.promo { @ds-surface(contained brand); }`}</code></pre>
      <ul>
        <li>
          <strong>Point at the collection.</strong> A value is usually <code>color(family.shade)</code>, so it follows that shade
          when it is edited. A copied hex looks the same today and follows nothing. A shade the theme does not have is{' '}
          <Code code="UXD_REFERENCE_MISSING" />.
        </li>
        <li>
          <strong>Or at another role.</strong> <code>palette(surface.contrast)</code> links two roles. A link that comes back to
          itself is <Code code="UXD_REFERENCE_CYCLE" />.
        </li>
        <li>
          <strong>To recolor, reassign the role.</strong> “Primary actions should be sky” is one edit to <code>palette.primary</code>, and one to{' '}
          <code>modes.dark.palette.primary</code> where dark mode names its own color
          ; the components keep saying <code>palette(primary.main)</code>. Editing the shade instead would also move everything
          else that names it.
        </li>
      </ul>

      <h3 id="palette-runtime">Changing one on a running page</h3>
      <p>
        A role is a custom property, so it can change on a page that is already open:{' '}
        <code>applyTheme({'{'} palette: {'{'} primary: {'{'} main: &apos;color(sky.700)&apos; {'}'} {'}'} {'}'})</code> recolors
        every primary element, and a value under <code>modes.dark.palette</code> does the same for dark mode. The handler at the top of this page calls the
        same function. One change it refuses: a tone that loses its <code>main</code>, <code>dark</code> or{' '}
        <code>contrast</code> changes what the directives were compiled to, so it is <Code code="UXD_THEME_STRUCTURE" /> and needs a
        rebuild.
      </p>
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['An interface color: a role.', <><code>palette(primary.main)</code>, chosen by what the element is for.</>],
  ['main behind, contrast in front.', <>Written together, and measured: <code>contrast</code> is not a guarantee.</>],
  ['The theme assigns the color.', <>A role points at a shade of the collection, or at another role.</>],
  ['Dark mode is modes.dark.palette.', <>Only the variants that change; the component never knows the mode.</>],
  ['To recolor, reassign the role.', <>Not the shade, and not the component.</>],
  ['The color itself is the point: Colors.', <><code>color(sky.700)</code>, on purpose.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function PaletteRules() {
  return (
    <section className="doc-section" aria-labelledby="palette-rules">
      <h2 id="palette-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-palette-guide">For AI agents</Link>.</p>
    </section>
  )
}
