'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import PaletteFamilyEditor from './PaletteFamilyEditor'
import ColorsEditor from './ColorsEditor'
import BreakpointsEditor from './BreakpointsEditor'
import DensityEditor from './DensityEditor'
import SpacingEditor from './SpacingEditor'
import TypographyEditor from './TypographyEditor'
import EdgesEditor from './EdgesEditor'
import ShadowsEditor from './ShadowsEditor'
import SurfacesEditor from './SurfacesEditor'
import ControlsEditor from './ControlsEditor'
import ThemeShowcase from './ThemeShowcase'
import ThemeConfigJsonEditor from './ThemeConfigJsonEditor'
import ThemeDownload from './ThemeDownload'
import QuickLooks from './QuickLooks'
import ThemePart, { useThemeParts } from './ThemePart'
import { THEME_PARTS, type ThemePartId } from '../lib/theme-parts'

/**
 * The editors of every part (their order, names and anchors are src/lib/theme-parts.ts; what
 * each part says before them is ThemePart's PART_GUIDES). An editor ends with "Use it in your
 * project" (UsageExample): the selection written as a stylesheet and as the part of
 * uxdsl.theme.json that defines it.
 */
const EDITORS: Record<ThemePartId, ReactNode> = {
  palette: <PaletteFamilyEditor />,
  colors: <ColorsEditor />,
  breakpoints: <BreakpointsEditor />,
  // Two parts: Density is built from Spacing, so a size edited in Spacing shows in Density.
  density: <DensityEditor />,
  spacing: <SpacingEditor />,
  typography: <TypographyEditor />,
  edges: <EdgesEditor />,
  shadows: <ShadowsEditor />,
  surfaces: <SurfacesEditor />,
  controls: <ControlsEditor />,
  json: <ThemeConfigJsonEditor />,
}

const isPart = (id: string): id is ThemePartId => THEME_PARTS.some((part) => part.id === id)

/** The address names the open part, without adding a history entry (Back still leaves the page). */
function writeHash(id: ThemePartId | null) {
  window.history.replaceState(window.history.state, '', id ? `#${id}` : window.location.pathname + window.location.search)
}

/** Brings a part's header under the page's bars, unless the visitor asked for less motion. */
function scrollToPart(id: ThemePartId) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' })
}

/**
 * The Live theme handler. On top, ThemeShowcase is a dummy page that shows every change.
 * QuickLooks steps a whole family with − and +, or changes several in one click, and holds
 * the theme control (ThemeSwitch: Default or the visitor's own theme, every change a step of
 * it) and the ready-made themes. Right under it, every part of the theme is a row that opens
 * and closes (ThemePart): its header already follows a dial or a look before any is opened;
 * open, a row holds the part's editors. A documentation page can hold one of those rows on
 * its own (ThemePartHere, as the pages of the tokens do: /docs/palette, /docs/breakpoints, /docs/densities…).
 * ThemeDownload takes the result to a project as its uxdsl.theme.json. Everything reads and
 * writes the same active theme (ThemeContext → applyTheme), so a change in one place shows in
 * the others and on the page.
 *
 * Each part has an address (/docs/theme#surfaces opens Surfaces). Several can be open at
 * once, and an editor is loaded the first time its part opens, then kept.
 */
export default function LiveThemeHandler() {
  const { facts, changes } = useThemeParts()
  // A part that was opened is listed: true while it is open. Its editors stay once loaded.
  // The Palette starts open: it is the part that changes a page fastest.
  const [rows, setRows] = useState<Partial<Record<ThemePartId, boolean>>>({ palette: true })
  const anyOpen = Object.values(rows).some(Boolean)

  // #surfaces opens Surfaces, on arrival and whenever the address changes (the browser scrolls to it).
  useEffect(() => {
    const follow = () => {
      const id = window.location.hash.slice(1)
      if (isPart(id)) setRows((now) => (now[id] ? now : { ...now, [id]: true }))
    }
    follow()
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])

  const toggle = (id: ThemePartId) => {
    const open = !rows[id]
    setRows((now) => ({ ...now, [id]: open }))
    if (open) {
      writeHash(id)
      // A header low on the screen would open onto nothing: bring it up, once its panel is laid out.
      const top = document.getElementById(id)?.getBoundingClientRect().top ?? 0
      if (top > window.innerHeight * 0.4) requestAnimationFrame(() => scrollToPart(id))
    } else if (window.location.hash === `#${id}`) {
      writeHash(null)
    }
  }
  // From the end of a long panel: close it and go back to its header.
  const close = (id: ThemePartId) => {
    setRows((now) => ({ ...now, [id]: false }))
    if (window.location.hash === `#${id}`) writeHash(null)
    requestAnimationFrame(() => scrollToPart(id))
  }
  const closeAll = () => {
    setRows((now) => Object.fromEntries(Object.keys(now).map((id) => [id, false])))
    if (isPart(window.location.hash.slice(1))) writeHash(null)
  }

  return (
    <div className="lth">
      <section id="showcase" className="lth__watch" aria-labelledby="lth-watch-title">
        <div className="lth__head">
          <h2 id="lth-watch-title" className="lth__title">Watch a page follow</h2>
          <p className="lth__lede">A dummy page built with UXDSL alone. Every − and + and every edit below reaches it through <code>applyTheme</code>, the runtime API your project gets too.</p>
        </div>
        <ThemeShowcase />
      </section>

      <QuickLooks />

      <section className="lth__byhand" aria-labelledby="lth-byhand-title">
        <div className="lth__head">
          <h2 id="lth-byhand-title" className="lth__title">
            <SlidersHorizontal size={20} className="lth__title-icon" aria-hidden="true" />
            Fine-tune every part by hand
          </h2>
          <p className="lth__lede">The Palette is open. Open any other part: what it is for, one thing to try, its editor and the code for your project.</p>
          {anyOpen && (
            <button type="button" className="lth__close-all" onClick={closeAll}>
              Close all
            </button>
          )}
        </div>
        <div className="lth__parts">
          {THEME_PARTS.map(({ id }) => (
            <ThemePart
              key={id}
              id={id}
              facts={facts[id]}
              changed={changes[id]}
              open={Boolean(rows[id])}
              loaded={id in rows}
              onToggle={() => toggle(id)}
              onClose={() => close(id)}
            >
              {EDITORS[id]}
            </ThemePart>
          ))}
        </div>
      </section>

      <ThemeDownload />
    </div>
  )
}
