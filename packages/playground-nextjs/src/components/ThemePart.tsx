'use client'

import { useMemo, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react'
import PartGuide from './PartGuide'
import ThemeSpecimen from './ThemeSpecimen'
import { useTheme } from './ThemeContext'
import { useBreakpoints } from './BreakpointsProvider'
import { withBreakpoints } from '../lib/breakpoint-preview'
import { themeDiff, themeFamilies } from '../lib/theme-download'
import { partChanges, partFacts } from '../lib/theme-part-facts'
import { THEME_PARTS, themePartHref, type ThemePartId } from '../lib/theme-parts'
import { baseTheme } from '../../themes'

/**
 * What every part of the theme says once it is open, wherever it is shown: what it is for and
 * one thing to try (PartGuide). The parts' order, names and anchors are src/lib/theme-parts.ts.
 */
export type PartGuideText = { what: ReactNode; tryThis: ReactNode }

export const PART_GUIDES: Record<ThemePartId, PartGuideText> = {
  palette: {
    what: <>The Palette gives colors their jobs (primary, error, surface, text…). Components only name Palette roles, so recoloring a role recolors the whole site, in light and dark mode.</>,
    tryThis: <>Pick the primary role below and choose another shade for its main: every primary button, link and accent on the page follows. Then press Dark and do it again.</>,
  },
  colors: {
    what: <>Colors are the raw collection: families of shades (<code>color(gray.300)</code>) and single colors. The Palette draws from them, so a shade edited here moves every role that names it.</>,
    tryThis: <>Edit a shade the Palette uses, purple 700 in the default theme: the primary role, and everything primary on the page, follows.</>,
  },
  breakpoints: {
    what: <>The widths where layouts switch. Every <code>md(…)</code> value and every <code>@media (--md)</code> block uses them.</>,
    tryThis: <>Narrow your window below lg and drag md past its width: the example below, and every layout on this page that names md, switches at once. A slider stops at the next breakpoint.</>,
  },
  density: {
    what: <>Spacing that steps with the window: a density is one token with a size of the Spacing scale per breakpoint. Components write <code>density(n)</code> for padding and gap, so the whole site breathes together.</>,
    tryThis: <>Pick density 4 and give it a bigger size at xl: every card and section that uses it grows on wide screens only.</>,
  },
  spacing: {
    what: <>The scale of sizes: <code>space(n)</code> is one value, the same at every width. Densities, radii, borders and text sizes are built from it, so a size edited here moves each of them.</>,
    tryThis: <>Pick space(4) and make it 1rem: the list under it names every density, radius, border and text role that grows with it.</>,
  },
  typography: {
    what: <>Text roles (h1 to caption) with their size, weight, line height and font, per breakpoint. A component writes <code>@ds-typo(h1)</code> and gets them all.</>,
    tryThis: <>Choose another font for ui: all the text follows. Then make h1 bigger at xl: every title set in h1 grows.</>,
  },
  edges: {
    what: <>Edges and corners as tokens: <code>border(n)</code> is a width, a style and a color; <code>radius(n)</code> a corner, per breakpoint.</>,
    tryThis: <>Pick radius 2 and, in the row marked &quot;your window&quot;, choose space(6): cards, buttons and fields round together.</>,
  },
  shadows: {
    what: <>Depth as tokens: <code>shadow(n)</code> is a list of layers, each an offset, a blur, a spread and a color.</>,
    tryThis: <>Pick shadow 2 and drag the blur of its second layer: everything that names shadow(2) changes depth.</>,
  },
  surfaces: {
    what: <>Containers composed from the other tokens: padding, corners, background, text, border and shadow in one role. A component writes <code>@ds-surface(outlined)</code>.</>,
    tryThis: <>Choose outlined, give its background palette(primary.light) and its corners radius(5): every outlined card changes.</>,
  },
  controls: {
    what: <>Actions and fields: a Surface plus interaction states (hover, focus, selected, invalid, disabled), in any tone of the Palette.</>,
    tryThis: <>Set the contained hover background to palette(success.main), then hover the buttons, in every tone.</>,
  },
  json: {
    what: <>Every part, as one JSON: the theme this page is running. It is what the download bar saves as your <code>uxdsl.theme.json</code>.</>,
    tryThis: <>Expand palette, then primary, and edit main: the page follows each valid edit, and the schema checks it as you type.</>,
  },
}

/**
 * What each part's header says about the theme on the page: a few facts read from it, and how
 * many of the part's values differ from this site's own theme (the visitor's changes, and
 * nothing else). The previewed breakpoints are included, like in the download.
 */
export function useThemeParts() {
  const { activeThemeData } = useTheme()
  const { breakpoints } = useBreakpoints()
  const theme = useMemo(() => withBreakpoints(activeThemeData, breakpoints), [activeThemeData, breakpoints])
  const facts = useMemo(() => partFacts(theme) as Record<ThemePartId, string[]>, [theme])
  const changes = useMemo(
    () => partChanges(themeDiff(themeFamilies(baseTheme), themeFamilies(theme))) as Record<ThemePartId, number>,
    [theme],
  )
  return { facts, changes }
}

interface ThemePartProps {
  id: ThemePartId
  /** The part's editors. */
  children: ReactNode
  facts: string[]
  changed: number
  /**
   * In the handler's list a part opens and closes: `onToggle` makes its header a button, and
   * `loaded` says its editors were asked for once (they stay after that). Without `onToggle`
   * the part stands open on its page: its name is the heading, and its header links to the
   * other parts.
   */
  open?: boolean
  loaded?: boolean
  onToggle?: () => void
  onClose?: () => void
  /** What the part says before its editors, when the page shows less of it than the handler does. */
  guide?: PartGuideText
}

/**
 * One part of the theme, as the Live theme handler shows it: a header with a drawing made of
 * the part's own tokens, its name, a few facts read from the theme on the page and how many of
 * its values were changed; under it, what the part is for, one thing to try and its editors.
 *
 * The handler lists them all (LiveThemeHandler). A documentation page holds the one it
 * is about (ThemePartHere), so the page is that part of the handler: what a reader changes
 * there is the same change, to the same theme, as on /docs/theme.
 */
export default function ThemePart({ id, children, facts, changed, open = true, loaded = true, onToggle, onClose, guide = PART_GUIDES[id] }: ThemePartProps) {
  const part = THEME_PARTS.find((entry) => entry.id === id)
  if (!part) throw new Error(`No part of the theme is called "${id}"`)
  const { label, hint } = part
  const standing = !onToggle
  const summary = (
    <>
      <span className="lth__part-spec"><ThemeSpecimen id={id} /></span>
      <span className="lth__part-name">
        {standing && <span className="lth__part-from">Live theme handler</span>}
        {standing
          ? <h2 id={`${id}-header`} className="lth__part-label">{label}</h2>
          : <span className="lth__part-label">{label}</span>}
        <span className="lth__part-hint">{hint}</span>
      </span>
      <span className="lth__part-facts">
        {facts.map((fact) => (
          <span key={fact} className="lth__fact">{fact}</span>
        ))}
      </span>
      {changed > 0 && <span className="lth__part-changed">{changed} changed</span>}
    </>
  )
  return (
    <section id={id} className={`lth__part${open ? ' is-open' : ''}${standing ? ' lth__part--standing' : ''}`} aria-labelledby={`${id}-header`}>
      {standing ? (
        <div className="lth__part-top">
          <div className="lth__part-summary">{summary}</div>
          <Link className="lth__part-all" href={themePartHref(id)}>
            Every part of the theme <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <h3 className="lth__part-heading">
          <button
            type="button"
            id={`${id}-header`}
            className="lth__part-header"
            aria-expanded={open}
            aria-controls={`${id}-panel`}
            onClick={onToggle}
          >
            {summary}
            <ChevronDown size={18} className="lth__part-chevron" aria-hidden="true" />
          </button>
        </h3>
      )}
      <div id={`${id}-panel`} className="lth__part-panel" hidden={!open}>
        {loaded && (
          <>
            <PartGuide what={guide.what} tryThis={guide.tryThis} />
            {children}
            {onClose && (
              <button type="button" className="lth__part-close" onClick={onClose}>
                <ChevronUp size={14} aria-hidden="true" /> Close {label}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}

/**
 * A part of the theme on the documentation page that explains it: the same header, guide and
 * editors as in the handler, open, reading and writing the same active theme. A page that
 * holds one half of a part (Buttons, or Inputs, of Buttons & inputs) says so with `guide`.
 */
export function ThemePartHere({ id, children, guide }: { id: ThemePartId; children: ReactNode; guide?: PartGuideText }) {
  const { facts, changes } = useThemeParts()
  return <ThemePart id={id} facts={facts[id]} changed={changes[id]} guide={guide}>{children}</ThemePart>
}
