'use client'

import { useId, useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import {
  BUTTON_PROPERTIES,
  BUTTON_STATES,
  INPUT_PROPERTIES,
  INPUT_STATES,
  buttonComponentCss,
  buttonDeclarations,
  generateButtonCss,
  generateInputCss,
  getButtonTokens,
  getInputTokens,
  inputComponentCss,
  inputDeclarations,
  inspectButtonTheme,
  inspectInputTheme,
} from 'uxdsl/engine'
import CodeBlock from './CodeBlock'
import { FamilySheet, laidOut, listed } from './DocLive'
import { directiveText, useRoleTheme } from './SurfaceLive'

// The live pieces of /docs/buttons and /docs/inputs: one set, told which family it shows. Each
// reads the roles of the theme the page is running (ThemeContext, the one the Buttons & inputs
// part of the theme handler at the top of the page edits) and asks the family's engine what a
// role is: its Surface, its own fields, its states, the rule @ds-button or @ds-input writes
// for it and what the theme's stylesheet holds at the reader's window. A control is drawn by
// that rule itself (ControlSpecimen), so a role added in the JSON part is drawn too; nothing
// is typed by hand. The marks shared with the other pages (dlv__*) are DocLive.uxdsl.

export type Family = 'buttons' | 'inputs'
type Token = { surface: string; base: Record<string, string>; states: Record<string, Record<string, string>> }
type Declarations = { base: Record<string, string>; states: Record<string, Record<string, string>> }

const ENGINE = {
  buttons: {
    one: 'Button',
    directive: 'ds-button',
    properties: BUTTON_PROPERTIES as Record<string, string>,
    states: BUTTON_STATES as Record<string, string[]>,
    tokens: getButtonTokens as (theme: object) => Record<string, Token>,
    declarations: buttonDeclarations as (theme: object, role: string, tone?: string, size?: string) => Declarations,
    componentCss: buttonComponentCss as (theme: object, selector: string, role: string, tone?: string, size?: string) => string,
    inspect: inspectButtonTheme as (theme: object, width: number) => Record<string, string>,
    generate: generateButtonCss as (theme: object) => string,
  },
  inputs: {
    one: 'Input',
    directive: 'ds-input',
    properties: INPUT_PROPERTIES as Record<string, string>,
    states: INPUT_STATES as Record<string, string[]>,
    tokens: getInputTokens as (theme: object) => Record<string, Token>,
    declarations: inputDeclarations as (theme: object, role: string, tone?: string, size?: string) => Declarations,
    componentCss: inputComponentCss as (theme: object, selector: string, role: string, tone?: string, size?: string) => string,
    inspect: inspectInputTheme as (theme: object, width: number) => Record<string, string>,
    generate: generateInputCss as (theme: object) => string,
  },
}

/** Nothing, in place of what an engine refuses (a role the theme no longer has). */
function attempt<T>(read: () => T, otherwise: T): T {
  try {
    return read()
  } catch {
    return otherwise
  }
}

/** The roles of a family in the page's theme, over what every role piece needs. */
function useControls(family: Family) {
  const shared = useRoleTheme()
  const engine = ENGINE[family]
  const theme = shared.theme || {}
  const tokens = useMemo(() => attempt(() => engine.tokens(theme), {}), [engine, theme])
  const sheet = useMemo(() => attempt(() => engine.inspect(theme, shared.width ?? 0), {}), [engine, theme, shared.width])
  return { ...shared, theme, engine, tokens, roles: Object.keys(tokens), sheet }
}

/** What a role or tone picker keeps when the theme no longer has its choice. */
const kept = (picked: string, among: string[], otherwise: string) => (among.includes(picked) ? picked : otherwise)

type SpecimenProps = {
  family: Family
  role: string
  tone?: string
  size?: string
  /** A button's text, an input's placeholder. */
  label: string
  /** An input's value, when the state needs one. */
  value?: string
  selected?: boolean
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  testId?: string
}

/**
 * A real `<button>` or `<input>` that is a role of the active theme. The roles are the
 * theme's, one added in the JSON part included, so a control on a page that lists them all
 * cannot be a class written ahead of time: it carries the rule @ds-button or @ds-input would
 * compile for it, states included, asked to the family's engine. Hover, focus and the rest
 * are the browser's own.
 */
export function ControlSpecimen({ family, role, tone = '', size = '', label, value, selected, disabled, readOnly, invalid, testId }: SpecimenProps) {
  const { theme, engine } = useControls(family)
  const id = useId()
  const css = useMemo(
    () => attempt(() => engine.componentCss(theme, `[data-control="${id}"]`, role, tone, size), ''),
    [engine, theme, id, role, tone, size],
  )
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css.replace(/</g, '\\3c ') }} />
      {family === 'buttons' ? (
        <button type="button" className="ctl__control" data-control={id} data-testid={testId} aria-pressed={selected ? true : undefined} disabled={disabled}>{label}</button>
      ) : (
        <input
          type="text"
          className="ctl__control"
          data-control={id}
          data-testid={testId}
          aria-label={`${label}: ${directiveText(engine.directive, role, tone, size)}`}
          placeholder={label}
          defaultValue={value}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={invalid ? true : undefined}
        />
      )}
    </>
  )
}

