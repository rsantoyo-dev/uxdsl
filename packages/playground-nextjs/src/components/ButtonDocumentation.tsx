import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { ControlCompiled, ControlRoles, ControlSheet, ControlStates, ControlStatesNow, ControlSurfaceNow, ControlTones } from './ControlLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/buttons, in reading order. The page holds the Buttons half of the
// Buttons & inputs part of the Live theme handler (ThemePartHere) right after the
// introduction, and every button, table and value in these sections that can follow it does
// (ControlLive.tsx reads the same theme and asks the Button engine). The compiled example
// (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** What the part says on this page, where it shows its Buttons half only. */
export const BUTTONS_GUIDE = {
  what: <>Actions: a Button role is a Surface plus what changes in each state (hover, keyboard focus, selected, disabled), in any tone of the Palette.</>,
  tryThis: <>Set the contained hover background to palette(success.main), then hover the buttons: every tone follows, and so does every contained button of this page.</>,
}

/** Before the handler: what a Button role is, why a component names it, and what the box under it does. */
export function ButtonsIntro() {
  return (
    <div className="doc-section">
      <p>
        A Button role is the whole look of an action under one name, its states included.{' '}
        <code>@ds-button(contained)</code> makes an element a <Link href="/docs/surfaces">Surface</Link> and writes what
        changes under the pointer, under the keyboard’s focus, when it is selected and when it is disabled. On this page{' '}
        <code>contained</code> is built on the <ControlSurfaceNow family="buttons" role="contained" /> Surface and draws{' '}
        <ControlStatesNow family="buttons" role="contained" />.
      </p>
      <p>
        It is a role so that “the main action” is decided once. Every button that names it answers the pointer and the
        keyboard the same way, in any tone, and a change to the role reaches them all.
      </p>
      <p>
        The box below is the Buttons half of the Buttons &amp; inputs part of the{' '}
        <Link href={themePartHref('controls')}>Live theme handler</Link>, the same component as on its own page. Change a role
        in it and this page follows: its own buttons, the tables and the buttons under it.
      </p>
    </div>
  )
}

/** The roles: every Button role, drawn, with its Surface, its own fields and its states. */
export function ButtonRoles() {
  return (
    <section className="doc-section" aria-labelledby="button-roles">
      <h2 id="button-roles">The roles</h2>
      <p>
        Each row is a Button role of this page, read from the theme the page is running, and its button is a real one: hover
        it, or reach it with Tab.
      </p>
      <ControlRoles family="buttons" />
      <ul>
        <li>
          <strong>A role is a Surface, a base and states.</strong> The Surface gives the box: padding, corners, colors, edge
          and shadow. <code>base</code> holds the fields the role changes over that Surface, and <code>states</code> the
          fields that change in each state.
        </li>
        <li>
          <strong>Three roles come with the base theme.</strong> <code>contained</code> is the filled action,{' '}
          <code>outlined</code> the quieter one with an edge, <code>flat</code> the one that is only its text. Each is built
          on the Surface of the same name and gives itself nothing over it.
        </li>
        <li>
          <strong>A change to the Surface reaches the button.</strong> Round <code>surfaces.contained</code> and every
          contained button rounds with the cards. To change the buttons alone, write the field in the role’s{' '}
          <code>base</code>.
        </li>
        <li>
          <strong>It is a look, not a behavior.</strong> Keep the real element, <code>&lt;button&gt;</code> or a link: the
          role adds no click, no focus order and no label.
        </li>
      </ul>
    </section>
  )
}

/** The states: when each applies, what it changes, and a button in it. */
export function ButtonStates() {
  return (
    <section className="doc-section" aria-labelledby="button-states">
      <h2 id="button-states">The states come with the role</h2>
      <p>
        Pick a role and a tone. Each row is a state the role draws: what the browser must see for it to apply, the fields the
        theme writes for it, and a button to try it on.
      </p>
      <ControlStates family="buttons" />
      <ul>
        <li>
          <strong>A state changes only its fields.</strong> <code>hover</code> on <code>contained</code> writes a background
          and a text color; the padding, the corners and the edge stay the base’s.
        </li>
        <li>
          <strong>Keyboard focus is drawn for you.</strong> <code>focusvisible</code> is a 2px outline in the tone, on every{' '}
          <code>@ds-button</code>. Reach a button with Tab to see it; a click does not show it.
        </li>
        <li>
          <strong>Selected is an attribute you set.</strong> It applies to <code>aria-pressed=&quot;true&quot;</code>,{' '}
          <code>aria-selected=&quot;true&quot;</code> and the class <code>is-selected</code>. Use the attribute that says
          what the button is: a toggle is pressed, a tab is selected.
        </li>
        <li>
          <strong>A disabled button does not answer the pointer.</strong> <code>hover</code> and <code>active</code> leave
          out a disabled control, so it keeps its disabled look. The look is not the behavior:{' '}
          <code>aria-disabled=&quot;true&quot;</code> is drawn disabled and still takes a click, and the{' '}
          <code>disabled</code> attribute is what stops it.
        </li>
        <li>
          <strong>The edge is two fields here too.</strong> A state recolors it with <code>border-color</code> alone, as{' '}
          <code>outlined</code> does on hover; its width and style stay the Border token’s.
        </li>
        <li>
          <strong><code>active</code> and <code>focus</code> are yours to add.</strong> The base roles write nothing for
          them. A state the engine does not know is <Code code="UXD_BUTTON_STATE" />, a field it does not know{' '}
          <Code code="UXD_BUTTON_FIELD" />.
        </li>
      </ul>
    </section>
  )
}

