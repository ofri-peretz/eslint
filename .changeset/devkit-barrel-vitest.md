---
'@interlace/eslint-devkit': patch
---

Fix 2.5.5's root import returning `undefined` for every export under vitest (and any loader that wraps CommonJS and reads the original `exports` object), e.g. `createBrowserEscapeHatchRule is not a function`. Node's `require` and ESM imports were unaffected.
