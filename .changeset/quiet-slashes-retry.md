---
'eslint-plugin-secure-coding': patch
---

`no-redos-vulnerable-regex` gains an opt-in `reportStartRetry` option (default `false`). When on, it reports a regex the engine retries from every start offset: an unbounded run that can end where `$` fails (`/\/+$/`, `/(.)\/+$/`) and a leading greedy all-characters run followed by a required element (`/[\s\S]*<a/`). Both are quadratic with no nested quantifier. It is opt-in because trimming short strings with `/\s+$/` is common; it also honours `reportSecondDegreePolynomial`, and the optional `recheck` oracle can veto a finding.

`no-improper-sanitization` now reports a same-file escaper that returns `s.replace(<pattern with < and >>, <lookup>)` when it is called inside a quoted attribute of a template literal and the pattern cannot match that quote.
