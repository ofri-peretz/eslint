---
'eslint-plugin-reliability': patch
---

fix: four rules no longer flag correct idioms. `no-identical-operands` skips `x & x` / `x | x` (int32 coercion) and a chain operand re-read after a call, assignment, await or yield; `no-mismatched-loop-counter` skips loops whose body changes a tested name; `no-empty-collection-read` skips `export const` collections; `no-overwritten-element` skips consecutive `this.x` writes (setters).
