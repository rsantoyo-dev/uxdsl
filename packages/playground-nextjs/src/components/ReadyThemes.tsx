'use client'

import { Palette } from 'lucide-react'
import { useTheme, type NamedTheme } from './ThemeContext'
import { READY_THEMES } from '../lib/ready-themes'

/**
 * The ready-made themes of the demo (src/lib/ready-themes.js): themes the site's configuration
 * already holds, one click each. The site itself has two themes, Default and the visitor's
 * own; a ready-made one is put on the page as a step of the own theme, so it can be changed
 * from there, and Back returns to what was on the page before it. The home page shows them
 * under "Name a theme"; the Live theme handler next to the theme's steps.
 */
export default function ReadyThemes({ note = true }: { note?: boolean }) {
  const { currentTheme, customThemeOrigin, applyReadyTheme } = useTheme()

  return (
    <div className="rdy" role="group" aria-label="Ready-made themes">
      <span className="rdy__title">
        <Palette size={14} className="rdy__icon" aria-hidden="true" />
        Ready-made themes
      </span>
      {READY_THEMES.map(({ name, label }) => {
        const on = currentTheme === 'custom' && customThemeOrigin === name
        return (
          <button
            key={name}
            type="button"
            className="rdy__theme"
            aria-pressed={on}
            title={`${label}: a theme of this site's configuration, as a start for your own`}
            data-ready-theme={name}
            onClick={() => applyReadyTheme(name as NamedTheme)}
          >
            <span className={`rdy__swatch rdy__swatch--${name}`} aria-hidden="true" />
            {label}
          </button>
        )
      })}
      {note && <span className="rdy__note">One click puts it on the whole site as your own theme. Then change anything.</span>}
    </div>
  )
}
