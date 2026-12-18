'use client'

import { useMemo, type HTMLAttributes } from 'react'
import { resolveResponsiveValue, responsiveEntries } from 'uxdsl/language'
import { getEdgeTokens, inspectEdgeTheme, RADIUS_KEYWORDS, tokenValueToCss } from 'uxdsl/engine'
import { useTheme } from './ThemeContext'
import { useBreakpoints } from './BreakpointsProvider'
import { Length, lengthOf, listed, NamedBy, type Sizes } from './DocLive'
import { activeBreakpoint, sortedBreakpoints, stepsOf, useWindowWidth } from './useWindowWidth'
import { edgeConsumers, edgeKeys, KINDS, parseBorder } from '../lib/edge-editing'
import { withBreakpoints } from '../lib/breakpoint-preview'

// The live pieces of /docs/borders. Each reads the Border and Radius tokens of the theme the
// page is running (ThemeContext, the one the Borders & radii part of the theme handler at the
// top of the page edits) and the page's breakpoints, and asks the engine what a token is at a
// width. So a token edited there, or a window resized, moves every value here; nothing is
// typed by hand. The marks they share with the other token pages (dlv__*) are DocLive.uxdsl.

type Kind = 'borders' | 'radii'
type Tokens = Record<Kind, Sizes>

// The CSS property a token of each family is the value of.
const PROPERTY = { borders: 'border', radii: 'borderRadius' } as const

/** The theme's edge tokens and sizes, the page's breakpoints and where the reader's window is. */
function useEdges() {
  const { activeThemeData } = useTheme()
  const { breakpoints } = useBreakpoints()
  const tokens = useMemo(() => getEdgeTokens(activeThemeData) as Tokens, [activeThemeData])
  const spacing: Sizes = useMemo(() => activeThemeData?.spacing || {}, [activeThemeData])
  // The theme as the page uses it, for the engine's own inspection.
  const theme = useMemo(() => withBreakpoints(activeThemeData, breakpoints), [activeThemeData, breakpoints])
  const width = useWindowWidth()
  // Before the page is in a browser there is no window: the base breakpoint stands in.
  const active = activeBreakpoint(breakpoints, width ?? 0)
  return { theme, tokens, spacing, breakpoints, names: sortedBreakpoints(breakpoints), width, active }
}

/**
 * A box with a Border or a Radius token of the active theme. The tokens are the theme's, one
 * added in the JSON part included, so the box of a token on a page that lists them all cannot
 * be a class written ahead of time: it carries the declaration a stylesheet would, with the
 * custom property the engine names for it.
 */
export function EdgeBox({ kind, token, ...rest }: { kind: Kind; token: string } & HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} style={{ [PROPERTY[kind]]: tokenValueToCss(`${KINDS[kind].fn}(${token})`) }} />
}

/**
 * What a radius is at the reader's window, for a sentence: `<RadiusNow token="2" />` reads
 * "space(3), 0.5rem" on a window from lg up.
 */
export function RadiusNow({ token }: { token: string }) {
  const { tokens, spacing, breakpoints, active } = useEdges()
  const value = resolveResponsiveValue(tokens.radii[token] ?? '', active, breakpoints)
  const { css } = lengthOf(value, spacing)
  return (
    <strong className="dlv__now">
      <code>{value}</code>{css && <>, {css}</>}
    </strong>
  )
}

/**
 * The corners: every Radius token of the page, what it looks like, and its value from each
 * breakpoint up. The column the reader's window is in is marked; a cell whose breakpoint the
 * token does not name keeps the value before it, and is dimmed. The two built-in shapes close
 * the table: they are the language's, the same at every width.
 */
