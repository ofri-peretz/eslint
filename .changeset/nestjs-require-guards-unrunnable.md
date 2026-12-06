---
'eslint-plugin-nestjs-security': minor
---

`require-guards` reports `unrunnableGuard` when every guard on a route is one NestJS cannot run: a guard factory passed uncalled (`@UseGuards(RoleGuard)`) or a class with no concrete `canActivate` (an abstract token), read in the same file. Before nest 12.5.0 and 11.2.10 such routes served every caller.
