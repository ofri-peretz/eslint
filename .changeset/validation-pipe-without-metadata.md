---
'eslint-plugin-nestjs-security': minor
---

`no-missing-validation-pipe` reports `app.useGlobalPipes(new ValidationPipe())` when the project scan reads that the build emits no decorator metadata: without `design:paramtypes` the pipe validates nothing (NestJS 12.5.0 warns at startup). An `unknown` build reports nothing; `assumeDecoratorMetadata: true` silences it. The scan now reads a package that does not depend on `@nestjs/core` as `unknown`.
