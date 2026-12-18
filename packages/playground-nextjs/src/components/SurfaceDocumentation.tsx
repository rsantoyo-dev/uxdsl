import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { SurfaceAnatomy, SurfaceBuiltOn, SurfaceNow, SurfaceRoles, SurfaceSheet } from './SurfaceLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/surfaces, in reading order. The page holds the Surfaces part of
// the Live theme handler (ThemePartHere) right after the introduction, and every value, table
// and box in these sections that can follow it does (SurfaceLive.tsx reads the same theme and
// asks the Surface engine). The compiled example (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** Before the handler: what a Surface role is, why a component names it, and what the box under it does. */
export function SurfacesIntro() {
  return (
    <div className="doc-section">
      <p>
        A Surface is the whole look of a container under one name. <code>@ds-surface(contained)</code> gives a card its
        padding, corners, background, text color, border and shadow, and each of them is a token of another part of the theme.
        On this page the <code>contained</code> role pads with <SurfaceNow role="contained" field="padding" />, rounds its
        corners with <SurfaceNow role="contained" field="radius" /> and rests on <SurfaceNow role="contained" field="shadow" />.
      </p>
      <p>
        It is a role so that “a card” is decided once. Every card, panel and menu that names the role looks the same, and a
        change to the role reaches them all, the buttons and fields built on it included.
      </p>
      <p>
        The box below is the Surfaces part of the <Link href={themePartHref('surfaces')}>Live theme handler</Link>, the same
        component as on its own page. Change a role in it and this page follows: its own cards, the tables and the boxes under
        it.
      </p>
    </div>
  )
}

/** The roles: every Surface role, field by field, as the page has it. */
export function SurfaceRolesSection() {
  return (
    <section className="doc-section" aria-labelledby="surface-roles">
      <h2 id="surface-roles">The roles</h2>
      <p>
        Each column is a Surface role of this page, read from the theme the page is running: what it looks like, the value of
        each of its fields in your window, and the Button and Input roles built on it.
      </p>
      <SurfaceRoles />
      <ul>
        <li>
          <strong>A role is seven fields.</strong> Each one is a property of the container, and its value names a token:{' '}
          <code>padding</code> a <Link href="/docs/densities">Density</Link>, <code>radius</code> a{' '}
          <Link href="/docs/borders#edge-corners">Radius</Link>, <code>bg</code> and <code>color</code> roles of the{' '}
          <Link href="/docs/palette">Palette</Link>, <code>border</code> a <Link href="/docs/borders#edge-borders">Border</Link>,{' '}
          <code>shadow</code> a <Link href="/docs/shadows">Shadow</Link>. A plain CSS value is accepted too.
        </li>
        <li>
          <strong>Three roles come with the base theme.</strong> <code>contained</code> is the filled card.{' '}
          <code>outlined</code> is the same box with no fill, no shadow and a stronger edge. <code>flat</code> keeps only the padding and
          the corners.
        </li>
        <li>
          <strong>The edge is two fields.</strong> <code>border</code> names a Border token, which is its width and its style;{' '}
          <code>border-color</code> paints it. <code>flat</code> has no <code>border-color</code>: its edge is{' '}
          <code>border(0)</code>, so there is nothing to paint.
        </li>
        <li>
          <strong>A field can step at breakpoints.</strong> <code>shadow: xs(shadow(1)) md(shadow(3))</code> is one depth
          below <code>md</code> and another from it up, for every component that names the role.
        </li>
        <li>
          <strong>Controls are built on them.</strong> On this page <code>contained</code> is under{' '}
          <SurfaceBuiltOn role="contained" />. Change one of its fields and they follow (
          <Link href="/docs/buttons">Buttons</Link>, <Link href="/docs/inputs">Inputs</Link>).
        </li>
      </ul>
    </section>
  )
}

