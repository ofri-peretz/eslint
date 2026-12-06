---
'eslint-plugin-node-security': patch
'oxlint-plugin-node-security': patch
---

Stop false positives reported from real repositories: `no-toctou-vulnerability` on exclusive creates (`wx`), and `detect-eval-with-expression` in test files (new `allowInTests` option, default on) and on `new Function` used as a syntax probe.
