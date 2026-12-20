/// <reference path="../next-env.ts" preserve="true" />
// `uxdsl/next` — `withUxdsl(nextConfig)`: a Next.js app imports `.uxdsl` files
// as it imports `.scss` (a global stylesheet from the root layout, CSS Modules
// from components), under webpack and Turbopack. Node only (next.config). The
// reference above carries the `*.uxdsl` / `*.module.uxdsl` declarations into
// this entry's types.
export { withUxdsl } from '../next';
export type { NextConfigFunction, NextConfigObject, UxdslNextOptions } from '../next';