export function RadiusScale() {
  const { tokens, spacing, breakpoints, names, width, active } = useEdges()
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table edd__scale">
        <caption>
          The corners of this page{width !== null && <>. Your window is {width}px wide, so it reads the <code>{active}</code> column</>}
        </caption>
        <thead>
          <tr>
            <th>Token</th>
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
          {edgeKeys(tokens.radii).map((key: string) => {
            const written = responsiveEntries(tokens.radii[key], breakpoints)
            return (
              <tr key={key} data-testid={`radius-scale-${key}`}>
                <td><code>radius({key})</code></td>
                <td><EdgeBox kind="radii" token={key} className="edd__corner" /></td>
                {names.map((name) => {
                  const value = resolveResponsiveValue(tokens.radii[key], name, breakpoints)
                  const kept = !(name in written)
                  return (
                    <td key={name} className={`${width !== null && name === active ? 'is-active' : ''}${kept ? ' is-kept' : ''}`.trim() || undefined}>
                      <code>{value}</code>
                      <Length value={value} spacing={spacing} />
                    </td>
                  )
                })}
              </tr>
            )
          })}
          {Object.entries(RADIUS_KEYWORDS).map(([key, value]) => (
            <tr key={key} data-testid={`radius-scale-${key}`}>
              <td>
                <code>radius({key})</code>
                <span className="dlv__note">built in</span>
              </td>
              <td><EdgeBox kind="radii" token={key} className={`edd__corner edd__corner--${key}`} /></td>
              <td colSpan={names.length}>
                <code>{value}</code>
                <span className="dlv__note">at every width, in every theme</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * The edges: every Border token of the page as it is at the reader's window, split into its
 * width, its style and its color, with the theme values that name it. A value that is not
 * those three words (`none`, say) is shown as written.
 */
export function BorderScale() {
  const { theme, tokens, spacing, breakpoints, width, active } = useEdges()
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table edd__borders">
        <caption>
          The edges of this page{width !== null && <>, as they are in your window (<code>{active}</code>)</>}
        </caption>
        <thead>
          <tr><th>Token</th><th>Looks like</th><th>Width</th><th>Style</th><th>Color</th><th>Named in the theme by</th></tr>
        </thead>
        <tbody>
          {edgeKeys(tokens.borders).map((key: string) => {
            const definition = tokens.borders[key]
            const value = resolveResponsiveValue(definition, active, breakpoints)
            const parts = parseBorder(value)
            const steps = stepsOf(definition, breakpoints)
            return (
              <tr key={key} data-testid={`border-scale-${key}`}>
                <td>
                  <code>border({key})</code>
                  {steps.length > 0 && <span className="dlv__note">changes at {listed(steps)}</span>}
                </td>
                <td><EdgeBox kind="borders" token={key} className="edd__edge" /></td>
                {parts ? (
                  <>
                    <td><code>{parts.width}</code><Length value={parts.width} spacing={spacing} /></td>
                    <td><code>{parts.style}</code></td>
                    <td><code>{parts.color}</code></td>
                  </>
                ) : (
                  <td colSpan={3}>
                    <code>{value}</code>
                    {value.trim().toLowerCase() === 'none' && <span className="dlv__note">no edge</span>}
                  </td>
                )}
                <td className="edd__named"><NamedBy paths={edgeConsumers(theme, 'borders', key)} /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/**
 * One token as the theme's stylesheet has it at the reader's window, asked to the engine's
 * own inspection: `--uxdsl__radius__2: var(--uxdsl__space__3)`.
 */
export function EdgeInCss({ kind, token }: { kind: Kind; token: string }) {
  const { theme, width } = useEdges()
  const css = useMemo(() => inspectEdgeTheme(theme || {}, width ?? 0), [theme, width])
  const name = `--uxdsl__${KINDS[kind].fn}__${token}`
  if (!(name in css)) return null
  return (
    <span className="dlv__note" data-testid={`edge-css-${kind}-${token}`}>
      In this page’s stylesheet{width !== null && <> at {width}px</>}: <code>{name}: {css[name]}</code>
    </span>
  )
}

/** Where the theme of the page names a token: `<EdgeNamedBy kind="radii" token="2" />`. */
export function EdgeNamedBy({ kind, token }: { kind: Kind; token: string }) {
  const { theme } = useEdges()
  const paths: string[] = useMemo(() => edgeConsumers(theme, kind, token), [theme, kind, token])
  return <span data-testid={`edge-named-${kind}-${token}`}><NamedBy paths={paths} /></span>
}

const CASES: { name: string; code: string[]; note: string }[] = [
  { name: 'shared', code: ['border: border(1);', 'border-radius: radius(2);'], note: 'The shared edge and corner.' },
  { name: 'draft', code: ['border: border(1);', 'border-style: dashed;', 'border-color: palette(primary.main);', 'border-radius: radius(2);'], note: 'Two longhands after the token: its width still follows the theme.' },
  { name: 'tab', code: ['border-bottom: border(2);', 'border-radius: radius(2) radius(2) 0 0;'], note: 'One side, and two corners of four.' },
  { name: 'pill', code: ['border: border(1);', 'border-radius: radius(pill);'], note: 'A built-in shape.' },
]

/**
 * The same box four ways: the shared tokens, one exception written after them, one side
 * only, and a built-in shape. Each box is drawn by the declarations under it (EdgeLive.uxdsl),
 * so it follows the theme's border(1), border(2) and radius(2).
 */
export function EdgeCases() {
  return (
    <div className="edd__cases">
      {CASES.map(({ name, code, note }) => (
        <figure key={name} className="edd__case" data-testid={`edge-case-${name}`}>
          <div className={`edd__card edd__card--${name}`}>Content</div>
          <figcaption className="edd__caption">
            {code.map((line) => <code key={line} className="edd__line">{line}</code>)}
            <span className="dlv__note">{note}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
