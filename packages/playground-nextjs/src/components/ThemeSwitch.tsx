'use client'

import Link from 'next/link'
import { Redo2, Trash2, Undo2 } from 'lucide-react'
import { useTheme } from './ThemeContext'

/** Where an own theme is made: the Live theme handler's shortcuts. */
const MAKE_HREF = '/docs/theme#looks'

/**
 * The site's theme control, in one piece: everything it needs comes from `useTheme()`, so it
 * can be placed anywhere under the provider (the header, the page's toolbar and the Live
 * theme handler each hold one).
 *
 * The site has two themes. **Default** is the library's. **Own** is the visitor's: every
 * change made on the site (an editor, a dial, a ready-made theme, a named one) is a step of
 * it, the last ten are kept in this browser, and Back and Forward walk them while it is on the
 * page. Until a change is made, Own leads to the handler, where one is.
 *
 * `compact` (the default) is the pair and, while Own is on, Back, where it is and Forward.
 * `mini` is the same in the toolbar's size. `full` also lists every step kept, numbered like
 * a radio's memories (v1 is the oldest), and can forget them.
 */
export default function ThemeSwitch({ variant = 'compact' }: { variant?: 'compact' | 'mini' | 'full' }) {
  const { currentTheme, customThemeName, hasOwnTheme, history, switchTheme, stepOwnTheme, goToOwnStep, clearOwnTheme } = useTheme()
  const own = currentTheme === 'custom'
  const full = variant === 'full'
  const position = `${history.index + 1} of ${history.length}`
  const ownTitle = own ? `Your own theme: ${customThemeName}` : 'Your own theme, as you left it'

  return (
    <div className={`thsw thsw--${variant}`} role="group" aria-label="Site theme">
      <div className="thsw__pair">
        <button type="button" className={own ? 'thsw__off' : 'thsw__on'} aria-pressed={!own} title="The library's default theme" onClick={() => switchTheme('default')}>
          Default
        </button>
        {hasOwnTheme ? (
          <button type="button" className={own ? 'thsw__on' : 'thsw__off'} aria-pressed={own} title={ownTitle} onClick={() => switchTheme('custom')}>
            Own
          </button>
        ) : (
          <Link href={MAKE_HREF} className="thsw__off" title="Make your own theme: change anything and it is kept in this browser">
            Own
          </Link>
        )}
      </div>

      {(own || (full && hasOwnTheme)) && (
        <div className="thsw__steps" role="group" aria-label={own ? `Steps of your own theme: ${position}` : 'Steps of your own theme'}>
          <button type="button" className="thsw__step" aria-label="Back one step" title="Back one step" disabled={!history.canBack} onClick={() => stepOwnTheme(-1)}>
            <Undo2 size={variant === 'mini' ? 12 : 14} aria-hidden="true" />
          </button>
          {full ? history.steps.map((step, index) => {
            const on = own && index === history.index
            return (
              <button
                key={`${index}:${step.at}`}
                type="button"
                className={on ? 'thsw__version-on' : 'thsw__version'}
                aria-pressed={on}
                aria-label={`Step ${index + 1} of ${history.length}: ${step.name}`}
                title={`${step.name}, step ${index + 1} of ${history.length}`}
                data-own-step={index}
                onClick={() => goToOwnStep(index)}
              >
                v{index + 1}
              </button>
            )
          }) : (
            <span className="thsw__count" title={`Step ${position} of your own theme`}>
              {history.index + 1}/{history.length}
            </span>
          )}
          <button type="button" className="thsw__step" aria-label="Forward one step" title="Forward one step" disabled={!history.canForward} onClick={() => stepOwnTheme(1)}>
            <Redo2 size={variant === 'mini' ? 12 : 14} aria-hidden="true" />
          </button>
        </div>
      )}

      {full && hasOwnTheme && (
        <button type="button" className="thsw__forget" title="Forget your own theme and every step of it" onClick={clearOwnTheme}>
          <Trash2 size={12} aria-hidden="true" /> Forget
        </button>
      )}

      {full && (
        <span className="thsw__note">
          {hasOwnTheme
            ? `Every change is a step of your own theme, kept in this browser: the last ${history.limit}.`
            : `Change anything and it becomes your own theme, kept in this browser: the last ${history.limit} steps, with Back and Forward.`}
        </span>
      )}
    </div>
  )
}
