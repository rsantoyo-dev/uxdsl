/** Text that marks code with backticks, as the diagnostics catalog and the contrast
 *  exceptions write it: each `span` is printed as code instead of with its backticks. */
export function Marked({ text }: { text: string }) {
  return <>{text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</>
}
