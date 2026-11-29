---
'eslint-plugin-nestjs-security': patch
---

fix: `no-missing-validation-pipe` no longer reports routes validated by a Zod pipe. `@UsePipes(new ZodValidationPipe(schema))` (handler or controller, directly, through a local instance, `applyDecorators` or a helper) now counts, decided by the import from `nestjs-zod` or `@anatine/zod-nestjs`, never by the name alone.