/** The states a role draws, for a sentence: `<ControlStatesNow family="buttons" role="contained" />`. */
export function ControlStatesNow({ family, role }: { family: Family; role: string }) {
  const { tokens } = useControls(family)
  const names = Object.keys(tokens[role]?.states || {})
  return <strong className="dlv__now dlv__now--long">{names.length > 0 ? listed(names) : 'no state'}</strong>
}

/** The Surface a role is built on, for a sentence. */
export function ControlSurfaceNow({ family, role }: { family: Family; role: string }) {
  const { tokens } = useControls(family)
  return <strong className="dlv__now">{tokens[role]?.surface ?? 'none'}</strong>
}

/** A field and its value, as the theme writes them: a line each. */
function Written({ fields }: { fields: Record<string, string> }) {
  return (
    <>
      {Object.entries(fields).map(([field, value]) => (
        <code key={field} className="ctl__line">{field}: {value}</code>
      ))}
    </>
  )
}

/**
 * The roles: every Button or Input role of the page, drawn, with the Surface it is built on,
 * the fields it gives itself over that Surface and the states it draws.
 */
export function ControlRoles({ family }: { family: Family }) {
  const { engine, tokens, roles } = useControls(family)
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table ctl__roles">
        <caption>The {engine.one} roles of this page, as the theme writes them</caption>
        <thead>
          <tr><th>Role</th><th>Looks like</th><th>Built on</th><th>Its own fields</th><th>States it draws</th></tr>
        </thead>
        <tbody>
          {roles.map((role) => {
            const token = tokens[role]
            const states = Object.keys(token.states)
            return (
              <tr key={role} data-testid={`${family}-role-${role}`}>
                <td><code>{directiveText(engine.directive, role)}</code></td>
                <td className="ctl__cell"><ControlSpecimen family={family} role={role} label={role} testId={`${family}-specimen-${role}`} /></td>
                <td className="ctl__whole"><Link href="/docs/surfaces#surface-roles"><code>{directiveText('ds-surface', token.surface)}</code></Link></td>
                <td className="ctl__fields">
                  {Object.keys(token.base).length > 0
                    ? <Written fields={token.base} />
                    : <span className="dlv__note">none: every field is the Surface’s</span>}
                </td>
                <td className="ctl__named">{states.length > 0 ? listed(states) : <span className="dlv__note">none</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** How each state is shown: what the control says, and what puts it in that state. */
const SHOWN: Record<Family, Record<string, Partial<SpecimenProps> & { label: string }>> = {
  buttons: {
    base: { label: 'At rest' },
    hover: { label: 'Hover me' },
    active: { label: 'Press me' },
    focus: { label: 'Click me' },
    focusvisible: { label: 'Tab to me' },
    selected: { label: 'Selected', selected: true },
    disabled: { label: 'Disabled', disabled: true },
  },
  inputs: {
    base: { label: 'At rest' },
    hover: { label: 'Hover me' },
    focus: { label: 'Click in' },
    focusvisible: { label: 'Tab in' },
    readonly: { label: 'Read only', value: 'Read only', readOnly: true },
    invalid: { label: 'Invalid', value: 'not an email', invalid: true },
    disabled: { label: 'Disabled', value: 'Disabled', disabled: true },
  },
}

/**
 * What the theme's stylesheet holds for a declaration the engine wrote. The declaration names
 * its variables itself (the tone's first, the role's as its fallback): the first one the
 * stylesheet defines is the value in use.
 */
function inSheet(declaration: string | undefined, sheet: Record<string, string>) {
  if (!declaration) return null
  const name = (declaration.match(/--[\w-]+/g) || []).find((candidate) => candidate in sheet)
  return name ? sheet[name] : declaration
}

/**
 * The states of one role, one per row: what the browser must see for it to apply, the fields
 * the theme writes for it, what they are in the theme's stylesheet with the chosen tone, and a
 * control in that state. Hover and focus are live; the others are held by the element's own
 * attributes.
 */
export function ControlStates({ family, defaultRole = 'contained' }: { family: Family; defaultRole?: string }) {
  const { theme, engine, tokens, roles, tones, sheet, width } = useControls(family)
  const [picked, setPicked] = useState(defaultRole)
  const [pickedTone, setTone] = useState('')
  const role = kept(picked, roles, roles[0] ?? picked)
  const tone = kept(pickedTone, tones, '')
  const token = tokens[role]
  const declarations = useMemo(
    () => attempt(() => engine.declarations(theme, role, tone), { base: {}, states: {} } as Declarations),
    [engine, theme, role, tone],
  )
  if (!token) return null
  const rows: [string, Record<string, string>, Record<string, string>][] = [
    ['base', token.base, declarations.base],
    ...Object.keys(token.states).map((state): [string, Record<string, string>, Record<string, string>] => [state, token.states[state], declarations.states[state] || {}]),
  ]
  const absent = Object.keys(engine.states).filter((state) => !(state in token.states))
  const directive = directiveText(engine.directive, role, tone)
  return (
    <div className="ctl__piece">
      <div className="dlv__choices">
        <div className="dlv__picks" role="group" aria-label={`${engine.one} role`}>
          {roles.map((name) => (
            <button key={name} type="button" className="dlv__pick" aria-pressed={name === role} onClick={() => setPicked(name)}>{name}</button>
          ))}
        </div>
        <label className="dlv__choice">
          Tone
          <select className="dlv__select" value={tone} onChange={(event) => setTone(event.target.value)} data-testid={`${family}-states-tone`}>
            <option value="">none (primary)</option>
            {tones.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <div className="doc-section__table-wrap">
        <table className="dlv__table ctl__states" data-testid={`${family}-states`}>
          <caption>
            The states of <code>{directive}</code>{width !== null && <>, and the theme’s stylesheet at {width}px</>}
          </caption>
          <thead>
            <tr><th>State</th><th>Try it</th><th>The theme writes</th><th>In the theme’s stylesheet</th><th>Applies to</th></tr>
          </thead>
          <tbody>
            {rows.map(([state, fields, written]) => (
              <tr key={state} data-testid={`${family}-state-${state}`}>
                <td><code>{state}</code></td>
                <td className="ctl__cell">
                  <ControlSpecimen family={family} role={role} tone={tone} {...(SHOWN[family][state] || { label: state })} testId={`${family}-try-${state}`} />
                </td>
                <td className="ctl__fields">
                  {Object.keys(fields).length > 0
                    ? <Written fields={fields} />
                    : <span className="dlv__note">nothing of its own: the Surface’s fields</span>}
                </td>
                <td className="ctl__fields">
                  {Object.keys(fields).length === 0 && <span className="dlv__note">nothing of its own: the Surface’s variables</span>}
                  {Object.keys(fields).map((field) => (
                    <code key={field} className="ctl__line" data-testid={`${family}-sheet-${state}-${field}`}>
                      {engine.properties[field] === 'placeholder' ? '::placeholder color' : engine.properties[field]}: {inSheet(written[engine.properties[field]], sheet)}
                    </code>
                  ))}
                </td>
                <td className="ctl__fields">
                  {state === 'base'
                    ? <span className="dlv__note">the element, always</span>
                    : engine.states[state].map((selector) => <code key={selector} className="ctl__line">{selector}</code>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {absent.length > 0 && (
        <span className="dlv__note" data-testid={`${family}-states-absent`}>
          <code>{family}.{role}</code> draws nothing for {absent.map((state, i) => (
            <span key={state}>{i > 0 && (i === absent.length - 1 ? ' and ' : ', ')}<code>{state}</code></span>
          ))}: the element keeps what it had.
        </span>
      )}
    </div>
  )
}

/** A control under its name. */
function Shown({ family, name, children }: { family: Family; name: ReactNode; children: ReactNode }) {
  return (
    <figure className={`ctl__shown ctl__shown--${family}`}>
      {children}
      <figcaption className="dlv__note">{name}</figcaption>
    </figure>
  )
}

/**
 * One role in every tone the theme has, then in every size: each control is the directive
 * with that argument, drawn by the rule the engine writes for it.
 */
export function ControlTones({ family, defaultRole = 'contained' }: { family: Family; defaultRole?: string }) {
  const { engine, roles, tones, sizes } = useControls(family)
  const [picked, setPicked] = useState(defaultRole)
  const role = kept(picked, roles, roles[0] ?? picked)
  return (
    <div className="ctl__piece">
      <div className="dlv__picks" role="group" aria-label={`${engine.one} role`}>
        {roles.map((name) => (
          <button key={name} type="button" className="dlv__pick" aria-pressed={name === role} onClick={() => setPicked(name)}>{name}</button>
        ))}
      </div>
      <span className="dlv__note"><code>@{engine.directive}({role} <em>tone</em>)</code>, a tone per control:</span>
      <div className="dlv__stage ctl__grid" data-testid={`${family}-tones`}>
        <Shown family={family} name="no tone"><ControlSpecimen family={family} role={role} label={role} testId={`${family}-tone-none`} /></Shown>
        {tones.map((tone) => (
          <Shown key={tone} family={family} name={<code>{tone}</code>}>
            <ControlSpecimen family={family} role={role} tone={tone} label={tone} testId={`${family}-tone-${tone}`} />
          </Shown>
        ))}
      </div>
      <span className="dlv__note"><code>@{engine.directive}({role} <em>size</em>)</code>, a size per control:</span>
      <div className="dlv__stage ctl__grid" data-testid={`${family}-sizes`}>
        {sizes.map((size) => (
          <Shown key={size} family={family} name={<code>{size}</code>}>
            <ControlSpecimen family={family} role={role} size={size} label={`Size ${size}`} testId={`${family}-size-${size}`} />
          </Shown>
        ))}
      </div>
    </div>
  )
}

/**
 * The two halves of a role on a page. On the left, the rule the directive compiles into the
 * component's stylesheet: it names variables. On the right, what the theme's stylesheet says
 * for the family's own variables in that rule at the reader's window: the half `applyTheme`
 * replaces.
 */
export function ControlCompiled({ family, role: asked = 'contained', selector }: { family: Family; role?: string; selector: string }) {
  const { theme, engine, roles, sheet, width } = useControls(family)
  const role = kept(asked, roles, roles[0] ?? asked)
  const rule = useMemo(() => attempt(() => engine.componentCss(theme, selector, role), ''), [engine, theme, selector, role])
  const names = useMemo(() => Array.from(new Set(rule.match(/--[\w-]+/g) || [])).filter((name) => name in sheet), [rule, sheet])
  const values = `:root {\n${names.map((name) => `  ${name}: ${sheet[name]};`).join('\n')}\n}`
  return (
    <div className="write-get__pair" data-testid={`${family}-compiled`}>
      <div className="write-get__side">
        <p className="write-get__label">
          The rule <span className="write-get__note">what <code>{selector} {'{'} {directiveText(engine.directive, role)}; {'}'}</code> compiles to, once</span>
        </p>
        <CodeBlock language="css" code={laidOut(rule)} />
      </div>
      <div className="write-get__side">
        <p className="write-get__label">
          The values <span className="write-get__note">the role’s own variables in the theme’s stylesheet{width !== null && <> at {width}px</>}</span>
        </p>
        <CodeBlock language="css" code={values} />
      </div>
    </div>
  )
}

/** A family of controls in the theme's stylesheet: what `applyTheme` replaces. */
export function ControlSheet({ family }: { family: Family }) {
  const { theme, engine } = useControls(family)
  const css = useMemo(() => attempt(() => engine.generate(theme), ''), [engine, theme])
  return <FamilySheet css={css} testId={`${family}-sheet`}>The {engine.one}s of this page in the theme’s stylesheet, a variable per field, state and tone</FamilySheet>
}
