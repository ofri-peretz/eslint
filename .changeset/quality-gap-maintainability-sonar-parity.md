---
'eslint-plugin-maintainability': minor
---

Add three rules from the quality gap, each in `recommended` at `warn`:

- `maintainability/no-same-line-if`: an `if` that starts on the line where the previous multi-line `if` ended (sonarjs `no-same-line-conditional`).
- `maintainability/no-misleading-unbraced-body`: a statement indented as if it were inside the unbraced `if` or loop body above it (sonarjs `no-unenclosed-multiline-block`).
- `maintainability/no-same-value-returns`: a function whose every `return` gives the same constant or the same unchanged local (sonarjs `no-invariant-returns`).
