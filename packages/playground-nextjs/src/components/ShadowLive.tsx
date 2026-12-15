'use client'

import { useMemo, useState, type HTMLAttributes } from 'react'
import { resolveResponsiveValue } from 'uxdsl/language'
import { generateShadowCss, getShadowTokens, inspectShadowTheme, tokenValueToCss } from 'uxdsl/engine'
import { useTheme } from './ThemeContext'
import { useBreakpoints } from './BreakpointsProvider'
import { FamilySheet, listed, NamedBy, type Sizes } from './DocLive'
import { activeBreakpoint, stepsOf, useWindowWidth } from './useWindowWidth'
import { edgeConsumers, edgeKeys } from '../lib/edge-editing'
import { layersOf, splitLayers } from '../lib/shadow-editing'
import { withBreakpoints } from '../lib/breakpoint-preview'

// The live pieces of /docs/shadows. Each reads the Shadow tokens of the theme the page is
// running (ThemeContext, the one the Shadows part of the theme handler at the top of the page
// edits) and the page's breakpoints, and asks the engine what a token is at a width. So a
// shadow edited there, or a window resized, moves every value here; nothing is typed by hand.
// A shadow is read into layers by the handler's own reader (lib/shadow-editing). The marks
// shared with the other token pages (dlv__*) are DocLive.uxdsl.

type Layer = { inset: boolean; x: string; y: string; blur: string; spread: string; color: string }

/** The theme's shadows, the page's breakpoints and where the reader's window is. */
function useShadows() {
  const { activeThemeData } = useTheme()
  const { breakpoints } = useBreakpoints()
  const tokens: Sizes = useMemo(() => getShadowTokens(activeThemeData), [activeThemeData])
  // The theme as the page uses it, for the engine's own inspection.
  const theme = useMemo(() => withBreakpoints(activeThemeData, breakpoints), [activeThemeData, breakpoints])
  const width = useWindowWidth()
  // Before the page is in a browser there is no window: the base breakpoint stands in.
  const active = activeBreakpoint(breakpoints, width ?? 0)
  const at = (token: string) => resolveResponsiveValue(tokens[token] ?? '', active, breakpoints)
  return { theme, tokens, keys: edgeKeys(tokens) as string[], breakpoints, width, active, at }
}

/** `1 layer`, `2 layers`, `no layer`. */
const counted = (n: number) => (n === 0 ? 'no layer' : `${n} ${n === 1 ? 'layer' : 'layers'}`)

/**
 * A box with a Shadow token of the active theme. The tokens are the theme's, one added in the
 * JSON part included, so the box of a token on a page that lists them all cannot be a class
 * written ahead of time: it carries the declaration a stylesheet would, with the custom
 * property the engine names for it.
 */
export function ShadowBox({ token, ...rest }: { token: string } & HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} style={{ boxShadow: tokenValueToCss(`shadow(${token})`) }} />
}

/**
 * How many layers a shadow has at the reader's window, for a sentence:
 * `<ShadowNow token="2" />` reads "2 layers".
 */
export function ShadowNow({ token }: { token: string }) {
  const { at } = useShadows()
  return <strong className="dlv__now">{counted(splitLayers(at(token).replace(/^none$/i, '')).length)}</strong>
}

/**
 * The shadows: every Shadow token of the page as it is at the reader's window, a layer per
 * line, with the theme values that name it.
 */
