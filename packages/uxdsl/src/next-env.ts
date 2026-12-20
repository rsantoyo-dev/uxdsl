// The TypeScript declarations of `.uxdsl` imports in a Next.js app, the same
// shape Next.js declares for `.scss` (`next/types/global.d.ts`): a CSS Module
// is an object of class names, and a global stylesheet is a side-effect import,
// which TypeScript checks under `noUncheckedSideEffectImports` (TS2882
// otherwise). `uxdsl/next`'s declaration file references this one, so a
// `next.config.ts` that imports `uxdsl/next`, or `/// <reference types="uxdsl/next" />`
// in any .d.ts of the app, brings them in. No imports or exports: a script, so
// the declarations are global.
declare module '*.module.uxdsl' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module '*.uxdsl' {}
