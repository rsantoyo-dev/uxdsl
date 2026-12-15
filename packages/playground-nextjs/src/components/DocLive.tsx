import { lengthPx, spaceKeyOf } from '../lib/density-editing'

// What the live pieces of the token pages share when they print a value (DensityLive,
// TypographyLive, EdgeLive, ShadowLive): the CSS length a value is when it names a size of the
// Spacing scale, how a list of names reads in a sentence, and the theme values that name a
// token. Their shared marks (dlv__*) are DocLive.uxdsl.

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

/** The theme values that name a token (`surfaces.contained.radius`), listed as a sentence would. */
export function NamedBy({ paths }: { paths: string[] }) {
  if (paths.length === 0) return <span className="dlv__note">no theme value names it</span>
  return (
    <>
      {paths.map((path, i) => (
        <span key={path}>
          {i > 0 && (i === paths.length - 1 ? ' and ' : ', ')}
          <code>{path}</code>
        </span>
      ))}
    </>
  )
}
