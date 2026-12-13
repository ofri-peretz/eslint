---
title: no-missing-validation-pipe
description: 'The rule provides LLM-optimized error messages (Compact 2-line format) with actionable security guidance:'
tags: ['security', 'nestjs']
category: security
severity: medium
cwe: CWE-20
owasp: 'A03:2021'
autofix: false
---

> Require ValidationPipe for DTO input parameters

<!-- @rule-summary -->

The rule provides LLM-optimized error messages (Compact 2-line format) with actionable security guidance:
<!-- @/rule-summary -->

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
🔒 CWE-20 OWASP:A06 CVSS:7.5 | Improper Input Validation detected | HIGH [SOC2,PCI-DSS,HIPAA,GDPR,ISO27001]
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A06_2021/
```

### Message Components

| Component                 | Purpose                | Example                                                                                                                                                                                                                                                     |
| :------------------------ | :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Risk Standards**        | Security benchmarks    | [CWE-20](https://cwe.mitre.org/data/definitions/20.html) [OWASP:A06](https://owasp.org/Top10/A06_2021-Injection/) [CVSS:7.5](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description**     | Specific vulnerability | `Improper Input Validation detected`                                                                                                                                                                                                                        |
| **Severity & Compliance** | Impact assessment      | `HIGH [SOC2,PCI-DSS,HIPAA,GDPR,ISO27001]`                                                                                                                                                                                                                   |
| **Fix Instruction**       | Actionable remediation | `Follow the remediation steps below`                                                                                                                                                                                                                        |
| **Technical Truth**       | Official reference     | [OWASP Top 10](https://owasp.org/Top10/A06_2021-Injection/)                                                                                                                                                                                                 |

## Rule Details

This rule detects NestJS route handlers that accept DTO parameters without ValidationPipe, which can lead to injection attacks through unvalidated input.

## OWASP Mapping

- **OWASP Top 10 2021**: A03:2021 - Injection
- **CWE**: CWE-20 - Improper Input Validation
- **CVSS**: 8.6 (High)

## ❌ Incorrect

```typescript
@Controller('users')
class UsersController {
  @Post()
  create(@Body() dto: CreateUserDto) {
    // No validation - malicious input can pass through!
  }
}
```

## ✅ Correct

```typescript
import { UsePipes, ValidationPipe } from '@nestjs/common';

// Class-level validation
@Controller('users')
@UsePipes(new ValidationPipe())
class UsersController {
  @Post()
  create(@Body() dto: CreateUserDto) {}
}

// Or in main.ts (global)
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

## Options

| Option                    | Type      | Default | Description                                                                               |
| ------------------------- | --------- | ------- | ----------------------------------------------------------------------------------------- |
| `allowInTests`            | `boolean` | `true`  | Skip this rule in `*.test.*` / `*.spec.*` files                                           |
| `detectGlobalPipes`       | `boolean` | `true`  | Look for a globally registered ValidationPipe before reporting                            |
| `assumeGlobalPipes`       | `boolean` | `false` | Assume a global ValidationPipe exists even if none is found                               |
| `requireExplicitPipe`     | `boolean` | `false` | Require a per-handler pipe even when a global one is registered                           |
| `assumeDecoratorMetadata` | `boolean` | `false` | Assume the build emits decorator metadata even if the project scan reads that it does not |

```typescript
{
  // Skip rule in test files (default: true)
  allowInTests?: boolean;

  // Scan the project's module and bootstrap files for an app-wide pipe
  // (APP_PIPE / app.useGlobalPipes) and stay silent when one exists
  // (default: true)
  detectGlobalPipes?: boolean;

  // Assume a global pipe without scanning (default: false). It counts exactly
  // as a detected one: typed DTOs are covered, unvalidatable shapes are not.
  assumeGlobalPipes?: boolean;

  // Require an explicit per-route pipe even where a global one would validate
  // the input. Off by default: where a global pipe exists (detected or
  // assumed), the rule reports only shapes no ValidationPipe can validate —
  // missing annotation, any, unknown, object, inline type literals
  // (default: false)
  requireExplicitPipe?: boolean;

  // A global ValidationPipe (useGlobalPipes, or an APP_PIPE provider with
  // useClass or useValue) is reported when the project scan reads that the
  // build emits no decorator metadata (tsconfig without emitDecoratorMetadata
  // under nest/tsc): with no metatype the pipe validates nothing. So is a
  // parameter's own ValidationPipe, @Body(new ValidationPipe()), or a route's
  // @UsePipes(new ValidationPipe()), unless it sets expectedType. Set this
  // for a build the scan cannot see, or when every validated parameter has
  // its own
  // new ValidationPipe({ expectedType: Dto }) (default: false)
  assumeDecoratorMetadata?: boolean;
}
```

### What is reported

An input bound with `@Body()`, `@Query()` or `@Param()` on a controller route,
with no pipe on the parameter, no `@UsePipes(ValidationPipe)` on the handler or
controller, and:

- **no global pipe** (none detected, none assumed): reported whatever its type —
  a typed DTO is as unvalidated as `any` when nothing runs the validation. This
  is the ❌ example above.
