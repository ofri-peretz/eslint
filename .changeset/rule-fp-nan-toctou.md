---
'eslint-plugin-reliability': patch
'eslint-plugin-node-security': patch
---

fix(reliability,node-security): `no-identical-operands` skips the `v - v !== 0` NaN/Infinity idiom, and `no-toctou-vulnerability` no longer reports a `stat` result tested only for truthiness before a read (an existence check, as in liquidjs `bin/liquid.js`). A called `isFile()` or a read of a Stats field such as `size` still reports.
