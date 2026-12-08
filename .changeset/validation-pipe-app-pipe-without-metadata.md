---
'eslint-plugin-nestjs-security': minor
---

`no-missing-validation-pipe` also reports a ValidationPipe registered as an `APP_PIPE` provider (`useClass: ValidationPipe` or `useValue: new ValidationPipe()`) when the project scan reads that the build emits no decorator metadata. A `useFactory` provider is not followed.
