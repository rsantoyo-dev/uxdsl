'use client'

import { useMemo, useState, type CSSProperties, type HTMLAttributes } from 'react'
import { getToneFamilies, resolveResponsiveValue } from 'uxdsl/language'
import {
  generateSurfaceCss,
  getButtonTokens,
  getDensityTokens,
  getEdgeTokens,
  getInputTokens,
  getSurfaceTokens,
  inspectSurfaceTheme,
  surfaceDeclarations,
  SURFACE_PROPERTIES,
} from 'uxdsl/engine'
import { useTheme } from './ThemeContext'
import { useBreakpoints } from './BreakpointsProvider'
import { FamilySheet, listed, NamedBy } from './DocLive'
import { activeBreakpoint, stepsOf, useWindowWidth } from './useWindowWidth'
import { surfaceUsers } from '../lib/role-editing'
import { withBreakpoints } from '../lib/breakpoint-preview'

// The live pieces of /docs/surfaces. Each reads the Surface roles of the theme the page is
// running (ThemeContext, the one the Surfaces part of the theme handler at the top of the
// page edits) and asks the Surface engine what a role is: its fields, what @ds-surface writes
// for it with a tone or a size, and what the theme's stylesheet holds at the reader's window.
// So a role edited there, or added in the JSON part, moves every value here; nothing is typed
// by hand. The marks shared with the other pages (dlv__*) are DocLive.uxdsl.

type Fields = Record<string, string | undefined>
const FIELDS = SURFACE_PROPERTIES as Record<string, string>
// The canvas colors: as a tone they read on contained only (see /docs/accessibility).
const CANVAS_TONES = ['surface', 'light', 'dark']

/**
 * The theme as the page uses it, where the reader's window is in it, and what a directive can
 * be asked for: a tone is a Palette family the engine accepts, a size a key that both the
 * Density and the Radius scale have. Shared with the Button and Input pieces (ControlLive).
 */
export function useRoleTheme() {
  const { activeThemeData } = useTheme()
  const { breakpoints } = useBreakpoints()
  const theme = useMemo(() => withBreakpoints(activeThemeData, breakpoints), [activeThemeData, breakpoints])
  const width = useWindowWidth()
  // Before the page is in a browser there is no window: the base breakpoint stands in.
  const active = activeBreakpoint(breakpoints, width ?? 0)
  const tones: string[] = useMemo(() => getToneFamilies(theme?.palette), [theme])
  const sizes: string[] = useMemo(() => {
    const densities = getDensityTokens(theme || {})
    return Object.keys(getEdgeTokens(theme || {}).radii).filter((key) => /^\d+$/.test(key) && key in densities)
  }, [theme])
  const at = (value: string) => resolveResponsiveValue(value, active, breakpoints)
  return { theme, breakpoints, width, active, tones, sizes, at }
}

/** The Surface roles of the page's theme, over what every role piece needs. */
function useSurfaces() {
  const shared = useRoleTheme()
  const tokens: Record<string, Fields> = useMemo(() => getSurfaceTokens(shared.theme || {}), [shared.theme])
  return { ...shared, tokens, roles: Object.keys(tokens) }
}

/** `border-radius` as React names it. */
const styleOf = (declarations: Record<string, string>) =>
  Object.fromEntries(Object.entries(declarations).map(([property, value]) => [property.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()), value])) as CSSProperties

/** `@ds-surface(outlined info 3)`, as a stylesheet writes it. */
export const directiveText = (name: string, role: string, tone = '', size = '') => `@${name}(${[role, tone, size].filter(Boolean).join(' ')})`

/** What the engine writes for a role, or nothing when the theme no longer has it. */
function declarationsOf(theme: object, role: string, tone = '', size = ''): Record<string, string> {
  try {
    return surfaceDeclarations(theme, role, tone, size)
  } catch {
    return {}
  }
}

/**
 * A box that is a Surface role of the active theme. The roles are the theme's, one added in
 * the JSON part included, so the box of a role on a page that lists them all cannot be a class
 * written ahead of time: it carries the declarations @ds-surface would write, asked to the
 * Surface engine.
 */
