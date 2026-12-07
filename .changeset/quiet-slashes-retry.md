---
'eslint-plugin-secure-coding': patch
---

`no-redos-vulnerable-regex` now reports a regex the engine retries from every start offset: an unbounded run that can end where `$` fails (`/\/+$/`, `/(.)\/+$/`) and a leading greedy all-characters run followed by a required element (`/[\s\S]*<a/`). Both are quadratic with no nested quantifier; shapes are confirmed by the optional `recheck` oracle when installed and gated by `reportSecondDegreePolynomial`.

`no-improper-sanitization` now reports a same-file escaper that returns `s.replace(<pattern with < and >>, <lookup>)` when it is called inside a quoted attribute of a template literal and the pattern cannot match that quote.