/** The directive: what it compiles to, and what each of its arguments decides. */
export function SurfaceDirective() {
  return (
    <section className="doc-section" aria-labelledby="surface-directive">
      <h2 id="surface-directive">One line, and what it writes</h2>
      <p>
        Write <code>@ds-surface(role)</code> inside the rule it styles. It compiles to one declaration per field of the role,
        each a custom property the theme’s stylesheet sets, and sets again at each breakpoint where the field changes:
      </p>
      <WriteGet id="surfaces" />
      <p>
        After the role come its arguments: a tone, a size, <code>radius(k)</code> and <code>shadow(k)</code>. Pick a role, a
        tone and a size, and read which of them decides each declaration:
      </p>
      <SurfaceAnatomy />
      <ul>
        <li>
          <strong>The role comes first.</strong> The arguments follow it in any order, separated by spaces. A tone written
          first is <Code code="UXD_SURFACE_REFERENCE" />, and the message says what to write.
        </li>
        <li>
          <strong>A tone swaps the colors for a Palette family.</strong> On <code>contained</code>, and on a role of your own,
          its <code>main</code> is the background and its <code>contrast</code> the text. On <code>outlined</code> its{' '}
          <code>main</code> is the text and the edge, and the background is transparent. On <code>flat</code> its{' '}
          <code>main</code> is the text and the background is transparent too, whatever the role’s <code>bg</code> is. Every other
          field stays the role’s.
        </li>
        <li>
          <strong>A tone is a family with main, dark and contrast.</strong> <code>text</code> or <code>divider</code> is not
          one: <Code code="UXD_SURFACE_TONE" />, with the families that are.
        </li>
        <li>
          <strong>A size picks the padding and the corners together.</strong> <code>2</code> is <code>density(2)</code> and{' '}
          <code>radius(2)</code>, so the key must exist in both scales even if you override the corners.
          An invalid size triggers <Code code="UXD_SURFACE_SIZE" />. See how to
          {' '}<Link href="/docs/borders#edges-surface-size">use a larger density independently</Link>.
        </li>
        <li>
          <strong><code>radius(k)</code> and <code>shadow(k)</code> change one field.</strong> They win over the size:{' '}
          <code>@ds-surface(contained 4 radius(2))</code> pads with <code>density(4)</code> and keeps the corners of{' '}
          <code>radius(2)</code>.
        </li>
        <li>
          <strong>The canvas colors are tones for contained only.</strong> <code>surface</code>, <code>light</code> and{' '}
          <code>dark</code> are the colors of the page itself. As the text of an <code>outlined</code> or <code>flat</code>{' '}
          box they are drawn on what they are the color of (<Link href="/docs/accessibility">Accessibility</Link>).
        </li>
      </ul>
      <pre><code className="language-css">{`.card { @ds-surface(contained); }
.notice { @ds-surface(outlined info 2); }
.hero { @ds-surface(contained primary shadow(3)); }
.chip { @ds-surface(outlined radius(pill)); }
.panel { @ds-surface(contained text); }  /* UXD_SURFACE_TONE: text is not a tone */
.badge { @ds-surface(info outlined); }  /* UXD_SURFACE_REFERENCE: the role comes first */`}</code></pre>
    </section>
  )
}

/** In a component: where the directive goes, what it leaves to the component, one exception. */
export function SurfacesUse() {
  return (
    <section className="doc-section" aria-labelledby="surfaces-use">
      <h2 id="surfaces-use">In a component</h2>
      <ul>
        <li>
          <strong>Inside the rule it styles.</strong> The directive is a direct child of that rule. On its own at the top of a
          stylesheet it is <Code code="UXD_DIRECTIVE_CONTEXT" />.
        </li>
        <li>
          <strong>It styles the whole rule.</strong> To take a role from a breakpoint up, put the rule inside{' '}
          <code>@media (--md)</code> (<Link href="/docs/breakpoints">Breakpoints</Link>). To change one property at a
          breakpoint, write a responsive value on that property, or in the role’s field in the theme.
        </li>
        <li>
          <strong>A declaration after it wins.</strong> That is how one component is an exception:{' '}
          <code>box-shadow: shadow(0)</code> after the directive takes the shadow off that card and leaves the role alone.
        </li>
        <li>
          <strong>A role the theme does not have is an error.</strong> <Code code="UXD_SURFACE_REFERENCE" /> lists the roles
          that exist.
        </li>
        <li>
          <strong>It is a look, not a layout.</strong> A role sets no <code>display</code>, width, margin or gap: those stay
          the component’s. It does not choose the element either, and rounded corners alone do not clip what is inside.
        </li>
      </ul>
      <pre><code className="language-css">{`.card--flat {
  @ds-surface(contained);
  box-shadow: shadow(0);
}
@media (--md) {
  .sidebar { @ds-surface(outlined); }
}
.drawer { @ds-surface(glass); }  /* UXD_SURFACE_REFERENCE: no glass role in the theme */`}</code></pre>
    </section>
  )
}

