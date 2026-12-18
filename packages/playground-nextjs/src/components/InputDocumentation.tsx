import type { ReactNode } from 'react'
import Link from 'next/link'
import WriteGet from './WriteGet'
import { ControlCompiled, ControlRoles, ControlSheet, ControlStates, ControlStatesNow, ControlSurfaceNow, ControlTones } from './ControlLive'
import { themePartHref } from '../lib/theme-parts'

// The explanation of /docs/inputs, in reading order. The page holds the Inputs half of the
// Buttons & inputs part of the Live theme handler (ThemePartHere) right after the
// introduction, and every field, table and value in these sections that can follow it does
// (ControlLive.tsx reads the same theme and asks the Input engine). The compiled example
// (WriteGet) is compiled when the site is built.

/** A diagnostic code, linked to its row of the catalog on /docs/diagnostics. */
function Code({ code }: { code: string }) {
  return <Link href={`/docs/diagnostics#${code.toLowerCase()}`}><code>{code}</code></Link>
}

/** What the part says on this page, where it shows its Inputs half only. */
export const INPUTS_GUIDE = {
  what: <>Fields: an Input role is a Surface plus a caret, a placeholder and what changes in each state (focus, invalid, disabled), in any tone of the Palette.</>,
  tryThis: <>Choose outlined and set the border-color of its focus state to palette(success.main), then click in a field: every outlined field of this page answers in green.</>,
}

/** Before the handler: what an Input role is, why a component names it, and what the box under it does. */
export function InputsIntro() {
  return (
    <div className="doc-section">
      <p>
        An Input role is the whole look of a text field under one name, its states included.{' '}
        <code>@ds-input(outlined)</code> makes a field a <Link href="/docs/surfaces">Surface</Link>, colors its caret and its
        placeholder, and writes what changes when it has the focus, when its value is invalid and when it is disabled. On this
        page <code>outlined</code> is built on the <ControlSurfaceNow family="inputs" role="outlined" /> Surface and draws{' '}
        <ControlStatesNow family="inputs" role="outlined" />.
      </p>
      <p>
        It is a role so that “a field” is decided once. Every field that names it shows focus and errors the same way, and a
        change to the role reaches every form.
      </p>
      <p>
        The box below is the Inputs half of the Buttons &amp; inputs part of the{' '}
        <Link href={themePartHref('controls')}>Live theme handler</Link>, the same component as on its own page. Change a role
        in it and this page follows: its own fields, the tables and the fields under it.
      </p>
    </div>
  )
}

/** The roles: every Input role, drawn, with its Surface, its own fields and its states. */
export function InputRoles() {
  return (
    <section className="doc-section" aria-labelledby="input-roles">
      <h2 id="input-roles">The roles</h2>
      <p>
        Each row is an Input role of this page, read from the theme the page is running, and its field is a real one: click
        in it and type.
      </p>
      <ControlRoles family="inputs" />
      <ul>
        <li>
          <strong>A role is a Surface, a base and states.</strong> The Surface gives the box. <code>base</code> holds what the
          role adds or changes over it, and <code>states</code> the fields that change in each state.
        </li>
        <li>
          <strong>A field has fields a container does not.</strong> <code>caret</code> is the color of the text cursor and{' '}
          <code>placeholder</code> the color of the hint. <code>underline</code> is the bottom edge alone, a Border token
          like <code>border</code>, and <code>underline-color</code> paints it.
        </li>
        <li>
          <strong>Three roles come with the base theme.</strong> <code>contained</code> is the filled field and{' '}
          <code>outlined</code> the one with an edge, each on the Surface of the same name. <code>underline</code> is built
          on <code>flat</code>: it clears the edge and the shadow, and draws only the bottom line.
        </li>
        <li>
          <strong>The role makes it fill its place.</strong> Every <code>@ds-input</code> also writes{' '}
          <code>width: 100%</code>, <code>box-sizing: border-box</code> and <code>font: inherit</code>, so the field takes the
          width of what holds it and the text of what is around it. A declaration after the directive changes any of them.
        </li>
        <li>
          <strong>It is for text fields.</strong> Text-like <code>&lt;input&gt;</code> types and{' '}
          <code>&lt;textarea&gt;</code>. Do not put it on a checkbox, a radio, a range or a file input.
        </li>
      </ul>
    </section>
  )
}