- **a global pipe**: reported only when its shape carries no runtime class for
  the pipe to validate against (no annotation, `any`, `unknown`, `object`, an
  inline type literal) — or always, under `requireExplicitPipe`. The message
  then names the shape, not a missing pipe: the project has the pipe, and
  `@Body() { couponCode }: { couponCode: string }` gives it no class to read.

The parameter may be a name, a destructured object
(`@Body() { email, password }: LoginDto`), or either with a default value
(`@Body() dto: CreateDto = {}`) — all bind the same input.

### NestJS 12: a `schema` nothing enforces

NestJS 12 lets a parameter decorator carry a [Standard Schema](https://standardschema.dev/)
(Zod, Valibot, ArkType):

```typescript
@Post()
create(@Body({ schema: createUserSchema }) body: CreateUserDto) {}
```

The decorator only attaches the schema as metadata. It is enforced by
`StandardSchemaValidationPipe` and by nothing else — `ValidationPipe` never
reads it. So this rule reports a parameter that declares a `schema` when that
pipe runs nowhere it can see: not on the parameter
(`@Body({ schema, pipes: [StandardSchemaValidationPipe] })`), not in
`@UsePipes(StandardSchemaValidationPipe)` on the handler or controller, and no
global pipe detected or assumed. That holds for a scalar too:
`@Param('id', { schema: z.coerce.number().int() }) id: number` is a constraint
someone wrote and nothing applies.

The reverse is not validation either: `StandardSchemaValidationPipe` passes a
parameter with no `schema` straight through, so `@UsePipes(StandardSchemaValidationPipe)`
does not clear a plain `@Body() dto: CreateDto`.

An options object is not itself a pipe. Its `pipes: [...]` entries are; an
object with a `transform` member is (NestJS treats it as one); and an object
built from a spread or a computed key gets the benefit of the doubt.

One named value is not an object of them, so two keyed forms are never
reported: `@Param('id') id` is a URL path segment and always a string, and an
unannotated `@Query('page') page = 1` is validated exactly as much as
`page: string`. A `ValidationPipe` does nothing for a primitive either way;
reach for `ParseIntPipe`, `ParseUUIDPipe` or `ParseEnumPipe` when the value
must be more than a string. A keyed body field (`@Body('code') code`) is still
reported: it is whatever JSON the client sent.

A scalar (`string`, `number`, `boolean`, literal types) is coerced by the
framework and never reported. A `Parse*Pipe` in `@UsePipes` is not a
ValidationPipe. `ValidationPipe` is recognised however `@nestjs/common` was
imported (`import { ValidationPipe as VP }`, a namespace import).

## Recommended ValidationPipe Options

```typescript
new ValidationPipe({
  whitelist: true, // Strip non-decorated properties
  forbidNonWhitelisted: true, // Throw on extra properties
  transform: true, // Auto-transform to DTO types
});
```

## When Not To Use It

- If you have `app.useGlobalPipes(new ValidationPipe())` somewhere the cross-file
  scan cannot see, set `assumeGlobalPipes: true` — inputs no pipe can validate
  are still reported.

## Cross-File Detection

### Registered app-wide

The rule scans the project's module and bootstrap files and stays silent when it
finds an app-wide registration, so this is _not_ a false positive:

```typescript
// main.ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
```

A registration in a helper that `main.ts` (or `bootstrap.ts`) imports directly and calls (or imports for its side effects) counts too:

```typescript
// main.ts
import { setupApp } from './setup';
setupApp(app);

// setup.ts
export function setupApp(app: INestApplication) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
}
```

Only one hop is followed, and only project-local specifiers (`./`, `../`, `src/`, `@/`). An `import type`, a helper imported but never called, or a call that is commented out registers nothing and is not read.

Turn the scan off with `detectGlobalPipes: false` if you want the routes reported anyway.
What the scan still cannot resolve is a registration built at runtime or
supplied by a library — `assumeGlobalPipes: true` covers those.

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Conditional Pipe Application

**Why**: Pipes applied conditionally are not tracked.

```typescript
// ❌ NOT DETECTED - Conditional validation
if (process.env.NODE_ENV === 'production') {
  app.useGlobalPipes(new ValidationPipe());
}
```

**Mitigation**: Always apply validation unconditionally.

### A project decorator that wraps the pipe

A decorator your project writes around `UsePipes` counts as the pipe itself.
The rule follows it to its definition, in the same file or across relative
imports and `export *` barrels, and accepts it when every path out of it
returns `UsePipes(ValidationPipe)` or an `applyDecorators(…)` that includes one:

```typescript
// shared/pipes/use-validation.pipe.ts
export function UseValidationPipe(options?: ValidationPipeOptions) {
  return UsePipes(new ValidationPipe(options));
}

// users.controller.ts: not reported
@UseValidationPipe({ whitelist: true })
@Post()
create(@Body() dto: CreateUserDto) {}
```

A helper imported through a path alias (`@app/shared`) or from a package is out
of reach and is still reported; add a pipe the rule can see, or use
`assumeGlobalPipes` if a global one covers the route.
