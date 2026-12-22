---
'eslint-plugin-reliability': patch
'eslint-plugin-node-security': patch
---

Fix false positives. `no-identical-operands` no longer reports the NaN test `+a !== +a`. `no-mismatched-loop-counter` no longer reports `j = i++` and `i = ++j` updates. `no-shared-fill-reference` no longer reports `fill` on a `Buffer`, a typed array built in place or an object literal, or an array passed to an imported `fill` such as prettier's `builders.fill(parts)`. `require-stream-error-handler` no longer reports a `new PassThrough()` that is ended once and only piped.
