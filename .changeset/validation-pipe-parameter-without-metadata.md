---
'eslint-plugin-nestjs-security': minor
---

`no-missing-validation-pipe` reports a parameter's own ValidationPipe (`@Body(new ValidationPipe())` or `@Body(ValidationPipe)`) when the project scan reads that the build emits no decorator metadata, unless the pipe sets `expectedType`. Options it cannot read (a reference, a spread, a computed key) are left alone.
