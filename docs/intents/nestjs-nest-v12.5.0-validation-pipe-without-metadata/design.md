# Design — a ValidationPipe with no parameter types validates nothing

Intent: [`intent.md`](./intent.md). **Status:** approved.

---

## Requirements

- **R1** The project scan records whether decorator metadata is emitted:
  `yes`, `no`, or `unknown`.
  _Built (night loop, 2026-12-07):_ `NestProjectContext.emitsDecoratorMetadata`,
  proven by the `scanProject — decorator metadata` block of
  `src/utils/project-context.test.ts`. Choices the open questions left: a
  `--noEmit` script is ignored; `nest-cli.json` with `"builder": "swc"` or
  `-b swc` reads `.swcrc`, and a `.swcrc` that does not set the flag is
  `unknown` (the Nest CLI turns it on by default); `tsconfig.build.json` wins
  over `tsconfig.json`. No rule reads the field yet.
- **R2** When it is `no` and a `ValidationPipe` without `expectedType` is the
  validation a rule would accept, the project gets a report.
  _Built for `app.useGlobalPipes(new ValidationPipe(…))` (night loop,
  2026-12-07):_ `validationPipeWithoutMetadata` in `no-missing-validation-pipe`,
  silenced by `assumeDecoratorMetadata`; proven by the `a global ValidationPipe
  on a build without decorator metadata` block of its test. The scan now reads
  a package with no `@nestjs/core` dependency as `unknown`: the repo's own
  fixtures sit in this plugin's package, whose `tsx` build helper read as `no`.
  _Built for the `APP_PIPE` provider (night loop, 2026-12-07):_
  `{ provide: APP_PIPE, useClass: ValidationPipe }` and `useValue: new
  ValidationPipe()`, proven by the `APP_PIPE without decorator metadata` block
  of the same test. A `useFactory` provider is not followed.
- **R3** `unknown` reports nothing.
  _Built with R2:_ the `metadata unknown: abstain` valid case.
- **R4** `new ValidationPipe({ expectedType: Dto })` on the parameter is accepted.
  _Built (night loop, 2026-12-08):_ a parameter's own `ValidationPipe` without
  `expectedType` (`@Body(new ValidationPipe())`, `@Body(ValidationPipe)`) is
  reported as `validationPipeWithoutMetadata` on a `no` build, and one with it
  is not; options passed by reference, spread or under a computed key abstain.
  Proven by the `parameter pipe without decorator metadata` block of the
  rule's test.
  _Built for `@UsePipes` (night loop, 2026-12-13):_ `@UsePipes(ValidationPipe)`
  or `@UsePipes(new ValidationPipe(…))` without `expectedType`, on a handler or
  a controller, is reported as `validationPipeWithoutMetadata` on a `no` build;
  it still silences the handler's `missingValidation` as before. An
  `expectedType` there is accepted: unlike the global pipe, it is a metatype
  the author chose for one route. Only the `@nestjs/common` export counts.
  Proven by the `UsePipes without decorator metadata` block of the rule's test.

## Design

Sketch only; the intent's open questions decide its shape.

`scanProject()` in `packages/eslint-plugin-nestjs-security/src/utils/project-context.ts`
first classifies the tool that runs the code, from `package.json` scripts and
config files: `nest`/`tsc` (reads `tsconfig.json`, plus `tsconfig.build.json`
when present), SWC (reads `.swcrc` `jsc.transform.decoratorMetadata`, which
emits metadata whatever `tsconfig.json` says), `tsx`/esbuild (emit none
whatever the flag says). It then sets `emitsDecoratorMetadata`: `no` only when
the tool is classified and its own setting establishes no metadata (a readable
`tsconfig.json` with no `extends` that leaves the flag off under `tsc`, any
`tsx`/esbuild entry). Several tools, an unrecognised one, or an unreadable
setting is `unknown`.

New report, in `no-missing-validation-pipe`: `validationPipeWithoutMetadata`, on
`app.useGlobalPipes(new ValidationPipe())` in the bootstrap file, or on the
`APP_PIPE` provider. One report per registration, not per handler.

Parameter-scoped validation (R4): a parameter decorated
`@Body(new ValidationPipe({ expectedType: Dto }))` is validated after the global
pipe, whatever the metadata. The rule reads each controller file it lints; the
registration report stays, because the scan cannot see every handler at once,
but each handler whose body/query/param arguments all carry such a pipe gets no
per-handler finding, and the report's text names the per-parameter pipe as the
fix. A project that validates every parameter that way silences the
registration with `assumeDecoratorMetadata`; the docs say so.

```ts
// tsconfig.json: { "compilerOptions": { "experimentalDecorators": true } }
app.useGlobalPipes(new ValidationPipe({ whitelist: true })); // reported
```

Removed reports: none.

Silencing: turn decorator metadata on in the tool that runs the code, give each
validated parameter its own `new ValidationPipe({ expectedType: Dto })`, or a
new boolean option `assumeDecoratorMetadata` for builds the scan cannot read. An
`expectedType` on the global pipe is not a fix: NestJS uses it as the metatype
of every parameter, so every other DTO's constraints go unchecked or valid
requests are rejected; it does not silence the report.

Fidelity model: `no_missing_validation_pipe.qnt` gains a `Metadata` dimension
(`On | Off | Extends | Unreadable`) crossed with the global-pipe registration.

_Built in part (night loop, 2026-12-13):_ `MetaOn | MetaOff`, crossed with every
route pipe. `MetaOn` sets `assumeDecoratorMetadata`; `MetaOff` lints inside a
temp project whose build is plain `tsc` with no `emitDecoratorMetadata`. Before
this, the harness linted from the repo root, so the rule's metadata verdict came
from the checkout it ran in. #2051 and #2079 each failed Fidelity (nestjs-security)
with 7638 false positives, and both merged because the check is not required.
`Extends | Unreadable` (both `unknown`, so never reported) and the
`APP_PIPE` registration remain unmodelled: the harness disables the cross-file scan.

## Verification

`npx vitest run --config vitest.config.mts src/utils/project-context.test.ts src/rules/no-missing-validation-pipe`
in the plugin; then fidelity, mutation and the corpus scan as in the intent.

## Rejected alternatives

- **Report every handler.** The fix is one build setting; hundreds of reports
  for it teach the reader to disable the rule.
- **Follow `extends` into `node_modules`.** Unbounded reads for a flag most
  projects set locally; `unknown` is the honest answer there.
- **Leave it to NestJS's own warning.** It exists only from 12.5.0 and 11.2.10,
  is a log line at startup, and the peer range still admits NestJS 9.

## Out of scope

`import type { Dto }` on a validated parameter, which erases the metatype for
one parameter on any build: a different defect with a per-parameter fix.
Constructor injection without metadata.
