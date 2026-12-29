---
'@interlace/eslint-devkit': minor
'eslint-plugin-prisma-security': patch
---

`prisma-security/no-unsafe-query` now checks `$queryRawUnsafe` and `$executeRawUnsafe` in files that never import Prisma, such as a route that gets its client from `require('./db')` or a workspace package. Only Prisma has those names. `createSqlInjectionRule` gains `uniqueToDriver` on a fragment sink for this.
