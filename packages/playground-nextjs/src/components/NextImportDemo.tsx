import styles from './NextImportDemo.module.uxdsl'

/** A box styled by a `.module.uxdsl` this component imports, compiled by `withUxdsl` in the site's own Next build. */
export default function NextImportDemo() {
  return (
    <div className={styles.demo} data-next-import-demo="">
      <span className={styles.title}>Styled by NextImportDemo.module.uxdsl</span>
      <span className={styles.note}>
        This box&apos;s component imports its CSS Module directly; this site&apos;s own next.config.js wraps its config in withUxdsl.
      </span>
    </div>
  )
}
