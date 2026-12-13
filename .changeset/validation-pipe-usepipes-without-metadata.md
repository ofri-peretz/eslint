---
'eslint-plugin-nestjs-security': minor
---

`no-missing-validation-pipe` reports `@UsePipes(ValidationPipe)` and `@UsePipes(new ValidationPipe())` on a handler or controller when the project scan reads that the build emits no decorator metadata, unless the pipe sets `expectedType`. Options it cannot read are left alone.
