'use client'

import { useMemo } from 'react'
import { useTheme } from './ThemeContext'
import { ColorFill } from './ColorCollection'
import { colorRows } from '../lib/palette-editing'
import { colorConsumers, colorValue } from '../lib/color-editing'

// The live pieces of /docs/colors. Each reads the color collection of the theme the page is
// running (ThemeContext, the one the Colors part of the theme handler at the top of the page
// edits). So a shade edited there moves every value here; nothing is typed by hand. A swatch
// is ColorFill, what `background: color(key)` compiles to. The marks shared with the other
// token pages (dlv__*) are DocLive.uxdsl.

type Row = { family: string; swatches: Array<{ key: string; label: string }> }
type Follower = { role: string; via: string | null }
type Found = { light: Follower[]; dark: Follower[]; other: Record<string, string[]> }

/** A color of the page now, for a sentence: `<ColorNow token="purple.700" />` reads its value next to a dot of it. */
export function ColorNow({ token }: { token: string }) {
  const { activeThemeData } = useTheme()
  return (
    <strong className="dlv__now">
      <ColorFill colorKey={token} className="cld__dot" aria-hidden="true" /> {colorValue(activeThemeData?.colors, token) ?? ''}
    </strong>
  )
}

/** The roles that name a shade themselves, in one mode (not the ones that follow through a link). */
const direct = (list: Follower[]) => list.filter((item) => item.via === null).map((item) => item.role)

/** `primary.main`, `primary.main in dark` or `secondary.light in both modes`, light first. */
const inModes = ({ light, dark }: { light: string[]; dark: string[] }) => [
  ...light.map((role) => (dark.includes(role) ? `${role} in both modes` : role)),
  ...dark.filter((role) => !light.includes(role)).map((role) => `${role} in dark`),
]

/**
 * The collection: every family of the page, its shades, and the Palette roles that name one
 * of them, in light and in dark mode (the same search as the Colors editor's list,
 * colorConsumers). A family no role names is only a color until one does.
 */
export function ColorFamilies() {
  const { activeThemeData } = useTheme()
  const rows: Row[] = useMemo(() => colorRows(activeThemeData?.colors), [activeThemeData])
  const used = useMemo(
    () => Object.fromEntries(rows.flatMap((row) => row.swatches).map(({ key }) => {
      const found = colorConsumers(activeThemeData, key) as Found
      return [key, { light: direct(found.light), dark: direct(found.dark) }]
    })),
    [activeThemeData, rows],
  )
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table cld__families">
        <caption>The colors of this page, and the roles that draw from each</caption>
        <thead>
          <tr><th>Family</th><th>Shades</th><th>Roles that name one</th></tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const named = row.swatches.filter(({ key }) => used[key].light.length + used[key].dark.length > 0)
            return (
              <tr key={row.family} data-testid={`color-family-${row.family}`}>
                <td>{row.family === 'named' ? 'single names' : <code>{row.family}</code>}</td>
                <td>
                  <span className="cld__shades">
                    {row.swatches.map(({ key }) => <ColorFill key={key} colorKey={key} className="cld__chip" title={`color(${key})`} aria-hidden="true" />)}
                  </span>
                  <span className="dlv__note">{row.swatches.map(({ label }) => label).join(' · ')}</span>
                </td>
                <td>
                  {named.length === 0 && <span className="dlv__from">no role names it</span>}
                  {named.map(({ key }) => (
                    <span key={key} className="cld__line">
                      <ColorFill colorKey={key} className="cld__dot" aria-hidden="true" />
                      <code>color({key})</code>
                      <span className="dlv__from">{inModes(used[key]).join(', ')}</span>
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
 * A color with an alpha: three scrims of `color(black, …)` over the same text, written in
 * ColorLive.uxdsl, so each is the declaration under it.
 */
export function ColorScrims() {
  return (
    <ul className="cld__scrims" aria-label="color(black) at three alphas">
      {['25', '50', '75'].map((alpha) => (
        <li key={alpha} className="cld__scrim-case">
          <span className="cld__under">
            Under the scrim
            <span className={`cld__scrim cld__scrim--${alpha}`} aria-hidden="true" />
          </span>
          <code>background: color(black, 0.{alpha});</code>
        </li>
      ))}
    </ul>
  )
}
