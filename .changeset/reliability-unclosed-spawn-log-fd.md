---
'eslint-plugin-reliability': minor
'oxlint-plugin-reliability': minor
---

feat(reliability): `no-unclosed-spawn-log-fd` reports a log fd from `fs.openSync` handed to a child in `stdio` and never closed in the parent (CWE-775). Seen in Chorus-AIDLC/Chorus#658 and alchaincyf/huashu-chrome#24. Not in `recommended` until a corpus run measures its precision.
