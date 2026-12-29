---
'eslint-plugin-node-security': patch
---

fix(node-security): `no-weak-hash-algorithm` no longer recommends SHA-256 for a password.

A password hashed with MD5 or SHA-1 now gets its own message: use `crypto.scrypt` or argon2 with a random salt, and compare with `crypto.timingSafeEqual`. It offers no SHA-2 suggestion. What the rule reports is unchanged, and other hashes keep their message and suggestions.
