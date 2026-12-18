'use client'

import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { applyTheme } from 'uxdsl/runtime'
import { deepMergeTheme, validateTheme } from 'uxdsl/theme'
import { createThemeScheduler } from '../lib/theme-scheduler'
import { themeDiff, themeFamilies } from '../lib/theme-download'
import { LIMIT, OWN_NAME, canBack, canForward, currentStep, emptyStore, goTo, isGenericName, loadStore, persistStore, recordStep, removeStep, setOn } from '../lib/theme-history'
import { readyTheme } from '../lib/ready-themes'
import { baseTheme, themes } from '../../themes'

const { default: defaultTheme } = themes

// The id `ThemeScript` renders server-side. `applyTheme` *adopts* an existing
// `<style>` with this id rather than creating a second one, which is what keeps
// hydration from ending up with two competing theme stylesheets.
const THEME_STYLE_ID = 'uxdsl-ssr-theme'

// MIG-B6-30 (FEAT-008): elements this provider used to manage and no longer
// does. `generateThemeCss` emits the Google Fonts `@import` itself (MIG-B6-29),
// so the hand-rolled <link> here was loading every family a second time, with
// its own weaker encoding. Only these exact ids are removed — a font link or
// style the rest of the app owns is left alone.
const RETIRED_ELEMENT_IDS = ['uxdsl-google-fonts', 'uxdsl-typography-theme', 'uxdsl-typo-overrides']

// What the hero's image search is asked for while Default is on the page.
const DEFAULT_BACKGROUND = 'abstract purple curves'

// Changes to the own theme closer together than this, in milliseconds, are one step of it:
// a dragged picker or slider is one movement, not one per frame.
const MERGE_WINDOW = 400

/** The site has two themes: the library's default, and the visitor's own. */
export type ThemeName = 'default' | 'custom'
/** The themes of the site's configuration (themes.js): what an own theme can be started from. */
export type NamedTheme = 'default' | 'green' | 'purple' | 'slate'

/** One state the own theme went through, as this browser keeps it (src/lib/theme-history.js). */
type Step = { override: Record<string, unknown>; name: string; origin: NamedTheme; at: number; backgroundImage?: string }
type OwnStore = { version: number; on: boolean; index: number; steps: Step[] }

/** The steps of the own theme, oldest first, and where Back and Forward can go. */
export interface ThemeHistory {
  /** The step on the page (or the one the own theme was left on); -1 when there is none. */
  index: number
  length: number
  /** How many steps are kept: the oldest makes room. */
  limit: number
  canBack: boolean
  canForward: boolean
  steps: { name: string; origin: NamedTheme; at: number }[]
}