/** The states: when each applies, what it changes, and a field in it. */
export function InputStates() {
  return (
    <section className="doc-section" aria-labelledby="input-states">
      <h2 id="input-states">The states come with the role</h2>
      <p>
        Pick a role and a tone. Each row is a state the role draws: what the browser must see for it to apply, the fields the
        theme writes for it, and a field to try it on.
      </p>
      <ControlStates family="inputs" defaultRole="outlined" />
      <ul>
        <li>
          <strong>Focus is a color, not a new edge.</strong> <code>focus</code> recolors the edge with <code>border-color</code>, or{' '}
          <code>underline-color</code> on the underline role, and never rewrites <code>border</code> (the contained role adds a
          shadow): the width and the style stay the Border token’s, so the field
          does not move when it takes the focus.
        </li>
        <li>
          <strong>Invalid is an attribute you set.</strong> It applies to <code>aria-invalid=&quot;true&quot;</code> and to
          the browser’s own <code>:invalid</code>. The look is not the check: the role validates nothing, and{' '}
          <code>:invalid</code> can apply to a required field before anyone has typed in it.
        </li>
        <li>
          <strong>Invalid keeps the error color in every tone.</strong> It is written <code>palette(error.main)</code>, a
          role of the Palette, so no tone changes it.
        </li>
        <li>
          <strong>The placeholder is its own rule.</strong> <code>placeholder</code> compiles to{' '}
          <code>::placeholder {'{'} color {'}'}</code>, in a state too. It is a hint, not a label: keep a{' '}
          <code>&lt;label&gt;</code> for the field.
        </li>
        <li>
          <strong>Disabled is drawn, not enforced.</strong> <code>aria-disabled=&quot;true&quot;</code> gets the look and can
          still be typed in. The <code>disabled</code> and <code>readonly</code> attributes are what stop it.
        </li>
        <li>
          <strong><code>hover</code>, <code>focusvisible</code> and <code>readonly</code> are yours to add.</strong> The base
          roles write nothing for them. A state the engine does not know is <Code code="UXD_INPUT_STATE" />, a field it does
          not know <Code code="UXD_INPUT_FIELD" />.
        </li>
      </ul>
    </section>
  )
}

/** Tone and size: what follows the tone a field asks for, and what a size picks. */
export function InputTones() {
  return (
    <section className="doc-section" aria-labelledby="input-tones">
      <h2 id="input-tones">A tone and a size</h2>
      <p>
        The same role in every tone the theme has, then in every size. Each field is the directive with that one argument;
        click in one to see its focus in its tone:
      </p>
      <ControlTones family="inputs" defaultRole="outlined" />
      <ul>
        <li>
          <strong>A tone recolors the Surface, the caret and the focus.</strong> The base roles write the caret and the
          focus edge as <code>tone(main)</code>, so <code>@ds-input(outlined success)</code> has a green caret and a green
          edge when it has the focus. With no tone they are <code>primary</code>’s.
        </li>
        <li>
          <strong>On a filled field the placeholder follows too.</strong> A tone on <code>contained</code> fills the field
          with the tone’s <code>main</code>, where a gray hint would not read: the placeholder takes the tone’s{' '}
          <code>contrast</code>, like the text. On <code>outlined</code> and <code>underline</code> it stays as written.
        </li>
        <li>
          <strong>A <code>palette()</code> value stays what it says.</strong> That is why <code>invalid</code> is the error
          color whatever the tone. <code>tone()</code> takes <code>main</code>, <code>dark</code> or <code>contrast</code>;
          another variant, or a family that is not a tone, is <Code code="UXD_INPUT_TONE" />.
        </li>
        <li>
          <strong>A size picks the padding and the corners.</strong> <code>@ds-input(outlined 2)</code> is{' '}
          <code>density(2)</code> and <code>radius(2)</code>. <code>radius(k)</code> changes the corners alone:{' '}
          <code>@ds-input(outlined radius(pill))</code>.
        </li>
        <li>
          <strong>The canvas colors are tones for contained only.</strong> <code>surface</code>, <code>light</code> and{' '}
          <code>dark</code> as the text or the focus edge of a field are drawn on the page they are the color of (
          <Link href="/docs/accessibility">Accessibility</Link>).
        </li>
      </ul>
    </section>
  )
}

/** In a component: the directive, what it compiles to, and what stays the form's. */
export function InputsUse() {
  return (
    <section className="doc-section" aria-labelledby="inputs-use">
      <h2 id="inputs-use">In a component</h2>
      <p>
        Write <code>@ds-input(role)</code> inside the rule of the field. It compiles to the Surface’s declarations, the caret,
        a rule for the placeholder and one per state, each naming a custom property the theme’s stylesheet sets:
      </p>
      <WriteGet id="inputs" />
      <ul>
        <li>
          <strong>The role first, then its arguments.</strong> A tone, a size, <code>radius(k)</code> and{' '}
          <code>shadow(k)</code>, separated by spaces. A role the theme does not have is <Code code="UXD_INPUT_ROLE" />, with
          the roles that exist.
        </li>
        <li>
          <strong>One control directive per rule.</strong> A second <code>@ds-input</code>, or an <code>@ds-button</code>, in
          the same rule is <Code code="UXD_DIRECTIVE_DUPLICATE" />. On its own at the top of a stylesheet the directive is{' '}
          <Code code="UXD_DIRECTIVE_CONTEXT" />.
        </li>
        <li>
          <strong>A declaration after it wins.</strong> A narrower field, or another font for one that holds code, is written
          after the directive.
        </li>
        <li>
          <strong>The form is still yours.</strong> A <code>&lt;label&gt;</code> tied to the field, the right{' '}
          <code>type</code>, the help and the error text next to it, and the check itself: the role draws, it does not
          validate.
        </li>
      </ul>
      <pre><code className="language-css">{`.email { @ds-input(outlined); }
.search { @ds-input(contained info 2); }
.code {
  @ds-input(underline);
  font-family: var(--uxdsl__font__code), monospace;
}
.zip {
  @ds-input(outlined);
  width: space(12);
}`}</code></pre>
      <pre><code className="language-css">{`.name { @ds-input(rounded); }  /* UXD_INPUT_ROLE: the theme defines no rounded role */
.query { @ds-input(outlined); @ds-button(flat); }  /* UXD_DIRECTIVE_DUPLICATE: one control directive per rule */`}</code></pre>
    </section>
  )
}

