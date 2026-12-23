---
'eslint-plugin-reliability': patch
---

Six rules stop reporting code that was correct:

- `no-overwritten-element` and `no-identical-operands` tell `this.#q` apart from `this.q`.
- `require-join-separator` skips a trimmed comma split that is joined back, and a result that only a `\b` regex reads.
- `no-impossible-length-comparison` skips a `length: number` field of a record type declared in the file.
- `no-shared-fill-reference` skips `ctx.fill(path)`, a `getContext('2d')` receiver and a static `fill` on a class declared in the file.
- `require-to-fixed-digits` skips values the imports prove are big.js, bignumber.js or decimal.js numbers.
- `no-identical-operands` allows `it && it.Math === Math && it` where the value is used.
