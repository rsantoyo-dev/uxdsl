'use client'

import { useMemo, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Bookmark, Check, Copy, Layers, Lightbulb, Moon, Mountain, MousePointer2, Palette, SlidersHorizontal, Sun, Terminal } from 'lucide-react'
import { Prism as Highlight } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { compileDensityRules } from 'uxdsl/engine'
import generated from '@/generated/examples.json'
import { colorAt, paletteVariables } from '@/lib/palette-colors'
import { contrastRatio } from '@/lib/palette-editing'
import { themePartHref } from '@/lib/theme-parts'
import { PaletteFill } from './ColorCollection'
import { useTheme } from './ThemeContext'
import { useBreakpoints } from './BreakpointsProvider'
import ParadigmFrame from './ParadigmFrame'

const topics = [
  {
    title: 'Density', icon: SlidersHorizontal, path: 'densities', editor: 'density',
    UXDSL: 'Jump to md, then xl. The tinted padding follows density(4) and the gap follows density(3).',
    Theme: 'Read each density from left to right. Its last spacing value stays in effect until the next step.',
    CSS: 'Find the media queries on :root. They update shared variables, so every card can reuse the same rules.',
  },
  {
    title: 'Palette', icon: Palette, path: 'palette', editor: 'palette',
    UXDSL: 'Pick a role. The icon uses main at 12% for its background. The badge pairs main with contrast for its text.',
    Theme: 'Compare palette with modes.dark.palette. Dark mode inherits each value you leave out of the override.',
    CSS: 'Both cards use these same rules. Switching modes changes the palette variables that the rules read.',
  },
  {
    title: 'Surfaces', icon: Layers, path: 'surfaces', editor: 'surfaces',
    UXDSL: 'Try outlined, then flat. The role changes the edges and fill. Size 3 keeps density(3) and radius(3).',
    Theme: 'These are the role defaults. The directive overrides the tone and size for this card only.',
    CSS: 'Choose outlined and look for border-color. It recolors the edge while the border token sets its width and style.',
  },
  {
    title: 'Buttons', icon: MousePointer2, path: 'buttons', editor: 'controls',
    UXDSL: 'Pick a tone, then save the trail. The button uses aria-pressed to show the selected state. Press again to undo.',
    Theme: 'Follow tone(main) and tone(dark) back to the chosen palette family to see where each state gets its color.',
    CSS: 'Tab to the button to see :focus-visible. Press Space to toggle the selected state without using a mouse.',
  },
] as const
const views = ['UXDSL', 'Theme', 'CSS'] as const
const paletteRoles = ['primary', 'secondary', 'info', 'success'] as const
type PaletteRole = typeof paletteRoles[number]
const roles = ['contained', 'outlined', 'flat'] as const
const tones = ['primary', 'success', 'secondary'] as const

function PaletteCard({ family, dark }: { family: PaletteRole; dark: boolean }) {
  const { activeThemeData } = useTheme()
  // Scope each mode to its own card, including roles that reference other roles.
  const variables = useMemo(() => paletteVariables(activeThemeData, dark), [activeThemeData, dark])
  const main = colorAt(variables, `${family}.main`)
  const ink = colorAt(variables, `${family}.contrast`)
  const ratio = main && ink ? contrastRatio([main.r, main.g, main.b], [ink.r, ink.g, ink.b]) : null
  const ModeIcon = dark ? Moon : Sun
  const mode = dark ? 'Dark' : 'Light'
  return (
    <article className="lab-mode" aria-label={`${mode} mode`} style={variables as CSSProperties}>
      <span className="lab-mode-label"><ModeIcon size={15} aria-hidden="true" />{mode}</span>
      <span className="trail-mark"><Mountain aria-hidden="true" size={29} /></span>
      <strong>Alpine loop</strong>
      <span className="trail-pass">Day pass</span>
      <div className="lab-ratio">
        Badge contrast
        <b>{ratio === null ? 'Unavailable' : `${ratio.toFixed(2)}:1`}</b>
      </div>
    </article>
  )
}

// Format the active theme's rules separately from the compiled component.
// A preview can move the thresholds after the build.
function densityCss(densities: Record<string, string>, breakpoints: Record<string, number>) {
  return compileDensityRules(densities, breakpoints).map(({ minWidth, values }) => {
    const lines = Object.entries(values).map(([key, value]) => `  ${key}: ${value};`)
    const root = [':root {', ...lines, '}']
    return minWidth === null ? root.join('\n') :
      [`@media (min-width: ${minWidth}px) {`, ...root.map(line => '  ' + line), '}'].join('\n')
  }).join('\n')
}

export function CopyButton({ text, install = false }: { text: string; install?: boolean }) {
  const [message, setMessage] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setMessage('Copied')
    } catch {
      setMessage('Select the text to copy')
    }
    setTimeout(() => setMessage(''), 2000)
  }
  return (
    <button className={install ? 'home-install' : 'lab-copy'} type="button" onClick={copy} aria-label={`Copy ${install ? text : 'code'}`}>
      {install && <><Terminal size={17} aria-hidden="true" /><code>{text}</code></>}
      {message === 'Copied' ? <Check size={17}/> : <Copy size={16}/>}
      <span role="status">{message}</span>
    </button>
  )
}

