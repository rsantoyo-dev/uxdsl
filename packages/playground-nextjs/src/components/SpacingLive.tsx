'use client'

import { useMemo } from 'react'
import { responsiveEntries } from 'uxdsl/language'
import { useTheme } from './ThemeContext'
import { useBreakpoints } from './BreakpointsProvider'
import { densityKeys, lengthPx } from '../lib/density-editing'
import { consumerReference, FAMILY_LABELS, spacingConsumers } from '../lib/spacing-editing'

// The live pieces of /docs/spacing. Each reads the spacing scale of the theme the page is
// running (ThemeContext, the one the Spacing part of the theme handler at the top of the page
// edits). So a size edited there moves every value here; nothing is typed by hand. The marks
// they share with the other token pages (dlv__*) are DocLive.uxdsl.

type Sizes = Record<string, string>
type Consumers = Record<string, Array<{ path: string; breakpoints: string[] }>>

function useSpacing() {
  const { activeThemeData } = useTheme()
  const { breakpoints } = useBreakpoints()
  const spacing: Sizes = useMemo(() => activeThemeData?.spacing || {}, [activeThemeData])
  return { theme: activeThemeData, spacing, breakpoints }
}

/** `12px`, when the value is a length the page can convert and is not already written in px. */
const inPx = (value: string, spacing: Sizes) => {
  const px = lengthPx(value, spacing)
  return px === null || value === `${px}px` || px === 0 ? null : `${px}px`
}

/** A size of the scale on the page now, for a sentence: `<SpaceNow token="4" />` reads "0.75rem (12px)". */
export function SpaceNow({ token }: { token: string }) {
  const { spacing } = useSpacing()
  const value = spacing[token] ?? ''
  const px = inPx(value, spacing)
  return <strong className="dlv__now">{value}{px && <> ({px})</>}</strong>
}

/**
 * The scale: every size of the page, its value, and everything in the theme that is built
 * from it (a density, a radius, a border, a text role, a role's field), found by the same
 * search as the Spacing editor's list (spacingConsumers).
 */
export function SpacingScale() {
  const { theme, spacing, breakpoints } = useSpacing()
  const keys = useMemo(() => densityKeys(spacing), [spacing])
  const consumers = useMemo(
    () => Object.fromEntries(keys.map((key) => [key, spacingConsumers(theme, key, breakpoints, responsiveEntries) as Consumers])),
    [theme, keys, breakpoints],
  )
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table spd__scale">
        <caption>The sizes of this page, and what the theme builds from each</caption>
        <thead>
          <tr><th>Token</th><th>Value</th><th>At a 16px root</th><th>Built from it</th></tr>
        </thead>
        <tbody>
          {keys.map((key) => {
            const families = Object.entries(consumers[key])
            return (
              <tr key={key} data-testid={`spacing-scale-${key}`}>
                <td><code>space({key})</code></td>
                <td><code>{spacing[key]}</code></td>
                <td>{inPx(spacing[key], spacing) ?? '—'}</td>
                <td>
                  {families.length === 0 && <span className="dlv__from">nothing in the theme names it</span>}
                  {families.map(([family, list]) => (
                    <span key={family} className="spd__family">
                      <span className="spd__family-name">{(FAMILY_LABELS as Record<string, string>)[family] ?? family}</span>{' '}
                      {list.map((item, index) => (
                        <span key={item.path}>
                          {index > 0 && ', '}
                          <code>{consumerReference(family, item.path)}</code>
                        </span>
                      ))}
                    </span>
                  ))}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Sizes that should not step: three icons, each a square of one size of the scale, drawn by
 * the token itself (SpacingLive.uxdsl). They follow the theme and ignore the window.
 */
export function SpacingStable() {
  const { spacing } = useSpacing()
  return (
    <ul className="spd__stable" aria-label="Sizes that stay the same at every width">
      {['5', '6', '8'].map((key) => (
        <li key={key} className="spd__stable-item">
          <span className={`spd__icon spd__icon--${key}`} aria-hidden="true" />
          <code>width: space({key});</code>
          <span className="dlv__from">{spacing[key]} at every width</span>
        </li>
      ))}
    </ul>
  )
}
