---
'eslint-plugin-node-security': patch
---

`no-ssrf` accepts a host check on a parsed URL when the request uses that URL's `href`.