export function SurfaceBox({ role, tone = '', size = '', ...rest }: { role: string; tone?: string; size?: string } & HTMLAttributes<HTMLDivElement>) {
  const { theme } = useSurfaces()
  const style = useMemo(() => styleOf(declarationsOf(theme || {}, role, tone, size)), [theme, role, tone, size])
  return <div {...rest} style={style} />
}

/**
 * What a role's field is in the reader's window, for a sentence:
 * `<SurfaceNow role="contained" field="padding" />` reads "density(2)".
 */
export function SurfaceNow({ role, field }: { role: string; field: string }) {
  const { tokens, at } = useSurfaces()
  const value = tokens[role]?.[field]
  return <strong className="dlv__now">{value === undefined ? 'nothing' : at(value)}</strong>
}

/** The Button and Input roles built on a Surface role: `<SurfaceBuiltOn role="flat" />`. */
export function SurfaceBuiltOn({ role }: { role: string }) {
  const { theme } = useSurfaces()
  const users: string[] = useMemo(() => surfaceUsers(getButtonTokens(theme || {}), getInputTokens(theme || {}), role), [theme, role])
  return <span data-testid={`surface-users-${role}`}><NamedBy paths={users} /></span>
}

/**
 * The roles, field by field: a column per Surface role of the page, a row per field, each
 * value as it is in the reader's window. The first row draws the role; the last one names the
 * Button and Input roles built on it.
 */
