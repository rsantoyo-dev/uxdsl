'use client'

import { useMemo } from 'react'
import { inspectResponsiveValue, resolveResponsiveValue, responsiveEntries } from 'uxdsl/language'
import { getDensityTokens, spacingValueToCss } from 'uxdsl/engine'
import { useTheme } from './ThemeContext'
import { useBreakpoints, type Breakpoints } from './BreakpointsProvider'
import { densityKeys, lengthPx, spaceKeyOf } from '../lib/density-editing'
import { activeBreakpoint, sortedBreakpoints, useWindowWidth } from './useWindowWidth'

// The live pieces of /docs/densities. Each reads the densities of the theme the page is
// running (ThemeContext, the one the Density part of the theme handler at the top of the page
// edits) and the page's breakpoints, and asks the engine what a density is at a width. So a
// density edited there, or a window resized, moves every value here; nothing is typed by hand.
// The marks they share with the other token pages (dlv__*) are DocLive.uxdsl.

type Sizes = Record<string, string>

/** The theme's densities and sizes, the page's breakpoints and where the reader's window is. */
function useDensities() {
  const { activeThemeData } = useTheme()
  const { breakpoints } = useBreakpoints()
  const tokens: Sizes = useMemo(() => getDensityTokens(activeThemeData), [activeThemeData])
  const spacing: Sizes = useMemo(() => activeThemeData?.spacing || {}, [activeThemeData])
  const width = useWindowWidth()
  // Before the page is in a browser there is no window: the base breakpoint stands in.
  const active = activeBreakpoint(breakpoints, width ?? 0)
  return { tokens, spacing, breakpoints, names: sortedBreakpoints(breakpoints), width, active }
}

/** A value a density resolves to, with the CSS length it is when it names a size of the scale. */
function length(value: string, spacing: Sizes) {
  const key = spaceKeyOf(value)
  const css = key === null ? null : spacing[key] ?? null
  const px = lengthPx(value, spacing)
  return { css, px }
}

/** `1rem · 16px`, or what there is of it. */
function Length({ value, spacing }: { value: string; spacing: Sizes }) {
  const { css, px } = length(value, spacing)
  // A length already written in px, or a plain zero, says it all by itself.
  const parts = [css, px === null || px === 0 || [css, value].includes(`${px}px`) ? null : `${px}px`].filter(Boolean)
  return parts.length > 0 ? <span className="dlv__note">{parts.join(' · ')}</span> : null
}

/** `md, lg and xl`. */
const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join(''))

/** The breakpoints, after the base, at which a definition says something. */
const stepsOf = (definition: string, breakpoints: Breakpoints) => {
  const written = responsiveEntries(definition, breakpoints)
  return sortedBreakpoints(breakpoints).filter((name) => breakpoints[name] > 0 && name in written)
}

/**
 * What a density is at the reader's window, for a sentence: `<DensityNow token="4" />` reads
 * "space(5), 1rem" on a window between md and xl.
 */
export function DensityNow({ token }: { token: string }) {
  const { tokens, spacing, breakpoints, active } = useDensities()
  const value = resolveResponsiveValue(tokens[token] ?? '', active, breakpoints)
  const { css } = length(value, spacing)
  return (
    <strong className="dlv__now">
      <code>{value}</code>{css && <>, {css}</>}
    </strong>
  )
}

/**
 * The scale: every density of the page, and what it is from each breakpoint up. The column the
 * reader's window is in is marked; a cell whose breakpoint the definition does not name keeps
 * the value before it, and is dimmed.
 */
export function DensityScale() {
  const { tokens, spacing, breakpoints, names, width, active } = useDensities()
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table dnd__scale">
        <caption>
          The densities of this page{width !== null && <>. Your window is {width}px wide, so it reads the <code>{active}</code> column</>}
        </caption>
        <thead>
          <tr>
            <th>Token</th>
            {names.map((name) => (
              <th key={name} className={width !== null && name === active ? 'is-active' : undefined}>
                <code>{name}</code> <span className="dlv__from">{breakpoints[name]}px</span>
                {width !== null && name === active && <span className="dlv__tag">your window</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {densityKeys(tokens).map((key) => {
            const written = responsiveEntries(tokens[key], breakpoints)
            return (
              <tr key={key} data-testid={`density-scale-${key}`}>
                <td><code>density({key})</code></td>
                {names.map((name) => {
                  const value = resolveResponsiveValue(tokens[key], name, breakpoints)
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
        </tbody>
      </table>
    </div>
  )
}

const COMPARED = '4'

/**
 * The same box twice: one with `padding: density(4)`, one with `padding: space(4)`. The tinted
 * band is the padding, drawn by the token itself (DensityLive.uxdsl), so the first follows the
 * window and the theme's density; under each, what the token is now.
 */
export function DensityCompare() {
  const { tokens, spacing, breakpoints, width, active } = useDensities()
  const definition = tokens[COMPARED] ?? ''
  const now = inspectResponsiveValue(definition, width ?? 0, breakpoints)
  const steps = stepsOf(definition, breakpoints)
  const stable = spacing[COMPARED] ?? ''
  const { css } = length(now.value, spacing)
  return (
    <div className="dnd__compare">
      <figure className="dnd__case" data-testid="density-compare-density">
        <div className="dnd__pad dnd__pad--density"><span className="dnd__content">Content</span></div>
        <figcaption className="dnd__caption">
          <code>padding: density({COMPARED});</code>
          <span className="dlv__note">
            <strong><code>{now.value}</code>{css && <>, {css}</>}</strong> at {width === null ? 'the base' : <>your window (<code>{active}</code>)</>}.{' '}
            {steps.length > 0 ? <>It changes at {listed(steps)}.</> : <>Its definition names no other breakpoint.</>}
          </span>
          {/* What the theme's stylesheet says at this width, written by the engine's own serializer. */}
          <span className="dlv__note">In the CSS: <code>--uxdsl__density__{COMPARED}: {spacingValueToCss(now.value)}</code></span>
        </figcaption>
      </figure>
      <figure className="dnd__case" data-testid="density-compare-space">
        <div className="dnd__pad dnd__pad--space"><span className="dnd__content">Content</span></div>
        <figcaption className="dnd__caption">
          <code>padding: space({COMPARED});</code>
          <span className="dlv__note"><strong>{stable}</strong> at every width.</span>
          <span className="dlv__note">In the CSS: <code>--uxdsl__space__{COMPARED}: {stable}</code></span>
        </figcaption>
      </figure>
    </div>
  )
}
