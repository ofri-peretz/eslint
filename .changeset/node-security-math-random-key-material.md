---
'eslint-plugin-node-security': minor
---

`no-math-random-crypto` also reports a `Math.random()` draw passed as the key, IV or salt of a `node:crypto` call (`createHmac`, `createCipheriv`, `pbkdf2`, `scrypt`, `hkdf`, …), whatever the value is named.