/** Where a role is defined, what its fields may be, and changing one on a running page. */
export function SurfacesDefinition() {
  return (
    <section className="doc-section" aria-labelledby="surfaces-definition">
      <h2 id="surfaces-definition">Where a role is written</h2>
      <p>
        In one family of the theme file: <code>surfaces</code>, a role and its fields. Write only what changes. A new name is a
        new role:
      </p>
      <pre><code className="language-json">{`{
  "surfaces": {
    "contained": { "shadow": "xs(shadow(1)) md(shadow(3))" },
    "outlined": { "border-color": "palette(primary.main)" },
    "panel": { "bg": "palette(surface.light)", "radius": "radius(3)", "shadow": "shadow(0)" }
  }
}`}</code></pre>
      <pre><code className="language-css">{`.card { @ds-surface(contained); }
.aside { @ds-surface(panel); }
.aside--info { @ds-surface(panel info); }`}</code></pre>
      <ul>
        <li>
          <strong>A field you leave out keeps its value.</strong> A role of the base theme keeps its own. A new role takes{' '}
          <code>contained</code>’s: <code>panel</code> above pads and draws its edge like a contained card.
        </li>
        <li>
          <strong>A field you write replaces the whole of it.</strong> A value that steps at breakpoints is not merged
          breakpoint by breakpoint with the one it replaces.
        </li>
        <li>
          <strong>To recolor an edge, write <code>border-color</code>.</strong> The directive writes <code>border</code> and
          then <code>border-color</code>, so a color put in a <code>border</code> literal is painted over by the color the
          role already has.
        </li>
        <li>
          <strong>What a field names must exist.</strong> A radius, border or shadow the theme does not have is{' '}
          <Code code="UXD_SURFACE_REFERENCE" />, a density <Code code="UXD_DENSITY_REFERENCE" />. A field that is not one of
          the seven is <Code code="UXD_SURFACE_FIELD" />, and a number where a text belongs <Code code="UXD_THEME_INVALID" />.
        </li>
        <li>
          <strong>Two names can collide.</strong> Roles called <code>card</code> and <code>card-border</code> both need the
          variable <code>card-border-color</code>: <Code code="UXD_SURFACE_NAME_COLLISION" />. Rename one.
        </li>
        <li>
          <strong>To restyle every card, edit the role.</strong> “Less depth under every contained card on desktop” is one
          edit to <code>surfaces.contained.shadow</code>; the components keep saying <code>@ds-surface(contained)</code>. For
          one card, write a declaration after the directive, or name another role.
        </li>
      </ul>

      <h3 id="surfaces-runtime">Changing one on a running page</h3>
      <p>
        Each field of a role is a custom property (<code>--uxdsl__surface__contained-bg</code>), so it can change on a page
        that is already open: <code>applyTheme({'{'} surfaces: {'{'} contained: {'{'} bg: &apos;palette(surface.light)&apos; {'}'} {'}'} {'}'})</code>{' '}
        recolors every component that names the role. The handler at the top of this page calls the same function. A new
        value, a value that steps at breakpoints and a whole new role are changes of values.
      </p>
      <p>
        A field the role did not have is not. <code>border-color</code> on <code>flat</code> adds a declaration to every rule
        already compiled with that role, and a custom property cannot add one: <code>applyTheme</code> refuses it with{' '}
        <Code code="UXD_THEME_STRUCTURE" />. Write it in the theme file and rebuild (<Link href="/docs/runtime">Runtime</Link>).
      </p>
      <SurfaceSheet />
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['A container: a role.', <><code>@ds-surface(contained)</code>, inside the rule it styles.</>],
  ['A role is seven fields.', <>Each names a token of another part of the theme.</>],
  ['The role first, then its arguments.', <>A tone, a size, <code>radius(k)</code>, <code>shadow(k)</code>.</>],
  ['A tone swaps the colors.', <>A Palette family with main, dark and contrast.</>],
  ['One exception: a declaration after it.', <>The role stays as it is.</>],
  ['To restyle every card, edit the role.', <>Not the components.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function SurfacesRules() {
  return (
    <section className="doc-section" aria-labelledby="surfaces-rules">
      <h2 id="surfaces-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-surfaces-guide">For AI agents</Link>.</p>
    </section>
  )
}
