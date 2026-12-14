'use client'

import { useMemo } from 'react'
import { getToneFamilies } from 'uxdsl/language'
import { useTheme } from './ThemeContext'
import { contrastRatio, groupRoles, isInherited, paletteFor, roleGroups } from '../lib/palette-editing'
import { colorAt, paletteVariables } from '../lib/palette-colors'

// The live pieces of /docs/palette. Each reads the Palette of the theme the page is running
// (ThemeContext, the one the Palette part of the theme handler at the top of the page edits)
// and the mode the page is in. So a role recolored there, or the page switched to dark, moves
// every value here; nothing is typed by hand. A swatch is a class PaletteFamilyEditor.uxdsl
// writes for every role of the base theme (.pfe-fill--primary-main is
// `background: palette(primary.main)`), so it is the token itself. The marks shared with the
// other token pages (dlv__*) are DocLive.uxdsl.

type Mode = 'light' | 'dark'
type Palette = Record<string, Record<string, string>>
type Group = { label: string; roles: Array<{ family: string; keys: string[] }> }

const MODES: Mode[] = ['light', 'dark']
const fill = (key: string) => `pfe-fill--${key.replace('.', '-')}`
const ink = (key: string) => `pfe-ink--${key.replace('.', '-')}`
const variantOf = (key: string) => key.slice(key.indexOf('.') + 1)
// The colors of the page itself: as a tone they only make sense filled (contained).
const CANVAS = new Set(['surface', 'light', 'dark'])

/** The theme's Palette in both modes, and the mode the page is showing. */
function usePalette() {
  const { activeThemeData, isDark, toggleDarkMode } = useTheme()
  const mode: Mode = isDark ? 'dark' : 'light'
  const palettes = useMemo(
    () => ({ light: paletteFor(activeThemeData, 'light') as Palette, dark: paletteFor(activeThemeData, 'dark') as Palette }),
    [activeThemeData],
  )
  return { theme: activeThemeData, mode, palettes, toggleDarkMode }
}

/** The mode the page is in, for a sentence: "light" or "dark". */
export function PaletteMode() {
  const { mode } = usePalette()
  return <strong className="dlv__now">{mode}</strong>
}

/**
 * What a role is written as in the page's mode, with its color, for a sentence:
 * `<PaletteNow role="primary.main" />` reads "color(purple.700)" next to a dot of that color.
 */
export function PaletteNow({ role }: { role: string }) {
  const { mode, palettes } = usePalette()
  const [family, variant] = role.split('.')
  return (
    <strong className="dlv__now">
      <span className={`pld__dot ${fill(role)}`} aria-hidden="true" /> <code>{palettes[mode]?.[family]?.[variant] ?? ''}</code>
    </strong>
  )
}

/**
 * The roles: every family of the Palette, with what each of its variants is written as in
 * light and in dark mode. The column of the mode the page is in is marked and carries the
 * swatches; a dark value the theme does not write keeps the light one, and is dimmed.
 */
export function PaletteRoles() {
  const { theme, mode, palettes } = usePalette()
  const groups: Group[] = useMemo(() => groupRoles(roleGroups(theme?.palette)), [theme])
  // What a directive accepts as its color, asked to the engine: a family with main, dark and contrast.
  const tones = useMemo(() => new Set(getToneFamilies(theme?.palette || {})), [theme])
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table pld__roles">
        <caption>The roles of this page. It is in {mode} mode, so the swatches are that column’s</caption>
        <thead>
          <tr>
            <th>Role</th>
            {MODES.map((m) => (
              <th key={m} className={m === mode ? 'is-active' : undefined}>
                {m === 'light' ? 'Light mode' : 'Dark mode'}
                {m === mode && <span className="dlv__tag">showing now</span>}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.label}>
            <tr className="pld__group"><th colSpan={3} scope="rowgroup">{group.label}</th></tr>
            {group.roles.map((role) => (
              <tr key={role.family} data-testid={`palette-role-${role.family}`}>
                <td>
                  <code>{role.family}</code>
                  {tones.has(role.family) && <span className="dlv__note">{CANVAS.has(role.family) ? 'a tone, on contained' : 'a tone'}</span>}
                </td>
                {MODES.map((m) => (
                  <td key={m} className={m === mode ? 'is-active' : undefined}>
                    {role.keys.map((key) => {
                      const variant = variantOf(key)
                      const kept = m === 'dark' && isInherited(theme, role.family, variant)
                      return (
                        <span key={key} className={`pld__line${kept ? ' is-kept' : ''}`}>
                          {m === mode && <span className={`pld__dot ${fill(key)}`} aria-hidden="true" />}
                          <code>{variant}</code>
                          <span className="dlv__from">{palettes[m]?.[role.family]?.[variant] ?? ''}{kept && ' · light kept'}</span>
                        </span>
                      )
                    })}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}

/** The WCAG ratio AA asks of body text. */
const AA = 4.5

/**
 * The pair every tone is used as: `main` behind, `contrast` in front. One sample per tone of
 * the Palette, drawn by the two tokens, with the contrast ratio the theme gives that pair in
 * the page's mode (the engine resolves both colors; the ratio is WCAG 2's).
 */
export function PalettePairs() {
  const { theme, mode } = usePalette()
  const pairs = useMemo(() => {
    const variables = theme ? paletteVariables(theme, mode === 'dark') : {}
    return getToneFamilies(theme?.palette || {}).map((family) => {
      const back = colorAt(variables, `${family}.main`)
      const front = colorAt(variables, `${family}.contrast`)
      return { family, ratio: back && front ? contrastRatio([back.r, back.g, back.b], [front.r, front.g, front.b]) : null }
    })
  }, [theme, mode])
  return (
    <ul className="pld__pairs" aria-label={`Each tone's main with its contrast, in ${mode} mode`}>
      {pairs.map(({ family, ratio }) => (
        <li key={family} className="pld__pair" data-testid={`palette-pair-${family}`}>
          <span className={`pld__sample ${fill(`${family}.main`)} ${ink(`${family}.contrast`)}`}>{family}</span>
          <span className={ratio !== null && ratio < AA ? 'dlv__warn' : 'dlv__note'}>
            {ratio === null ? 'not a plain color' : `${ratio.toFixed(1)}:1${ratio < AA ? ', under 4.5' : ''}`}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Switches the page to the other mode, the way a theme switcher does: it sets data-theme. */
export function PaletteModeButton() {
  const { mode, toggleDarkMode } = usePalette()
  return (
    <p className="pld__switch">
      <button type="button" className="pld__button" onClick={toggleDarkMode}>
        Show this page in {mode === 'dark' ? 'light' : 'dark'} mode
      </button>
      <span className="pld__switch-note">It sets <code>data-theme=&quot;{mode === 'dark' ? 'light' : 'dark'}&quot;</code> on <code>&lt;html&gt;</code>; the components do not change.</span>
    </p>
  )
}
