import { lengthPx, spaceKeyOf } from '../lib/density-editing'

// What the live pieces of the token pages share when they print a value (DensityLive,
// TypographyLive): the CSS length a value is when it names a size of the Spacing scale, and
// how a list of names reads in a sentence. Their shared marks (dlv__*) are DocLive.uxdsl.

export type Sizes = Record<string, string>

/** A value, with the CSS length it is when it names a size of the scale (`space(5)` → 1rem) and its pixels. */
export function lengthOf(value: string, spacing: Sizes) {
  const key = spaceKeyOf(value)
  const css = key === null ? null : spacing[key] ?? null
  const px = lengthPx(value, spacing)
  return { css, px }
}

/** `1rem · 16px`, or what there is of it. */
export function Length({ value, spacing }: { value: string; spacing: Sizes }) {
  const { css, px } = lengthOf(value, spacing)
  // A length already written in px, or a plain zero, says it all by itself.
  const parts = [css, px === null || px === 0 || [css, value].includes(`${px}px`) ? null : `${px}px`].filter(Boolean)
  return parts.length > 0 ? <span className="dlv__note">{parts.join(' · ')}</span> : null
}

/** `md, lg and xl`. */
export const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join(''))
