// react-simple-maps ships no TypeScript declarations, so `next build` type
// checking fails on its import. This ambient module declaration keeps the
// build green without adding a devDependency (which would also need a
// package-lock update). The map only uses ComposableMap, Geographies and
// Geography with basic props, so `any` types are fine here.
declare module "react-simple-maps";
