'use client'

import { useMemo, useState, type CSSProperties, type HTMLAttributes } from 'react'
import { resolveResponsiveValue, responsiveEntries } from 'uxdsl/language'
import { inspectTypographyTheme, resolveTypographyRole, TYPOGRAPHY_CSS_PROPERTIES } from 'uxdsl/engine'
import { useTheme } from './ThemeContext'
import { useBreakpoints } from './BreakpointsProvider'
import { Length, lengthOf, listed, type Sizes } from './DocLive'
import { activeBreakpoint, sortedBreakpoints, useWindowWidth } from './useWindowWidth'
import { fieldsOf, fontUsers, googleEntry, roleOrder } from '../lib/typography-editing'

// The live pieces of /docs/typography. Each reads the text roles and the fonts of the theme
// the page is running (ThemeContext, the one the Typography part of the theme handler at the
// top of the page edits) and the page's breakpoints, and asks the engine what a role is made
// of and what a field is at a width. So a role or a font edited there, or a window resized,
// moves every value here; nothing is typed by hand. The marks they share with the other token
// pages (dlv__*) are DocLive.uxdsl.

type Role = Record<string, string>
type Details = Record<string, Role>
type Fonts = { families?: Record<string, string>; google?: string[] }
type Field = { field: string; value: string; own: boolean }
type CssField = keyof typeof TYPOGRAPHY_CSS_PROPERTIES

/** The theme's text roles, fonts and sizes, the page's breakpoints and where the reader's window is. */
function useTypography() {
  const { activeThemeData } = useTheme()
  const { breakpoints } = useBreakpoints()
  const details: Details = useMemo(() => activeThemeData?.typography_details || {}, [activeThemeData])
  const fonts: Fonts = useMemo(() => activeThemeData?.fonts || {}, [activeThemeData])
  const spacing: Sizes = useMemo(() => activeThemeData?.spacing || {}, [activeThemeData])
  const width = useWindowWidth()
  // Before the page is in a browser there is no window: the base breakpoint stands in.
  const active = activeBreakpoint(breakpoints, width ?? 0)
  return { theme: activeThemeData, details, fonts, spacing, breakpoints, names: sortedBreakpoints(breakpoints), width, active }
}

/** The custom property one field of one role compiles to. */
const variable = (role: string, field: string) => `--uxdsl__typography__${role}-${TYPOGRAPHY_CSS_PROPERTIES[field as CssField] ?? field}`

/**
 * What `@ds-typo(role)` writes, as a style: one declaration per field the role has (its own
 * over `default`'s, asked to the engine), each naming the role's own custom property.
 */
function typoStyle(details: Details, role: string): CSSProperties {
  const fields = resolveTypographyRole(details, role) || {}
  return Object.fromEntries(Object.keys(fields).map((field) => [field, `var(${variable(role, field)})`]))
}

/**
 * A text in a role of the active theme. The roles are the theme's, one added in the JSON part
 * included, so the sample of a role on a page that lists them all cannot be a class written
 * ahead of time: it carries the declarations the directive would.
 */
export function TypeSample({ role, ...rest }: { role: string } & HTMLAttributes<HTMLSpanElement>) {
  const { activeThemeData } = useTheme()
  return <span {...rest} style={typoStyle(activeThemeData?.typography_details || {}, role)} />
}

/**
 * What a field of a role is at the reader's window, for a sentence: `<TypeNow role="h1" />`
 * reads "space(9), 3.125rem" on a window between lg and xl.
 */
export function TypeNow({ role, field = 'fontSize' }: { role: string; field?: string }) {
  const { details, spacing, breakpoints, active } = useTypography()
  const written = (resolveTypographyRole(details, role) as Role | null)?.[field] ?? ''
  const value = resolveResponsiveValue(written, active, breakpoints)
  const { css } = lengthOf(value, spacing)
  return (
    <strong className="dlv__now">
      <code>{value}</code>{css && <>, {css}</>}
    </strong>
  )
}

/**
 * The scale: every text role of the page, what it looks like, and its font size from each
 * breakpoint up. The column the reader's window is in is marked; a cell whose breakpoint the
 * role does not name keeps the size before it, and is dimmed.
 */