/** Tone and size: what follows the tone a component asks for, and what a size picks. */
export function ButtonTones() {
  return (
    <section className="doc-section" aria-labelledby="button-tones">
      <h2 id="button-tones">A tone and a size</h2>
      <p>
        The same role in every tone the theme has, then in every size. Each button is the directive with that one argument:
      </p>
      <ControlTones family="buttons" />
      <ul>
        <li>
          <strong>A tone recolors the Surface and the states.</strong> <code>@ds-button(contained success)</code> fills with{' '}
          <code>success</code>’s <code>main</code> and writes its text in its <code>contrast</code>, as on a{' '}
          <Link href="/docs/surfaces#surface-directive">Surface</Link>. Its hover darkens to <code>success</code>’s{' '}
          <code>dark</code>, because the role says so with <code>tone(dark)</code>.
        </li>
        <li>
          <strong><code>tone()</code> follows what the component asks for.</strong> In a role’s value{' '}
          <code>tone(main)</code>, <code>tone(dark)</code> and <code>tone(contrast)</code> are those variants of the tone in
          the directive, and of <code>primary</code> when it names none. Another variant is <Code code="UXD_BUTTON_TONE" />.
        </li>
        <li>
          <strong>A <code>palette()</code> value stays what it says.</strong> A hover written{' '}
          <code>palette(primary.dark)</code> is that color in every tone.
        </li>
        <li>
          <strong>A tone is a family with main, dark and contrast.</strong> A family without the three is not offered, and
          naming it is <Code code="UXD_BUTTON_TONE" />. <code>tone()</code> belongs to the values of Buttons and Inputs: in
          a stylesheet it is <Code code="UXD_TONE_CONTEXT" />.
        </li>
        <li>
          <strong>A size picks the padding and the corners.</strong> <code>@ds-button(contained 2)</code> is{' '}
          <code>density(2)</code> and <code>radius(2)</code>. <code>radius(k)</code> and <code>shadow(k)</code> change one
          field: <code>@ds-button(contained radius(pill))</code>.
        </li>
        <li>
          <strong>The canvas colors are tones for contained only.</strong> <code>surface</code>, <code>light</code> and{' '}
          <code>dark</code> as the text of an outlined or flat button are drawn on the page they are the color of (
          <Link href="/docs/accessibility">Accessibility</Link>).
        </li>
      </ul>
    </section>
  )
}

/** In a component: the directive, what it compiles to, and what stays the component's. */
export function ButtonsUse() {
  return (
    <section className="doc-section" aria-labelledby="buttons-use">
      <h2 id="buttons-use">In a component</h2>
      <p>
        Write <code>@ds-button(role)</code> inside the rule of the button. It compiles to the Surface’s declarations and one
        rule per state, each naming a custom property the theme’s stylesheet sets:
      </p>
      <WriteGet id="buttons" />
      <ul>
        <li>
          <strong>The role first, then its arguments.</strong> A tone, a size, <code>radius(k)</code> and{' '}
          <code>shadow(k)</code>, separated by spaces. A role the theme does not have is <Code code="UXD_BUTTON_ROLE" />,
          with the roles that exist.
        </li>
        <li>
          <strong>One control directive per rule.</strong> A second <code>@ds-button</code>, or an <code>@ds-input</code>, in
          the same rule is <Code code="UXD_DIRECTIVE_DUPLICATE" />: each writes its own state rules, and they would answer
          each other.
        </li>
        <li>
          <strong>Inside the rule it styles.</strong> On its own at the top of a stylesheet it is{' '}
          <Code code="UXD_DIRECTIVE_CONTEXT" />. To use a role from a breakpoint up, put the rule inside{' '}
          <code>@media (--md)</code>.
        </li>
        <li>
          <strong>A declaration after it wins.</strong> The role sets no width, margin or font size: write those after the
          directive, with the text role you want (<Link href="/docs/typography">Typography</Link>).
        </li>
      </ul>
      <pre><code className="language-css">{`.save { @ds-button(contained success); }
.save--quiet { @ds-button(outlined success 2); }
.save--round { @ds-button(contained radius(pill)); }
.save--wide {
  @ds-button(contained);
  width: 100%;
}`}</code></pre>
      <pre><code className="language-css">{`.buy { @ds-button(checkout); }  /* UXD_BUTTON_ROLE: the theme defines no checkout role */
.cta { @ds-button(contained); @ds-button(outlined); }  /* UXD_DIRECTIVE_DUPLICATE: one control directive per rule */
.link { color: tone(main); }  /* UXD_TONE_CONTEXT: tone() belongs to a role's value in the theme */`}</code></pre>
    </section>
  )
}

