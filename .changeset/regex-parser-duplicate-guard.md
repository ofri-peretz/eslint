---
'eslint-plugin-secure-coding': patch
---

The vendored regex parser no longer checks `!this._unicodeMode` twice in one condition. The duplicate came in when regexpp's `strict` flag was folded into unicode mode. Behaviour is unchanged.
