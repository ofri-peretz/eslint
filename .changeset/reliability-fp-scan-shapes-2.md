---
'eslint-plugin-reliability': patch
---

fix: stop four rules reporting correct code found in repo scans

`no-identical-operands` no longer reports the NaN test through a type cast. `no-all-identical-branches` no longer reports a ternary that forwards a union-typed parameter to an overloaded call. `no-shared-fill-reference` no longer reports svg.js `fill({ color })`. `no-equality-loop-exit` no longer reports a step of 1 or -1 picked by comparing the loop's start with its bound. Now missed: a forwarding-shaped ternary whose branches were meant to differ, an object filled into an array reached through an svg.js value, and such a loop whose ends are not a whole number apart.