export function TypeScale() {
  const { details, spacing, breakpoints, names, width, active } = useTypography()
  const roles: string[] = useMemo(() => roleOrder(details), [details])
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table tyd__scale">
        <caption>
          The text roles of this page and their font size{width !== null && <>. Your window is {width}px wide, so it reads the <code>{active}</code> column</>}
        </caption>
        <thead>
          <tr>
            <th>Role</th>
            <th>Looks like</th>
            {names.map((name) => (
              <th key={name} className={width !== null && name === active ? 'is-active' : undefined}>
                <code>{name}</code> <span className="dlv__from">{breakpoints[name]}px</span>
                {width !== null && name === active && <span className="dlv__tag">your window</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {roles.map((role) => {
            const size = (resolveTypographyRole(details, role) as Role | null)?.fontSize ?? ''
            const written = responsiveEntries(size, breakpoints)
            return (
              <tr key={role} data-testid={`type-scale-${role}`}>
                <td><code>{role}</code></td>
                <td><TypeSample role={role} className="tyd__sample">Aa</TypeSample></td>
                {names.map((name) => {
                  const value = size ? resolveResponsiveValue(size, name, breakpoints) : ''
                  const kept = !(name in written)
                  return (
                    <td key={name} className={`${width !== null && name === active ? 'is-active' : ''}${kept ? ' is-kept' : ''}`.trim() || undefined}>
                      {value ? <><code>{value}</code><Length value={value} spacing={spacing} /></> : <span className="dlv__note">inherited</span>}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/**
 * One role, field by field: what `default` writes, what the role writes over it, and what the
 * field is at the reader's window. Under the table, the role's font size as the theme's
 * stylesheet has it at this width, asked to the engine's own inspection.
 */
export function TypeFields({ defaultRole = 'h1' }: { defaultRole?: string }) {
  const { theme, details, spacing, breakpoints, width, active } = useTypography()
  const roles: string[] = useMemo(() => roleOrder(details), [details])
  const [picked, setPicked] = useState(defaultRole)
  // A role the theme no longer has (the visitor's own theme was reset) gives way to the first.
  const role = roles.includes(picked) ? picked : roles[0] ?? picked
  const fields: Field[] = useMemo(() => fieldsOf(details, role), [details, role])
  const base: Role = details.default || {}
  const isDefault = role === 'default'
  const css = useMemo(() => inspectTypographyTheme(theme || {}, width ?? 0), [theme, width])
  const size = variable(role, 'fontSize')
  return (
    <div className="tyd__fields">
      <div className="dlv__picks" role="group" aria-label="Text role">
        {roles.map((name) => (
          <button key={name} type="button" className="dlv__pick" aria-pressed={name === role} onClick={() => setPicked(name)}>
            {name}
          </button>
        ))}
      </div>
      <p className="tyd__specimen"><TypeSample role={role}>The quick brown fox jumps over the lazy dog</TypeSample></p>
      <div className="doc-section__table-wrap">
        <table className="dlv__table tyd__table" data-testid="type-fields">
          <caption>
            What <code>@ds-typo({role})</code> writes{width !== null && <>, and what each field is in your window (<code>{active}</code>)</>}
          </caption>
          <thead>
            <tr>
              <th>Field</th>
              <th><code>default</code></th>
              {!isDefault && <th><code>{role}</code></th>}
              <th className="is-active">Now</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((item) => {
              const value = resolveResponsiveValue(item.value, active, breakpoints)
              return (
                <tr key={item.field} data-testid={`type-field-${item.field}`}>
                  <td><code>{item.field}</code></td>
                  {/* default's value, dimmed when the role writes its own over it. */}
                  <td className={item.own && !isDefault ? 'is-kept' : undefined}>
                    {item.field in base ? <code>{base[item.field]}</code> : <span className="dlv__note">not written</span>}
                  </td>
                  {!isDefault && <td>{item.own ? <code>{item.value}</code> : <span className="dlv__note">takes default’s</span>}</td>}
                  <td className="is-active">
                    <code>{value}</code>
                    <Length value={value} spacing={spacing} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {size in css && (
        <span className="dlv__note">
          In the theme’s stylesheet{width !== null && <> at {width}px</>}: <code>{size}: {css[size]}</code>
        </span>
      )}
    </div>
  )
}

/**
 * The fonts: every family of the page, the custom property it is, the `fonts.google` entry
 * that loads it and the roles it is the font of (fontUsers, the same reading as the test).
 */
export function TypeFonts() {
  const { details, fonts } = useTypography()
  const families = useMemo(() => fonts.families || {}, [fonts])
  const users: Record<string, string[]> = useMemo(() => fontUsers(details, families), [details, families])
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table tyd__fonts">
        <caption>The font families of this page, and the roles each is the font of</caption>
        <thead>
          <tr><th>Family</th><th>Looks like</th><th>Written</th><th>Loaded by</th><th>Roles</th></tr>
        </thead>
        <tbody>
          {Object.entries(families).map(([name, stack]) => {
            const entry: string | null = googleEntry(fonts, name)
            return (
              <tr key={name} data-testid={`type-font-${name}`}>
                <td>
                  <code>{name}</code>
                  <span className="dlv__note"><code>--uxdsl__font__{name}</code></span>
                </td>
                {/* The family itself, through its custom property: a font chosen above shows here. */}
                <td><span className="tyd__font" style={{ fontFamily: `var(--uxdsl__font__${name})` }}>Aa Gg 123</span></td>
                <td><code>{stack}</code></td>
                <td>{entry ? <code>{entry}</code> : <span className="dlv__note">no <code>fonts.google</code> entry</span>}</td>
                <td>{users[name]?.length ? listed(users[name]) : <span className="dlv__note">no role names it</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
