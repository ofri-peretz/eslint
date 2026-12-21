---
'eslint-plugin-reliability': patch
---

fix: `no-missing-null-checks` skips `specs/` directories and `*_spec.*` files; `no-transposed-assignment-operator` no longer reports a declarator whose unary operand is glued to `=` (`=-(a)`, `=-z`, `=!ready`). The spaced `let total =- 5` is still reported.