interface ThemeContextType {
  isDark: boolean
  /** `custom` while the visitor's own theme is on the page. */
  currentTheme: ThemeName
  /** The own theme's name while it is on the page. */
  customThemeName: string | null
  /** The configured theme the own theme on the page was started from. */
  customThemeOrigin: NamedTheme
  /** True once a change was made in this browser: there is an own theme to return to. */
  hasOwnTheme: boolean
  history: ThemeHistory
  /** Counts the moves between themes and steps (not the edits): what a status line resets on. */
  moved: number
  backgroundImage: string | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  activeThemeData: any
  /** Default, or the own theme at the step it was left on. */
  switchTheme: (theme: ThemeName) => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setCustomTheme: (name: string, themeData: any, options?: { replace?: boolean; origin?: NamedTheme; backgroundImage?: string }) => void
  /** Puts a ready-made theme of the site's configuration on the page, as a step of the own theme. */
  applyReadyTheme: (name: NamedTheme) => void
  /** Back (-1) or Forward (1) through the own theme's steps; false when there is nowhere to go. */
  stepOwnTheme: (delta: -1 | 1) => boolean
  /** The own theme at step `index`; false when it could not be applied (the step is then dropped). */
  goToOwnStep: (index: number) => boolean
  /** Forgets the own theme and every step of it; the page is on Default. */
  clearOwnTheme: () => void
  toggleDarkMode: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

function retireOldManagedElements() {
  for (const id of RETIRED_ELEMENT_IDS) document.getElementById(id)?.remove()
}

/** The browser's storage, or null where it is refused (a private window, blocked site data). */
function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** A step as the page applies it: its override over the base, as when it was made. */
function themeOfStep(step: Step) {
  return deepMergeTheme(baseTheme, step.override)
}

export function ThemeContextProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false)
  // The own theme: its steps, which one is current, and whether it is on the page. The ref is
  // what an edit reads and writes at once; the state is what renders. Everything the page
  // says about its theme is read from it, so the two cannot disagree.
  const storeRef = useRef<OwnStore>(emptyStore() as OwnStore)
  const [store, setStore] = useState<OwnStore>(storeRef.current)
  const [moved, setMoved] = useState(0)
  const commitStore = (next: OwnStore) => {
    if (next === storeRef.current) return
    storeRef.current = next
    setStore(next)
    const storage = browserStorage()
    if (storage) persistStore(storage, next)
  }

  const step = store.on ? (currentStep(store) as Step | null) : null
  const currentTheme: ThemeName = step ? 'custom' : 'default'
  const customThemeName = step ? step.name : null
  const customThemeOrigin: NamedTheme = step ? step.origin : 'default'
  const backgroundImage = step?.backgroundImage ?? DEFAULT_BACKGROUND

  const activeThemeData = React.useMemo(() => (step ? themeOfStep(step) : defaultTheme), [step])

  const history = React.useMemo<ThemeHistory>(() => ({
    index: store.steps.length > 0 ? store.index : -1,
    length: store.steps.length,
    limit: LIMIT,
    canBack: canBack(store),
    canForward: canForward(store),
    steps: store.steps.map(({ name, origin, at }) => ({ name, origin, at })),
  }), [store])

  /**
   * Applies a theme through the runtime and reports the outcome.
   *
   * `applyTheme` validates, generates, checks that the patch does not change
   * what the compiler would emit for already-compiled components, and only then
   * swaps the managed stylesheet. A failure leaves the previous CSS in place,
   * so there is no "last valid theme" to re-apply by hand any more — the
   * runtime simply never moved.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const applyThemeNow = React.useCallback((theme: any) => {
    const result = applyTheme(theme, { replace: true, styleId: THEME_STYLE_ID })
    if (result.ok) {
      retireOldManagedElements()
      if (result.warnings.length > 0) {
        // eslint-disable-next-line no-console
        console.warn('UXDSL theme warnings:', result.warnings)
      }
    } else {
      // eslint-disable-next-line no-console
      console.error('UXDSL theme rejected; the applied theme was kept:', result.error.message)
    }
    return result
  }, [])

  // Rapid editors — a dragged colour picker, a spacing slider — call
  // `setCustomTheme` on every input event. Coalescing those into one
  // application per frame happens here, deliberately outside `applyTheme`,
  // which stays synchronous and un-batched. React state is updated from the
  // scheduler's callback, *after* the CSS commit succeeded.
  // MIG-B7-09 (FEAT-009): the outcome of the last application. The frame callback
  // below reads it to decide whether the edit may reach React state at all.
  const lastApplyRef = useRef<{ ok: boolean } | null>(null)
  const schedulerRef = useRef<ReturnType<typeof createThemeScheduler> | null>(null)
  if (schedulerRef.current === null) {
    schedulerRef.current = createThemeScheduler({
      apply: applyThemeNow,
      merge: deepMergeTheme,
      onResult: (result: { ok: boolean }) => { lastApplyRef.current = result },
    })
  }
  const pendingCustomRef = useRef<{ name: string; origin: NamedTheme; backgroundImage?: string; theme: unknown } | null>(null)

  useEffect(() => {
    const isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark' ||
                       (!document.documentElement.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)
    setIsDark(isDarkMode)
  }, [])

  // Initialization: hand the runtime the theme this project was built and
  // server-rendered with, once, before anything can patch it. That call also
  // establishes the structure every later patch is checked against.
  const scheduler = schedulerRef.current
  useEffect(() => {
    applyThemeNow(defaultTheme)
    // Then what this browser kept: the own theme's steps, and the step that was on the page.
    const storage = browserStorage()
    if (storage) {
      const stored = loadStore(storage) as OwnStore
      const resting = setOn(stored, false) as OwnStore
      storeRef.current = resting
      setStore(resting)
      if (stored.on) openStep(stored.index)
    }
    return () => { scheduler?.cancel() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openStep = (index: number) => {
    // A queued edit from the state being left must not land on this one.
    scheduler?.cancel()
    pendingCustomRef.current = null
    const wanted = storeRef.current.steps[index]
    if (!wanted) return false
    const theme = themeOfStep(wanted)
    // Kept by an earlier build of the site, a step may no longer be one it can apply.
    if (!validateTheme(themeFamilies(theme)).ok || !applyThemeNow(theme).ok) {
      commitStore(removeStep(storeRef.current, index) as OwnStore)
      return false
    }
    commitStore(goTo(storeRef.current, index) as OwnStore)
    setMoved((count) => count + 1)
    return true
  }

  const stepOwnTheme = (delta: -1 | 1) => {
    const { on, index, steps } = storeRef.current
    const to = index + delta
    if (!on || to < 0 || to >= steps.length) return false
    return openStep(to)
  }

  const switchTheme = (themeName: ThemeName) => {
    if (themeName === 'custom') {
      if (storeRef.current.on) return
      // The step the own theme was left on. One this build can no longer apply is dropped,
      // and the step that takes its place is tried.
      while (storeRef.current.steps.length > 0 && !openStep(storeRef.current.index)) { /* dropped */ }
      return
    }
    // A queued edit from the theme being left must not land on Default.
    scheduler?.cancel()
    pendingCustomRef.current = null

    // Apply first, reflect in React only once it really landed: a rejected
    // theme must not leave the UI claiming a theme that is not on the page.
    if (!applyThemeNow(defaultTheme).ok) return
    // Leaving the own theme keeps every step of it: it is one click away.
    commitStore(setOn(storeRef.current, false) as OwnStore)
    setMoved((count) => count + 1)
  }

  const clearOwnTheme = () => {
    scheduler?.cancel()
    pendingCustomRef.current = null
    if (storeRef.current.on && !applyThemeNow(defaultTheme).ok) return
    if (storeRef.current.steps.length > 0) commitStore(emptyStore() as OwnStore)
    setMoved((count) => count + 1)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const setCustomTheme = (name: string, themeData: any, options?: { replace?: boolean; origin?: NamedTheme; backgroundImage?: string }) => {
    // The image a theme asks the hero for is not a part of the theme the runtime applies.
    const { backgroundImage: askedImage, ...patch } = (themeData || {}) as Record<string, unknown>

    // Edits layer over the active theme; replace resets overrides to the common base.
    // MIG-B7-09: an edit still waiting for its frame is part of what this one layers
    // over. `activeThemeData` only catches up when the frame commits, so two
    // independent edits inside one frame (a colour and a spacing value) were each
    // built from the same stale theme and the first one was lost.
    const base = options?.replace ? baseTheme : (pendingCustomRef.current?.theme || activeThemeData || defaultTheme)
    const merged = deepMergeTheme(base, patch)

    const checked = validateTheme(merged)
    if (!checked.ok) throw new Error(checked.errors.map(issue => `${issue.path}: ${issue.message}`).join('; '))

    // What the change is a step of. The own theme on the page (an edit still waiting for its
    // frame included) when the editor passes no name of its own, or its name: the step keeps
    // that name and the theme it was started from, however the editor rewrites it (one that
    // passes the whole theme back with `replace` included). Under another name it is a new
    // start: from the base when it replaces everything, from the theme on the page otherwise.
    const here = step ? { name: step.name, origin: step.origin, backgroundImage: step.backgroundImage } : null
    const onPage = pendingCustomRef.current ?? here
    const generic = isGenericName(name)
    const continues = generic || onPage?.name === name
    const restarts = Boolean(options?.replace) && !continues
    const image = options?.backgroundImage
      ?? (typeof askedImage === 'string' && askedImage ? askedImage : undefined)
      ?? (restarts ? undefined : onPage?.backgroundImage)

    pendingCustomRef.current = {
      name: generic ? (onPage?.name ?? OWN_NAME) : name,
      origin: options?.origin ?? (restarts ? 'default' : (onPage?.origin ?? 'default')),
      backgroundImage: image,
      theme: merged,
    }
    // Queued rather than applied inline, so sixty picker events in a second
    // generate one stylesheet instead of sixty. The React state below is set
    // from the frame callback, after the commit.
    scheduler?.schedule(merged)
    const commit = () => {
      const pending = pendingCustomRef.current
      if (!pending) return
      pendingCustomRef.current = null
      // MIG-B7-09: reflect an edit in React only once the runtime accepted it. A
      // refused edit leaves the previous CSS on the page (applyTheme guarantees
      // it), so claiming "custom" here made the UI disagree with the page — and
      // stored the refused theme as the base every later edit layered over, so
      // one refusal made all the following edits refuse too.
      if (lastApplyRef.current && !lastApplyRef.current.ok) return
      // A step of the own theme the moment it is on the page, kept as what differs from the
      // base theme. The own theme is then the theme on the page, at this step.
      commitStore(recordStep(storeRef.current, {
        override: themeDiff(themeFamilies(baseTheme), themeFamilies(pending.theme)),
        name: pending.name,
        origin: pending.origin,
        backgroundImage: pending.backgroundImage,
      }, { now: Date.now(), mergeWindow: MERGE_WINDOW }) as OwnStore)
    }
    // `schedule` applies immediately when there is no frame scheduler, so the
    // commit has to follow the same rule rather than assume a frame exists.
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(commit)
    else commit()
  }

  const applyReadyTheme = (name: NamedTheme) => {
    const ready = readyTheme(name)
    setCustomTheme(ready?.label ?? name, themes[name], { replace: true, origin: name, backgroundImage: ready?.backgroundImage })
  }

  const toggleDarkMode = () => {
    const newIsDark = !isDark
    setIsDark(newIsDark)
    document.documentElement.setAttribute('data-theme', newIsDark ? 'dark' : 'light')
  }

  return (
    <ThemeContext.Provider value={{ isDark, currentTheme, customThemeName, customThemeOrigin, hasOwnTheme: store.steps.length > 0, history, moved, backgroundImage, activeThemeData, switchTheme, setCustomTheme, applyReadyTheme, stepOwnTheme, goToOwnStep: openStep, clearOwnTheme, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeContextProvider')
  }
  return context
}
