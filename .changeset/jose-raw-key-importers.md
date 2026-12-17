---
'eslint-plugin-jwt-security': patch
---

Treat jose 6.3's `importRawPublic` and `importRawSeed` as key factories. `importRawPublic` yields public key material, so verifying an HS* token against it is now reported as algorithm confusion, like `importSPKI`.