/** Where a role is defined, what it may hold, and changing one on a running page. */
export function InputsDefinition() {
  return (
    <section className="doc-section" aria-labelledby="inputs-definition">
      <h2 id="inputs-definition">Where a role is written</h2>
      <p>
        In one family of the theme file: <code>inputs</code>, a role with its <code>surface</code>, its <code>base</code> and
        its <code>states</code>. Write only what changes. A new name is a new role:
      </p>
      <pre><code className="language-json">{`{
  "inputs": {
    "outlined": {
      "states": { "focus": { "border-color": "palette(success.main)" } }
    },
    "search": {
      "surface": "outlined",
      "base": { "radius": "radius(pill)", "padding": "density(2)" },
      "states": { "readonly": { "bg": "palette(surface.dark)" } }
    }
  }
}`}</code></pre>
      <pre><code className="language-css">{`.q { @ds-input(search); }
.q--info { @ds-input(search info); }`}</code></pre>
      <ul>
        <li>
          <strong>What you leave out keeps its value.</strong> A role of the base theme keeps its own fields and states. A
          new role takes <code>contained</code>’s base and states over the Surface it names: <code>search</code> above has a
          caret, a placeholder, a focus, an invalid and a disabled look without writing them.
        </li>
        <li>
          <strong>A field you write replaces the whole of it.</strong> The other fields of the same state stay. A value that
          steps at breakpoints is not merged breakpoint by breakpoint.
        </li>
        <li>
          <strong>The Surface must exist.</strong> A <code>surface</code> the theme does not have is{' '}
          <Code code="UXD_INPUT_SURFACE" />. A token a field names must exist too, as on a Surface.
        </li>
        <li>
          <strong>To change every field, edit the role.</strong> “A green focus on every outlined field” is the edit above;
          the components keep saying <code>@ds-input(outlined)</code>. For one field, write a declaration after the
          directive, or name another role.
        </li>
      </ul>

      <h3 id="inputs-runtime">Changing one on a running page</h3>
      <p>
        A role is in two places on a page. The rule the directive compiled is in the component’s stylesheet, and it only names
        variables. Their values are in the theme’s stylesheet. For <code>.email {'{'} @ds-input(outlined); {'}'}</code> on this
        page:
      </p>
      <ControlCompiled family="inputs" role="outlined" selector=".email" />
      <p>
        <code>applyTheme</code> replaces the values, so a new value shows on a page that is already open:{' '}
        <code>applyTheme({'{'} inputs: {'{'} outlined: {'{'} states: {'{'} focus: {'{'} &apos;border-color&apos;: &apos;palette(success.main)&apos; {'}'} {'}'} {'}'} {'}'} {'}'})</code>.
        The handler at the top of this page calls the same function. It cannot rewrite the rule. A state the role did not
        draw, a field a state did not have or another Surface changes the rule itself, and it is refused with{' '}
        <Code code="UXD_THEME_STRUCTURE" />: write it in the theme file and rebuild (<Link href="/docs/runtime">Runtime</Link>).
      </p>
      <ControlSheet family="inputs" />
    </section>
  )
}

const RULES: [string, ReactNode][] = [
  ['A text field: a role.', <><code>@ds-input(outlined)</code>, on a real <code>&lt;input&gt;</code> with its <code>&lt;label&gt;</code>.</>],
  ['A role is a Surface, a base and states.', <>With a caret, a placeholder and an underline of its own.</>],
  ['Focus and invalid change a color.', <>The edge keeps its width.</>],
  ['A tone recolors the caret and the focus.', <>Invalid stays the error color.</>],
  ['The role draws, it does not validate.', <>Labels, types and checks are the form’s.</>],
  ['To change every field, edit the role.', <>Not the components.</>],
]

/** The page in six lines, then where the coding agents' guide is. */
export function InputsRules() {
  return (
    <section className="doc-section" aria-labelledby="inputs-rules">
      <h2 id="inputs-rules">In short</h2>
      <ul>
        {RULES.map(([rule, detail]) => (
          <li key={rule}><strong>{rule}</strong> {detail}</li>
        ))}
      </ul>
      <p>The guide for coding agents is on <Link href="/docs/for-ai-agents#ai-inputs-guide">For AI agents</Link>.</p>
    </section>
  )
}