export function ShadowScale() {
  const { theme, tokens, keys, breakpoints, width, active, at } = useShadows()
  return (
    <div className="doc-section__table-wrap">
      <table className="dlv__table shd__scale">
        <caption>
          The shadows of this page{width !== null && <>, as they are in your window (<code>{active}</code>)</>}
        </caption>
        <thead>
          <tr><th>Token</th><th>Looks like</th><th>Layers</th><th>Named in the theme by</th></tr>
        </thead>
        <tbody>
          {keys.map((key) => {
            const value = at(key)
            const steps = stepsOf(tokens[key], breakpoints)
            const layers: string[] = /^none$/i.test(value.trim()) ? [] : splitLayers(value)
            const paths: string[] = edgeConsumers(theme, 'shadow', key)
            return (
              <tr key={key} data-testid={`shadow-scale-${key}`}>
                <td>
                  <code>shadow({key})</code>
                  {steps.length > 0 && <span className="dlv__note">changes at {listed(steps)}</span>}
                </td>
                <td className="shd__cell"><ShadowBox token={key} className="shd__box" /></td>
                <td className="shd__layers">
                  {layers.length > 0
                    ? layers.map((layer, i) => <code key={i} className="shd__layer">{layer}</code>)
                    : <><code>{value}</code><span className="dlv__note">no shadow</span></>}
                </td>
                <td className="shd__named"><NamedBy paths={paths} /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const PARTS: (keyof Layer)[] = ['x', 'y', 'blur', 'spread', 'color']

/**
 * One shadow, layer by layer, at the reader's window: where each layer sits, its offsets, its
 * blur, its spread and its color. Under the table, the token as the theme's stylesheet has it
 * at this width, asked to the engine's own inspection.
 */
export function ShadowLayers({ defaultToken = '2' }: { defaultToken?: string }) {
  const { theme, keys, width, active, at } = useShadows()
  const [picked, setPicked] = useState(defaultToken)
  // A token the theme no longer has (the visitor's own theme was reset) gives way to the first.
  const token = keys.includes(picked) ? picked : keys[0] ?? picked
  const value = at(token)
  const layers = useMemo(() => layersOf(value) as Layer[] | null, [value])
  const css = useMemo(() => inspectShadowTheme(theme || {}, width ?? 0), [theme, width])
  const name = `--uxdsl__shadow__${token}`
  return (
    <div className="shd__anatomy">
      <div className="dlv__picks" role="group" aria-label="Shadow token">
        {keys.map((key) => (
          <button key={key} type="button" className="dlv__pick" aria-pressed={key === token} onClick={() => setPicked(key)}>
            shadow({key})
          </button>
        ))}
      </div>
      <div className="shd__stage"><ShadowBox token={token} className="shd__specimen" data-testid="shadow-specimen">box-shadow: shadow({token});</ShadowBox></div>
      {layers === null ? (
        <p className="dlv__note">
          <code>{value}</code> is not written as offsets, a blur, a spread and a color, so it is shown whole.
        </p>
      ) : layers.length === 0 ? (
        <p className="dlv__note"><code>shadow({token})</code> is <code>{value}</code>{width !== null && <> in your window (<code>{active}</code>)</>}: no layer.</p>
      ) : (
        <div className="doc-section__table-wrap">
          <table className="dlv__table shd__table" data-testid="shadow-layers">
            <caption>
              The layers of <code>shadow({token})</code>{width !== null && <> in your window (<code>{active}</code>)</>}, the one on top first
            </caption>
            <thead>
              <tr><th>Layer</th><th>Where</th><th>x</th><th>y</th><th>Blur</th><th>Spread</th><th>Color</th></tr>
            </thead>
            <tbody>
              {layers.map((layer, i) => (
                <tr key={i} data-testid={`shadow-layer-${i + 1}`}>
                  <td>{i + 1}</td>
                  <td>{layer.inset ? <code>inset</code> : <span className="dlv__note">outside</span>}</td>
                  {PARTS.map((part) => <td key={part}><code>{layer[part] || 'currentcolor'}</code></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {name in css && (
        <span className="dlv__note" data-testid="shadow-css">
          In this page’s stylesheet{width !== null && <> at {width}px</>}: <code>{name}: {css[name]}</code>
        </span>
      )}
    </div>
  )
}

/** Where the theme of the page names a shadow: `<ShadowNamedBy token="1" />`. */
export function ShadowNamedBy({ token }: { token: string }) {
  const { theme } = useShadows()
  const paths: string[] = useMemo(() => edgeConsumers(theme, 'shadow', token), [theme, token])
  return <span data-testid={`shadow-named-${token}`}><NamedBy paths={paths} /></span>
}

/**
 * A state as another token: the card rests on shadow(1) and rises to shadow(4) under the
 * pointer or the keyboard's focus. Both are the tokens themselves (ShadowLive.uxdsl).
 */
export function ShadowLift() {
  return (
    <figure className="shd__lift" data-testid="shadow-lift">
      <button type="button" className="shd__card">Hover or focus me</button>
      <figcaption className="shd__caption">
        <code className="shd__line">{'.card { box-shadow: shadow(1); }'}</code>
        <code className="shd__line">{'.card:hover, .card:focus-visible { box-shadow: shadow(4); }'}</code>
      </figcaption>
    </figure>
  )
}

/** The Shadows of the page in the theme's stylesheet: what `applyTheme` replaces. */
export function ShadowSheet() {
  const { theme } = useShadows()
  const css = useMemo(() => {
    try {
      return generateShadowCss(theme || {})
    } catch {
      return ''
    }
  }, [theme])
  return <FamilySheet css={css} testId="shadow-sheet">The Shadows of this page in the theme’s stylesheet</FamilySheet>
}
