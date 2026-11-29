---
'eslint-plugin-nestjs-security': patch
---

fix: `no-missing-validation-pipe` recognises a Zod validation pipe through one `PipeRef` predicate instead of a name-keyed branch, with tests that pin the import-path boundary (nested and bare `nestjs-zod` namespace members are not pipes; a foreign `StandardSchemaValidationPipe` does not enforce a schema).
