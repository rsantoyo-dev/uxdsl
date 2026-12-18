'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useBreakpoints } from './BreakpointsProvider'
import { sortedBreakpoints } from './useWindowWidth'
import { applyToDocument } from '../lib/breakpoint-preview'

type Reading = { density: string; padding: string; fontSize: string; breakpoint: string }

// The iframe is a real viewport. Keep the sample readable by centering it in
// the visible area instead of scaling all its text down at desktop widths.
export default function ParadigmFrame() {
  const { breakpoints, compiled } = useBreakpoints()
  const [width, setWidth] = useState(390)
  const [reading, setReading] = useState<Reading | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const originals = useRef(new WeakMap())
  const names = sortedBreakpoints(breakpoints)
  const min = Math.min(320, breakpoints[names[1]] - 1)
  const max = Math.max(1440, ...Object.values(breakpoints))

  const read = useCallback(() => {
    const win = frame.current?.contentWindow
    const doc = frame.current?.contentDocument
    const card = doc?.querySelector('.card')
    const title = doc?.querySelector('.card h2')
    if (!win || !doc || !card || !title || !stage.current || !frame.current) return
    doc.documentElement.style.setProperty('--visible-width', stage.current.clientWidth + 'px')
    frame.current.style.height = Math.ceil(doc.body.getBoundingClientRect().height) + 'px'
    const matching = sortedBreakpoints(breakpoints).filter(name => win.matchMedia(`(min-width: ${breakpoints[name]}px)`).matches)
    setReading({
      density: win.getComputedStyle(doc.documentElement).getPropertyValue('--uxdsl__density__4').trim(),
      padding: win.getComputedStyle(card).paddingTop,
      fontSize: win.getComputedStyle(title).fontSize,
      breakpoint: matching[matching.length - 1],
    })
  }, [breakpoints])

  const sync = useCallback(() => {
    const doc = frame.current?.contentDocument
    if (!doc?.head) return
    const mode = document.documentElement.getAttribute('data-theme')
    if (mode) doc.documentElement.setAttribute('data-theme', mode)
    else doc.documentElement.removeAttribute('data-theme')
    const mirror = doc.getElementById('site-theme') || doc.createElement('style')
    mirror.id = 'site-theme'
    mirror.textContent = document.getElementById('uxdsl-ssr-theme')?.textContent || ''
    if (!mirror.isConnected) doc.head.appendChild(mirror)
    // CSSOM edits made by the breakpoint preview aren't in the style's text.
    applyToDocument(doc, compiled, breakpoints, originals.current)
    read()
  }, [breakpoints, compiled, read])

  useEffect(() => {
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const theme = document.getElementById('uxdsl-ssr-theme')
    if (theme) observer.observe(theme, { childList: true, characterData: true, subtree: true })
    const resize = new ResizeObserver(read)
    if (stage.current) resize.observe(stage.current)
    return () => { observer.disconnect(); resize.disconnect() }
  }, [sync, read])

  useEffect(() => {
    const id = requestAnimationFrame(read)
    return () => cancelAnimationFrame(id)
  }, [width, read])

  return (
    <div className="paradigm-frame">
      <label className="paradigm-frame__control">
        <span>Viewport</span><output>{width}px</output>
        <input type="range" min={min} max={max} step={1} value={width} onChange={event => setWidth(Number(event.target.value))}
          aria-label="Preview viewport width" aria-valuetext={`${width} pixels`} />
      </label>
      <div className="paradigm-frame__steps" role="group" aria-label="Jump to a breakpoint">
        {names.map(name => <button key={name} type="button" aria-pressed={reading?.breakpoint === name}
          title={`${name} starts at ${breakpoints[name]}px`}
          onClick={() => setWidth(Math.max(min, breakpoints[name]))}>{name}</button>)}
      </div>
      <div ref={stage} className="paradigm-frame__stage">
        <iframe ref={frame} width={width} title="Responsive card preview" tabIndex={-1}
          className="paradigm-frame__iframe" onLoad={sync} src="/paradigm-frame/index.html" />
      </div>
      <dl className="paradigm-frame__readout" data-testid="paradigm-readout" data-width={width} data-breakpoint={reading?.breakpoint}
        data-density={reading?.density} data-padding={reading?.padding} data-font-size={reading?.fontSize}>
        <div><dt>Breakpoint</dt><dd>{reading ? `${reading.breakpoint} ≥ ${breakpoints[reading.breakpoint]}px` : '…'}</dd></div>
        <div><dt>Padding</dt><dd>{reading?.padding || '…'}</dd></div>
        <div><dt>Title size</dt><dd>{reading?.fontSize || '…'}</dd></div>
      </dl>
    </div>
  )
}
