---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
'eslint-plugin-browser-security': patch
'eslint-plugin-react-features': patch
'eslint-plugin-secure-coding': patch
---

feat(reliability): five rules for copy-paste slips and accidental thenables, all in `recommended`: `no-all-identical-branches` (every branch of an if/else, switch or ternary runs the same code), `no-duplicate-branch-body` (two branches share one multi-statement body), `no-overwritten-element` (`a[i] = x; a[i] = y;`), `no-label-in-switch` (`case 1: … two: …`, a dropped `case`) and `no-then-property` (an object, class or module defining `then`). They match sonarjs/no-all-duplicated-branches, no-duplicated-branches, no-element-overwrite and no-case-label-in-switch, and unicorn/no-duplicate-if-branches and no-thenable.

The new rules found three copy-paste branches in our own source, now merged with no behaviour change: the consent check in browser-security `no-tracking-without-consent`, a ternary whose three arms read the same body in react-features `no-unnecessary-rerenders`, and a duplicated push in the secure-coding regex parser.