export function SurfaceRoles() {
  const { theme, tokens, roles, breakpoints, width, active, at } = useSurfaces()
  const buttons = useMemo(() => getButtonTokens(theme || {}), [theme])
  const inputs = useMemo(() => getInputTokens(theme || {}), [theme])
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table srf__roles">
        <caption>
          The Surface roles of this page{width !== null && <>, as they are in your window (<code>{active}</code>)</>}
        </caption>
        <thead>
          <tr>
            <th>Field</th>
            <th>CSS property</th>
            {roles.map((role) => <th key={role}><code>{role}</code></th>)}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" colSpan={2}>Looks like</th>
            {roles.map((role) => (
              <td key={role} className="srf__cell">
                <SurfaceBox role={role} className="srf__box" data-testid={`surface-box-${role}`}>{role}</SurfaceBox>
              </td>
            ))}
          </tr>
          {Object.entries(FIELDS).map(([field, property]) => (
            <tr key={field}>
              <th scope="row"><code>{field}</code></th>
              <td><code>{property}</code></td>
              {roles.map((role) => {
                const value = tokens[role]?.[field]
                if (value === undefined) return <td key={role} data-testid={`surface-field-${role}-${field}`}><span className="dlv__note">not defined</span></td>
                const steps = stepsOf(value, breakpoints)
                return (
                  <td key={role} data-testid={`surface-field-${role}-${field}`}>
                    <code>{at(value)}</code>
                    {steps.length > 0 && <span className="dlv__note">changes at {listed(steps)}</span>}
                  </td>
                )
              })}
            </tr>
          ))}
          <tr>
            <th scope="row" colSpan={2}>Built on it</th>
            {roles.map((role) => (
              <td key={role} className="srf__users" data-testid={`surface-built-${role}`}>
                <NamedBy paths={surfaceUsers(buttons, inputs, role)} />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}

/** Which argument decided a declaration, and the field or token it names. */
function decidedBy(property: string, role: string, tone: string, size: string, plain: Record<string, string>, toned: Record<string, string>, final: Record<string, string>, tokens: Record<string, Fields>) {
  const field = Object.keys(FIELDS).find((name) => FIELDS[name] === property) ?? property
  if (final[property] !== toned[property]) return { by: 'size', names: `${property === 'padding' ? 'density' : 'radius'}(${size})`, note: 'the size' }
  if (toned[property] !== plain[property]) {
    if (final[property] === 'transparent') return { by: 'tone', names: 'transparent', note: 'the tone' }
    return { by: 'tone', names: `palette(${tone}.${/-contrast\)$/.test(final[property]) ? 'contrast' : 'main'})`, note: 'the tone' }
  }
  return { by: 'role', names: `surfaces.${role}.${field}`, note: `the role’s field, written ${tokens[role]?.[field] ?? ''}` }
}

/**
 * One directive, declaration by declaration. The reader picks a role, a tone and a size; the
 * box is that Surface, and the table says what @ds-surface writes for it and which of the
 * three decided each line. Where a line names a variable of the role, the last column is that
 * variable in the theme's stylesheet at the reader's window, asked to the engine's inspection.
 */
export function SurfaceAnatomy({ defaultRole = 'outlined' }: { defaultRole?: string }) {
  const { theme, tokens, roles, tones, sizes, width } = useSurfaces()
  const [picked, setPicked] = useState(defaultRole)
  const [pickedTone, setTone] = useState('')
  const [pickedSize, setSize] = useState('')
  // What the theme no longer has (the visitor's own theme was reset) gives way.
  const role = roles.includes(picked) ? picked : roles[0] ?? picked
  const tone = tones.includes(pickedTone) ? pickedTone : ''
  const size = sizes.includes(pickedSize) ? pickedSize : ''
  const plain = useMemo(() => declarationsOf(theme || {}, role), [theme, role])
  const toned = useMemo(() => declarationsOf(theme || {}, role, tone), [theme, role, tone])
  const final = useMemo(() => declarationsOf(theme || {}, role, tone, size), [theme, role, tone, size])
  const sheet: Record<string, string> = useMemo(() => inspectSurfaceTheme(theme || {}, width ?? 0), [theme, width])
  const directive = directiveText('ds-surface', role, tone, size)
  return (
    <div className="srf__anatomy">
      <div className="dlv__choices">
        <div className="dlv__picks" role="group" aria-label="Surface role">
          {roles.map((name) => (
            <button key={name} type="button" className="dlv__pick" aria-pressed={name === role} onClick={() => setPicked(name)}>{name}</button>
          ))}
        </div>
        <label className="dlv__choice">
          Tone
          <select className="dlv__select" value={tone} onChange={(event) => setTone(event.target.value)} data-testid="surface-tone">
            <option value="">none</option>
            {tones.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="dlv__choice">
          Size
          <select className="dlv__select" value={size} onChange={(event) => setSize(event.target.value)} data-testid="surface-size">
            <option value="">none</option>
            {sizes.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <div className="dlv__stage">
        <SurfaceBox role={role} tone={tone} size={size} className="srf__specimen" data-testid="surface-specimen">{`.card { ${directive}; }`}</SurfaceBox>
      </div>
      {tone && CANVAS_TONES.includes(tone) && role !== 'contained' && (
        <p className="dlv__warn" data-testid="surface-canvas-tone">
          <code>{tone}</code> is a canvas color: as a tone it reads on <code>contained</code> only. On <code>{role}</code> its main
          is drawn on the page it is the color of.
        </p>
      )}
      <div className="doc-section__table-wrap">
        <table className="dlv__table srf__table" data-testid="surface-declarations">
          <caption>
            What <code>{directive}</code> writes{width !== null && <>, and the theme’s stylesheet at {width}px</>}
          </caption>
          <thead>
            <tr><th>Declaration</th><th>Decided by</th><th>Its variable in the theme’s stylesheet</th></tr>
          </thead>
          <tbody>
            {Object.entries(final).map(([property, value]) => {
              const from = decidedBy(property, role, tone, size, plain, toned, final, tokens)
              const name = /^var\((--uxdsl__surface__[\w-]+)\)$/.exec(value)?.[1]
              return (
                <tr key={property} data-testid={`surface-declaration-${property}`} data-decided={from.by} className={from.by === 'role' ? undefined : 'is-active'}>
                  <td><code>{property}: {value}</code></td>
                  <td>
                    <code>{from.names}</code>
                    <span className="dlv__note">{from.note}</span>
                  </td>
                  <td>
                    {name && name in sheet
                      ? <code>{sheet[name]}</code>
                      : <span className="dlv__note">none: the declaration names the token itself</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** The Surfaces of the page in the theme's stylesheet: what `applyTheme` replaces. */
export function SurfaceSheet() {
  const { theme } = useSurfaces()
  const css = useMemo(() => {
    try {
      return generateSurfaceCss(theme || {})
    } catch {
      return ''
    }
  }, [theme])
  return <FamilySheet css={css} testId="surface-sheet">The Surfaces of this page in the theme’s stylesheet</FamilySheet>
}
