'use client'

import { useEffect, useState } from 'react'
import { inspectResponsiveValue } from 'uxdsl/language'
import { useBreakpoints, type Breakpoints } from './BreakpointsProvider'

// The live pieces of /docs/breakpoints. Each reads the page's breakpoints from
// BreakpointsProvider: the ones the site was compiled with, or the ones previewed in the
// Breakpoints part of the theme handler at the top of the page. So a breakpoint moved there
// moves every number, table row and example here, and nothing on the page is typed by hand.

const sorted = (map: Breakpoints) => Object.keys(map).sort((a, b) => map[a] - map[b])

/** The breakpoint a width falls in, asked to the engine: the widest one at or below it. */
const activeAt = (map: Breakpoints, width: number) => inspectResponsiveValue('xs(0)', width, map).active ?? sorted(map)[0]

/** The reader's window width; null until the page is in a browser. */
function useWindowWidth() {
  const [width, setWidth] = useState<number | null>(null)
  useEffect(() => {
    const read = () => setWidth(window.innerWidth)
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return width
}

/** A breakpoint's width on the page now, for a sentence: `<BreakpointWidth name="md" />` reads "768px". */
export function BreakpointWidth({ name }: { name: string }) {
  const { breakpoints } = useBreakpoints()
  return <strong className="bpd__now">{breakpoints[name]}px</strong>
}

/**
 * The scale: every breakpoint of the page, the widths it covers, how a stylesheet names it and
 * the media query it compiles to. The row the reader's window is in is marked.
 */
export function BreakpointScale() {
  const { breakpoints, compiled } = useBreakpoints()
  const names = sorted(breakpoints)
  const width = useWindowWidth()
  const active = width === null ? null : activeAt(breakpoints, width)
  return (
    <div className="doc-section__table-wrap">
      <table className="bpd__scale">
        <caption>
          The breakpoints of this page{width !== null && <>. Your window is {width}px wide, so it is in <code>{active}</code></>}
        </caption>
        <thead>
          <tr><th>Name</th><th>Covers</th><th>In a value</th><th>Around a block</th><th>Compiles to</th></tr>
        </thead>
        <tbody>
          {names.map((name, index) => {
            const from = breakpoints[name]
            const next = names[index + 1]
            const moved = from !== compiled[name]
            return (
              <tr key={name} className={active === name ? 'is-active' : undefined}>
                <td>
                  <code>{name}</code>
                  {active === name && <span className="bpd__tag">your window</span>}
                </td>
                <td>
                  {next ? `${from}px to ${breakpoints[next] - 1}px` : `${from}px and wider`}
                  {moved && <span className="bpd__moved">previewed; compiled {compiled[name]}px</span>}
                </td>
                <td><code>{name}(…)</code></td>
                <td>{from === 0 ? 'outside any @media: it is the base' : <code>@media (--{name})</code>}</td>
                <td>{from === 0 ? 'no media query' : <code>@media (min-width: {from}px)</code>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// What the inspector resolves. Each leaves breakpoints out on purpose: a value stays until a
// later breakpoint replaces it.
const EXAMPLES = [
  { property: 'flex-direction', expression: 'xs(column) md(row)' },
  { property: 'display', expression: 'xs(none) lg(block)' },
  { property: 'width', expression: 'xs(100%) lg(50%) xl(33%)' },
]

const SCALE_MAX = 1920

/**
 * What a responsive value is at a width, breakpoint by breakpoint, resolved by the engine's own
 * `inspectResponsiveValue` (uxdsl/language) with the page's breakpoints. It follows the
 * reader's window until a width is chosen, so the three widths around a threshold can be read
 * without resizing anything.
 */
export function BreakpointInspector() {
  const { breakpoints } = useBreakpoints()
  const names = sorted(breakpoints)
  const windowWidth = useWindowWidth()
  const [chosen, setChosen] = useState<number | null>(null)
  const width = chosen ?? windowWidth ?? breakpoints[names[Math.min(2, names.length - 1)]]
  const active = activeAt(breakpoints, width)
  const choose = (value: number) => setChosen(Math.max(0, Math.round(Number.isFinite(value) ? value : 0)))
  return (
    <div className="bpd__inspect">
      <div className="bpd__inspect-bar">
        <label className="bpd__inspect-label" htmlFor="bpd-width">Width to inspect</label>
        <input
          id="bpd-width"
          type="range"
          className="bpd__slider"
          min={0}
          max={Math.max(SCALE_MAX, width)}
          step={1}
          value={width}
          onChange={(event) => choose(Number(event.target.value))}
        />
        <span className="bpd__number">
          <input
            type="number"
            className="bpd__input"
            aria-label="Width to inspect, typed, in px"
            min={0}
            value={width}
            onChange={(event) => choose(Number(event.target.value))}
          />
          px
        </span>
        <button type="button" className="bpd__button" onClick={() => setChosen(null)} disabled={chosen === null}>
          Follow my window{windowWidth !== null ? ` (${windowWidth}px)` : ''}
        </button>
      </div>
      <p className="bpd__inspect-status" role="status">
        At <strong>{width}px</strong> the breakpoint is <code>{active}</code>
        {chosen === null ? ': your window.' : '.'}
      </p>
      <div className="doc-section__table-wrap">
        <table className="bpd__values">
          <thead>
            <tr>
              <th>Declaration</th>
              <th>At {width}px</th>
              {names.map((name) => (
                <th key={name} className={name === active ? 'is-active' : undefined}>
                  <code>{name}</code> <span className="bpd__from">{breakpoints[name]}px</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {EXAMPLES.map(({ property, expression }) => {
              const now = inspectResponsiveValue(expression, width, breakpoints)
              return (
                <tr key={property} data-testid={`breakpoints-inspect-${property}`}>
                  <td><code>{property}: {expression};</code></td>
                  <td>
                    <strong><code>{now.value}</code></strong>
                    <span className="bpd__kept">set by {now.applied}()</span>
                  </td>
                  {names.map((name) => {
                    const at = inspectResponsiveValue(expression, breakpoints[name], breakpoints)
                    const kept = at.applied !== name
                    return (
                      <td key={name} className={`${name === active ? 'is-active' : ''}${kept ? ' is-kept' : ''}`.trim() || undefined}>
                        <code>{at.value}</code>
                        {kept && <span className="bpd__kept">kept from {at.applied}</span>}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/**
 * One chip per breakpoint that has a query. breakpoints.uxdsl styles each with one
 * `@media (--name)` block: outlined below its breakpoint, contained from it up. The chips the
 * reader's window has reached are the filled ones.
 */
export function BreakpointChips() {
  const { breakpoints } = useBreakpoints()
  return (
    <ul className="bp-blocks" aria-label="Breakpoint blocks">
      {sorted(breakpoints).filter((name) => breakpoints[name] > 0).map((name) => (
        <li key={name} className={`bp-chip bp-chip--${name}`}>(--{name}) from {breakpoints[name]}px</li>
      ))}
    </ul>
  )
}