export default function HomePlayground() {
  const [current, selectTopic] = useState<typeof topics[number]>(topics[0])
  const topic = current.title
  const [view, setView] = useState<typeof views[number]>('UXDSL')
  const [family, setFamily] = useState<PaletteRole>('primary')
  const [role, setRole] = useState<typeof roles[number]>('contained')
  const [tone, setTone] = useState<typeof tones[number]>('primary')
  const [saved, setSaved] = useState(false)
  const { activeThemeData } = useTheme()
  const { breakpoints } = useBreakpoints()
  const examples = generated.examples
  const example = {
    Density: examples['lab-spacing'],
    Palette: examples[`lab-palette-${family}` as const],
    Surfaces: examples[`lab-surface-${role}` as const],
    Buttons: examples[`lab-button-${tone}` as const],
  }[topic]
  const densities = { 3: activeThemeData.densities[3], 4: activeThemeData.densities[4] }
  const details = {
    Density: { densities, breakpoints, typography_details: { h2: activeThemeData.typography_details.h2 } },
    Palette: {
      palette: { [family]: activeThemeData.palette[family] },
      modes: { dark: { palette: { [family]: activeThemeData.modes?.dark?.palette?.[family] } } },
    },
    Surfaces: { surfaces: { [role]: activeThemeData.surfaces[role] } },
    Buttons: { palette: { [tone]: activeThemeData.palette[tone] }, buttons: { contained: activeThemeData.buttons.contained } },
  }[topic]
  const code = view === 'UXDSL' ? example.source : view === 'Theme' ? JSON.stringify(details, null, 2) :
    topic === 'Density' ? `${densityCss(densities, breakpoints)}\n\n${example.output}` : example.output
  return (
    <section className="lab" id="playground" aria-labelledby="lab-title">
      <div className="home-wrap">
        <div className="lab-top">
          <h2 id="lab-title" className="home-title">Live playground</h2>
          <div className="lab-tabs" role="group" aria-label="Examples">
            {topics.map(item => (
              <button type="button" key={item.title} onClick={() => selectTopic(item)} aria-pressed={item.title === topic}>
                <item.icon size={16} aria-hidden="true"/>{item.title}
              </button>
            ))}
          </div>
        </div>
        <div className="lab-desks">
          <div className="lab-source">
            <div className="lab-bar">
              {views.map(label => (
                <button type="button" key={label} onClick={() => setView(label)} aria-pressed={view === label}>{label}</button>
              ))}
              <CopyButton key={code} text={code} />
            </div>
            <div className="lab-code" key={`${example.id}-${view}`} tabIndex={0} aria-label={`${view} ${view === 'Theme' ? 'excerpt' : 'component code'}`}>
              <Highlight language={view === 'Theme' ? 'json' : 'scss'} style={vscDarkPlus} wrapLongLines
                customStyle={{ background: 'transparent', margin: 0, padding: 0, overflow: 'visible', overflowWrap: 'anywhere' }}
                codeTagProps={{style: {font: 'inherit'}}}>{code}</Highlight>
            </div>
            <div className="lab-note">
              <Lightbulb size={18} aria-hidden="true" />
              <p>{current[view]}</p>
              <Link href={view === 'Theme' ? themePartHref(current.editor) : `/docs/${current.path}`}>
                {view === 'Theme' ? 'Open theme editor' : `Explore ${topic.toLowerCase()}`} <ArrowUpRight size={15}/>
              </Link>
            </div>
          </div>
          <div className="lab-demo">
            {topic !== 'Density' && <style>{example.output}</style>}
            {topic === 'Density' && <ParadigmFrame />}
            {topic === 'Palette' && (
              <>
                <div className="lab-options lab-swatches" role="group" aria-label="Palette role">
                  {paletteRoles.map(value => (
                    <button type="button" key={value} aria-pressed={value === family} onClick={() => setFamily(value)}>
                      <PaletteFill role={`${value}.main`} aria-hidden="true" />{value}
                    </button>
                  ))}
                </div>
                <div className="lab-modes" aria-live="polite">
                  <PaletteCard family={family} dark={false} />
                  <PaletteCard family={family} dark />
                </div>
              </>
            )}
            {(topic === 'Surfaces' || topic === 'Buttons') && (
              <>
                <div className="lab-options" role="group" aria-label={topic === 'Surfaces' ? 'Surface role' : 'Button tone'}>
                  {topic === 'Surfaces' ? roles.map(value => <button type="button" key={value} aria-pressed={value === role} onClick={() => setRole(value)}>{value}</button>) :
                    tones.map(value => <button type="button" key={value} aria-pressed={value === tone} onClick={() => setTone(value)}>{value}</button>)}
                </div>
                <div className="lab-sample">
                  {topic === 'Surfaces' ? <article className="trail-note"><strong>Trail notes</strong><p>Follow the lakeside path to the eastern lookout.</p></article> :
                    <button type="button" className="save-trail" aria-pressed={saved} onClick={() => setSaved(!saved)}>
                      {saved ? <Check size={18}/> : <Bookmark size={18}/>} {saved ? 'Trail saved' : 'Save trail'}
                    </button>}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
