---
'eslint-plugin-nestjs-security': patch
---

`require-guards` no longer reports routes that one file proves public. A decorator the file builds as `SetMetadata(<public key>, true)` from `@nestjs/common` now counts as a public marker, and a guard the file binds to `APP_GUARD` from `@nestjs/core` now counts as a global guard (a throttler still does not). The project scan only reads `*.module.ts`, `main.ts` and `bootstrap.ts`, so neither was visible to it.
