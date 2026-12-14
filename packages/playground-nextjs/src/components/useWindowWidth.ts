'use client'

import { useEffect, useState } from 'react'
import { inspectResponsiveValue } from 'uxdsl/language'
import type { Breakpoints } from './BreakpointsProvider'

// What the live pieces of the token pages share (BreakpointLive, DensityLive, SpacingLive):
// the reader's window, and where it falls among the page's breakpoints.

/** The breakpoints' names, narrowest first. */
export const sortedBreakpoints = (map: Breakpoints) => Object.keys(map).sort((a, b) => map[a] - map[b])

/** The breakpoint a width falls in, asked to the engine: the widest one at or below it. */
export const activeBreakpoint = (map: Breakpoints, width: number) =>
  inspectResponsiveValue('xs(0)', width, map).active ?? sortedBreakpoints(map)[0]

/** The reader's window width; null until the page is in a browser. */
export function useWindowWidth() {
  const [width, setWidth] = useState<number | null>(null)
  useEffect(() => {
    const read = () => setWidth(window.innerWidth)
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return width
}
