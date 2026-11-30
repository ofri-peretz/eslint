---
'eslint-plugin-node-security': patch
---

`require-stream-error-handler` no longer reports a `.pipe()` destination whose pipe result is bound (`const s = a.pipe(b)`) and then listened to, returned, handed to a call, or given the source's error with `src.on('error', e => s.destroy(e))`. A handler on one end still does not cover the other: an uncovered source is reported.
