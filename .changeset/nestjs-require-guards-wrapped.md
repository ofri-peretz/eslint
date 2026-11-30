---
'eslint-plugin-nestjs-security': patch
---

`require-guards` no longer reports a route guarded by a project decorator that wraps `UseGuards`. `export function SuperUser() { return applyDecorators(UseGuards(JwtAuthGuard, SuperUserGuard)); }` is now followed to where it is written, in the same file or across relative imports and `export *` barrels, and its guards count as applied (so `requiredGuards` and the throttler-only rule still see them). A helper that guards on only some paths, sets metadata only, takes `UseGuards` from another package, or cannot be resolved (a path alias) is still not assumed to guard. Found on line/abc-user-feedback, which registers no global guard and guards its admin routes this way.
