---
'eslint-plugin-reliability': patch
---

Fix two false positives. `no-extra-arguments` no longer reports calls to an empty function with no parameters (`const DEBUG = () => {}`), matching `sonarjs/no-extra-arguments`. `no-loop-counter-reassignment` resolves counters through scope, so an inner loop that declares its own `i` no longer counts as writing the outer one.