/** Where a role is defined, what it may hold, and changing one on a running page. */
export function ButtonsDefinition() {
  return (
    <section className="doc-section" aria-labelledby="buttons-definition">
      <h2 id="buttons-definition">Where a role is written</h2>
      <p>
        In one family of the theme file: <code>buttons</code>, a role with its <code>surface</code>, its <code>base</code>{' '}
        and its <code>states</code>. Write only what changes. A new name is a new role:
      </p>
      <pre><code className="language-json">{`{
  "buttons": {
    "outlined": {
      "states": { "hover": { "bg": "tone(main)", "color": "tone(contrast)" } }
    },
    "checkout": {
      "surface": "contained",
      "base": { "padding": "density(3)", "font-weight": "700" },
      "states": { "active": { "transform": "scale(0.98)" } }
    }
  }
}`}</code></pre>
      <pre><code className="language-css">{`.pay { @ds-button(checkout); }
.pay--safe { @ds-button(checkout success); }`}</code></pre>
      <ul>
        <li>
          <strong>What you leave out keeps its value.</strong> A role of the base theme keeps its own fields and states. A
          new role takes <code>contained</code>’s: <code>checkout</code> above has its hover, its focus ring, its selected and
          its disabled look without writing them.
        </li>
        <li>
          <strong>A field you write replaces the whole of it.</strong> The other fields of the same state stay. A value that
          steps at breakpoints is not merged breakpoint by breakpoint.
        </li>
        <li>
          <strong>The Surface must exist.</strong> A <code>surface</code> the theme does not have is{' '}
          <Code code="UXD_BUTTON_SURFACE" />. A token a field names must exist too, as on a Surface.
        </li>
        <li>
          <strong>To change every action, edit the role.</strong> “A stronger hover on every outlined button” is the edit
          above; the components keep saying <code>@ds-button(outlined)</code>. For one button, write a declaration after the
          directive, or name another role.
        </li>
      </ul>

      <h3 id="buttons-runtime">Changing one on a running page</h3>
      <p>
        A role is in two places on a page. The rule the directive compiled is in the component’s stylesheet, and it only names
        variables. Their values are in the theme’s stylesheet. For <code>.save {'{'} @ds-button(contained); {'}'}</code> on this
        page:
      </p>
      <ControlCompiled family="buttons" selector=".save" />
      <p>
        <code>applyTheme</code> replaces the values, so a new value shows on a page that is already open:{' '}
        <code>applyTheme({'{'} buttons: {'{'} contained: {'{'} states: {'{'} hover: {'{'} bg: &apos;palette(success.main)&apos; {'}'} {'}'} {'}'} {'}'} {'}'})</code>.
        That call is what the handler at the top of this page makes. It cannot rewrite the rule. A state the role did not
        draw, a field a state did not have or another Surface changes the rule itself, and it is refused with{' '}
        <Code code="UXD_THEME_STRUCTURE" />: write it in the theme file and rebuild (<Link href="/docs/runtime">Runtime</Link>).
      </p>
      <ControlSheet family="buttons" />
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['An action: a role.', <><code>@ds-button(contained)</code>, on a real <code>&lt;button&gt;</code>.</>],
  ['A role is a Surface, a base and states.', <>The states come with it.</>],
  ['A tone recolors it.', <><code>tone(main)</code>, <code>tone(dark)</code> and <code>tone(contrast)</code> follow.</>],
  ['One control directive per rule.', <>The role first, then its arguments.</>],
  ['A new value applies live.', <>A new state or field is a rebuild.</>],
  ['To change every action, edit the role.', <>Not the components.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function ButtonsRules() {
  return (
    <section className="doc-section" aria-labelledby="buttons-rules">
      <h2 id="buttons-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-buttons-guide">For AI agents</Link>.</p>
    </section>
  )
}
