---
'eslint-plugin-jwt-security': minor
---

`no-weak-secret` reports `allowShortSecret: true` of `@nestjs/authentication` 0.1.7 (on `JwtSigner`, `JwtVerifier`, `JwtBearerProvider`, a `super()` of a `JwtBearerProvider` subclass, and the `accessToken` of `AuthenticationModule.forRoot()`), naming the key's length when it is a literal. The new option `allowNestAuthShortSecret` turns it off for a secret other services already share.
