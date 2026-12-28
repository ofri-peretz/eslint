---
'eslint-plugin-node-security': patch
---

`no-self-signed-certs` now explains `NODE_TLS_REJECT_UNAUTHORIZED = '0'` in its own words: it turns certificate validation off for the whole process, and `NODE_EXTRA_CA_CERTS` is the way to trust a private certificate authority. What is reported does not change.
