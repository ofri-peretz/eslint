# eslint-plugin-maintainability

All notable changes to `eslint-plugin-maintainability` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 4.9.0

### Minor Changes

- **✨ Feature** — twenty maintainability rules close gaps against eslint-plugin-unicorn: `no-unnecessary-nested-ternary`, `no-unnecessary-parameters`, `no-unnecessary-polyfills`, `no-unnecessary-slice-end`, `no-unnecessary-splice`, `no-unnecessary-string-trim`, `no-unused-builtin-method-return`, `no-unused-iterator-helper`, `no-unused-properties`, `no-useless-boolean-cast`, `no-useless-coercion`, `no-useless-collection-argument`, `no-useless-compound-assignment`, `no-useless-delete-check`, `no-useless-error-capture-stack-trace`, `no-useless-fallback-in-spread`, `no-useless-iterator-to-array`, `no-useless-length-check`, `no-useless-logical-operand`, `no-useless-recursion`.
- **✨ Feature** — add 19 rules covering `eslint-plugin-unicorn` and `eslint-plugin-sonarjs` checks: `no-useless-switch-case`, `max-lines`, `max-lines-per-function`, `no-unused-function-argument`, `no-useless-spread`, `no-useless-template-literals`, `no-useless-set-construction`, `no-unused-vars`, `no-dead-store`, `unused-import`, `no-useless-concat`, `no-useless-else`, `no-useless-override`, `no-small-switch`, `no-redundant-optional`, `function-return-type`, `no-return-type-any`, `no-selector-parameter`, `no-useless-intersection`.

## 4.8.0

### Minor Changes

- **✨ Feature** — twenty maintainability rules close gaps against eslint-plugin-unicorn: `no-unnecessary-nested-ternary`, `no-unnecessary-parameters`, `no-unnecessary-polyfills`, `no-unnecessary-slice-end`, `no-unnecessary-splice`, `no-unnecessary-string-trim`, `no-unused-builtin-method-return`, `no-unused-iterator-helper`, `no-unused-properties`, `no-useless-boolean-cast`, `no-useless-coercion`, `no-useless-collection-argument`, `no-useless-compound-assignment`, `no-useless-delete-check`, `no-useless-error-capture-stack-trace`, `no-useless-fallback-in-spread`, `no-useless-iterator-to-array`, `no-useless-length-check`, `no-useless-logical-operand`, `no-useless-recursion`.

## 4.7.4

### Patch Changes

- **🐛 Fix** — `nested-complexity-hotspots`: a function body now starts a new nesting context (callbacks no longer inherit the depth of the code around the call), and a `try` nested too deep is reported.

## 4.7.3

### Patch Changes

- **🐛 Fix** — `no-duplicate-string` no longer reports in test and example files, where repeated titles, fixtures and assertion messages are intended. Set `ignoreTestFiles: false` to report there too.

## 4.7.2

### Patch Changes

- **🐛 Fix** — Fewer false positives found on 15 real repos: no-commented-code skips prose that opens with if/return/a call, no-nested-then sees later chain links and intermediate-function locals, identical-functions skips subclass constructors, no-misleading-unbraced-body skips minified code.

## 4.7.1

### Patch Changes

- **🧹 Refactor** — `no-unnecessary-array-flat-map` drops a null check that only produced equivalent mutants; no behaviour change.

## 4.7.0

### Minor Changes

- **✨ Feature** — ten maintainability rules close gaps against eslint-plugin-unicorn: `no-redundant-comparison`, `no-repeated-call-wrappers`, `no-unnecessary-array-flat-depth`, `no-unnecessary-array-flat-map`, `no-unnecessary-array-splice-count`, `no-unnecessary-await`, `no-unnecessary-boolean-comparison`, `no-unnecessary-default-arguments`, `no-unnecessary-fetch-options` and `no-unnecessary-global-this`.

## 4.6.0

### Minor Changes

- **✨ Feature** — four maintainability rules close gaps against eslint-plugin-sonarjs and eslint-plugin-unicorn: `no-redundant-assignment`, `max-nested-calls`, `no-intermediate-array-in-for-of` and `no-outer-scope-in-isolated-function`.

## 4.5.0

### Minor Changes

- **✨ Feature** — Add eight sonarjs-parity rules, each in `recommended` at `warn`: `expression-complexity`, `max-switch-cases`, `no-duplicate-string`, `no-nested-assignment`, `no-nested-functions`, `no-nested-switch`, `no-nested-template-literals` and `no-redundant-boolean`.

## 4.4.0

### Minor Changes

- **✨ Feature** — three promise rules now report what eslint-plugin-promise reports, so each may report more on upgrade (see each rule's "Behaviour" section). `no-double-promise-settle` follows every path through the executor (branches, loops, `switch`, `try`/`catch`/`finally`, nested callbacks) and passes all 31 of `no-multiple-resolved`'s cases. `no-redundant-promise-wrap` also reports `Promise.resolve`/`Promise.reject` returned from `.then(ok, err)` and `.catch` handlers: 51/51 of `no-return-wrap`. `no-unhandled-promise` treats `p["catch"](h)` as `.catch`, ignores Cypress `cy` chains and reports an empty `.then` rejection handler: 31/43 of `catch-or-return`, the rest deliberate (a two-argument `.then` counts as handled).

## 4.3.1

### Patch Changes

- **🐛 Fix** — stop corpus false positives in no-same-value-returns and no-same-line-if

  `no-same-value-returns` no longer flags a parameter returned by an anonymous pipeline step or hook, or a variable rewritten inside a loop. `no-same-line-if` no longer flags `} if` after an `if` that always returns, throws, breaks or continues.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.5.7`

## 4.3.0

### Minor Changes

- **✨ Feature** — Add three rules from the quality gap, each in `recommended` at `warn`:

  - `maintainability/no-same-line-if`: an `if` that starts on the line where the previous multi-line `if` ended (sonarjs `no-same-line-conditional`).
  - `maintainability/no-misleading-unbraced-body`: a statement indented as if it were inside the unbraced `if` or loop body above it (sonarjs `no-unenclosed-multiline-block`).
  - `maintainability/no-same-value-returns`: a function whose every `return` gives the same constant or the same unchanged local (sonarjs `no-invariant-returns`).

## 4.2.0

### Minor Changes

- **✨ Feature** — five rules for promise combinators, listener removal and nesting. In reliability's `recommended` as errors: `no-await-in-promise-combinator` (`Promise.all([await a, b])` runs the awaited one first, not in parallel), `no-single-promise-combinator` (`Promise.all([p])` wraps one promise for nothing) and `no-inline-listener-removal` (`removeEventListener('x', () => …)` removes nothing). In maintainability's `recommended` as warnings: `no-redundant-promise-wrap` (`return Promise.resolve(x)` inside an async function) and `prefer-merged-if` (an `if` whose only statement is another `if`). They match unicorn/no-await-in-promise-methods, no-single-promise-in-promise-methods, no-invalid-remove-event-listener and no-useless-promise-resolve-reject, and sonarjs/no-collapsible-if.

  no-then-property also reports `export * as then from '...'`, a namespace re-export that makes the module thenable.

## 4.1.0

### Minor Changes

- **✨ Feature** — Add five rules from the quality gap, each in `recommended` at `warn`:

  - `maintainability/prefer-direct-boolean-return`: return the condition instead of `if (c) return true; return false;`.
  - `maintainability/no-redundant-jump`: a `return;` or `continue;` that is already the last statement.
  - `maintainability/no-negated-comparison`: `!(a === b)` where a direct operator exists.
  - `conventions/no-blanket-eslint-disable`: an `eslint-disable` comment that names no rule (ESLint only).
  - `conventions/no-empty-file`: a source file with no code.

## 4.0.8

### Patch Changes

- **🐛 Fix** — no-silent-errors accepts a two-word reason in an empty catch

  With `allowWithComment`, a comment inside an empty catch counted as an explanation only when it matched one of the keywords or ran to three words of prose. `// pre-init — skip` was reported, because the dash is not a word, while a bare `// ignore` passed on the keyword list. Two words that do not open with a placeholder (`todo`, `handle`, `empty`, `nothing`, ...) now count. A single non-keyword word (`// skip`) and a placeholder (`/* handle later */`) still report. The same rule in `eslint-plugin-maintainability` gets the same change. Fixes #1554.

- **📚 Docs** — rule descriptions no longer end mid-sentence (no-unhandled-promise, require-max-steps)
- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.2.0`

## 4.0.7

### Patch Changes

- **🐛 Fix** — AGENTS.md lists the rules in no preset by name on one line (README.md describes each), so the file an agent loads stays inside its guidance budget.

## 4.0.6

### Patch Changes

- **🐛 Fix** — stop reporting re-thrown errors and the classic module wrapper

  `no-missing-error-context` accepts `throw res.error` / `throw this.reason`. `no-unreadable-iife` accepts the classic `(function () { ...; module.exports = x; }());` module wrapper.

## 4.0.5

### Patch Changes

- **🐛 Fix** — `no-silent-errors` accepts a catch that says why it is empty

  Defaults `allowWithComment` to `true`, as ESLint core `no-empty` does. A comment inside the block that gives a reason in prose (three or more words, not a placeholder), or a same-line comment after the closing brace, documents the catch. A bare `catch {}`, `// Empty` and `/* handle later */` still report. Set `allowWithComment: false` to restore the old behaviour.

## 4.0.4

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

## 4.0.3

### Patch Changes

- **📚 Docs** — ship an AGENTS.md that tells AI assistants how to enable the plugin and what each preset catches

  Generated from the package's own presets and rules, so it cannot drift. `eslint-plugin-secure-coding`: the README no longer shows `...configs.recommended` spread into an array, which threw "not iterable".

## 4.0.2

### Patch Changes

- **📚 Docs** — npm descriptions lead with what people search for

  Each description now opens with the search phrase, such as "ESLint NestJS security rules — …" instead of "ESLint plugin for NestJS security — …". npm search ranks that opening phrase above download counts, so the old wording kept these packages out of the results for searches like "eslint security". The oxlint-plugin-* aliases open the same way, with "Oxlint". No rule or code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.4`

## 4.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.1`

## 4.0.0

### Major Changes

- **💥 Breaking** — requires Node 22.13 or later; Node 18 and 20 are end-of-life

  `engines.node` is now `>=22.13.0` (was `>=18.0.0`). Node 22.13, 24 and 26 are the versions tested. Stay on the previous major if you cannot leave Node 18 or 20 yet.

  ## Migration

  Run your linter on Node 22.13 or later, or pin the previous major until you can:

  ```sh
  # Before: any Node 18+
  node --version   # v20.x
  # After: Node 22.13+ (24 and 26 are also tested)
  nvm install 22 && nvm use 22   # or 24, or 26
  ```

  Nothing in your ESLint or oxlint config changes.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.0`

## 3.3.1

### Patch Changes

- **🐛 Fix** — rules now decide by code structure, found by the new Quint fidelity models.

  - `error-message`, `no-missing-error-context`, `no-silent-errors`, `no-unhandled-promise`: brought in line with the same rules in `eslint-plugin-reliability`. A local class named `Error` is not the built-in; `new Error(undefined)`, an empty template-literal message and `globalThis.Error()` are reported; a thrown object or a subclass that supplies its own message is not reported for missing context, while a plain class named `*Error` is; a promise started inside `try` without `await` is unhandled.
  - `consistent-function-scoping`: capture is decided by the scope manager. A helper's own `const factor` no longer reads as the outer `factor`, and a helper typed with a type the enclosing function declares is not reported (moving it would not compile).
  - `cognitive-complexity`: recursion is a call that reaches the function's own binding. A local that shares the function's name no longer counts; an arrow or function expression bound to a `const` calling itself does.
  - `no-nested-ternary`: a ternary in the test position, or behind `as` / `satisfies` / `!` / `<T>`, is nesting.
  - `max-parameters`: `ignoreConstructors` skips class `constructor`s, and `ignoreOverriddenMethods` (previously ignored) skips members marked `override`.
  - `nested-complexity-hotspots`: turning `countConditionals` or `countLoops` off no longer crashes the lint run; `do...while` loops are reported.
  - `no-unreadable-iife`: reports only past the documented limits (`maxStatements`, `maxDepth`). A short IIFE holding a single `if` / `try`, a helper or three parameters is not reported; a value-returning IIFE is not held to `maxStatements` under `allowReturningIIFE`; IIFEs invoked through `.call` / `.apply` are checked.
  - `identical-functions`: a reformatted copy (different line breaks and comments) matches exactly, also at `similarityThreshold: 1`.
  - `no-lonely-if`: `allow` no longer switches the rule off for a file whose text contains a listed string; it has no effect.

  Placeholder docs (`max-parameters`, `nested-complexity-hotspots`, `no-unreadable-iife`) now state the contract; the others document their options.

## 3.3.0

### Minor Changes

- **✨ Feature** — every rule runs natively on oxlint and Vite+, published as `oxlint-plugin-<name>` too

  - **`oxlint-plugin-<name>`**: each plugin now has an oxlint-native twin on npm,
    for installs from oxlint or Vite+ (`lint.jsPlugins: ['oxlint-plugin-<name>']`
    in `vite.config.ts`). It re-exports the same rules under the same
    `<name>/<rule>` IDs, at the same version, and does not install ESLint.
  - **`createOnce`**: 457 of 473 rule definitions are written in oxlint's
    `createOnce` shape, with per-file state reset in `before()`. ESLint runs the
    same rule object through a `create` the devkit derives from it, so ESLint
    behaviour is unchanged: every existing test passes, and oxlint parity on the
    benchmark corpus stays at 100% (3,932 shared findings, none on one engine
    only). The remaining 16 are listed, with reasons, in
    `.agent/create-rule-allowlist.json`.
  - **`meta.interop.runtimes`**: every rule now states where it is known to
    behave identically. `['eslint', 'oxlint']` means its own test suite passes
    on oxlint's RuleTester as well as ESLint's, and the tests enforce that on
    every run; type-aware rules stay `['eslint']`. The ESLint-only rules and the
    reason for each are listed in `docs/oxlint-runtimes.md`.

### Patch Changes

- **🐛 Fix** — ESLint is now an optional peer, so oxlint and Vite+ installs stop pulling it in

  npm 7+ installs a required peer automatically. Every plugin, and the shared
  devkit, declared `eslint` as a required peer, so installing a plugin for
  oxlint or Vite+ installed ESLint as well. Measured 2026-10-25:
  `npm i eslint-plugin-postgresql-security` added 79 packages, eslint@10.13.0
  among them; with the peer skipped it added 2. The peer is now marked
  optional. npm still checks the version range whenever ESLint is installed,
  so ESLint users see no change.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.21.0`

## 3.2.17

### Patch Changes

- **🐛 Fix** — `consistent-function-scoping` no longer reports functions already at module scope inside a literal

  An arrow or function expression inside a module-level array or object literal — an
  `it.each` table, `export const steps = [function first() {}]` — was told to move to
  module scope, the scope it was already in. The module-scope guard only stepped over
  binding wrappers and stopped at the `ArrayExpression`. It now also steps over array
  elements and object property values; a function in a literal inside another function
  still reports.

- **🐛 Fix** — `cognitive-complexity` charges conditionals inside JSX

  The scoring walk followed a fixed child-key list with no JSX keys, so it stopped at
  every JSXElement and JSXFragment: `cond && <X />`, `a ? <A /> : <B />` and conditionals
  in attribute values scored 0, although the docs charge +1 for `? :` and for each
  `&&`/`||` sequence. The walk now descends through `children`, `openingElement` and
  `attributes`, so a component's markup is scored like the rest of its body.

## 3.2.16

### Patch Changes

- **🐛 Fix** — `ignoreInTests` now skips `.test`/`.spec` files with `.mjs`, `.cjs`, `.mts` and `.cts` extensions.

  Eight rules matched test files with `/\.(test|spec)\.(ts|tsx|js|jsx)$/`, so a
  `foo.test.cjs` or `foo.spec.mts` was linted as production code despite
  `ignoreInTests` defaulting to `true`. They now use `/\.(test|spec)\.[cm]?[jt]sx?$/`,
  the pattern reliability adopted in #1080: `no-commented-code`, `no-silent-errors`,
  `no-missing-error-context`, `no-external-api-calls-in-utils`,
  `no-missing-aria-labels`, `no-keyboard-inaccessible-elements`,
  `no-unnecessary-rerenders` and `react-render-optimization`.

## 3.2.15

### Patch Changes

- **🐛 Fix** — five FP/FN rule defects found by the burgee sweep

  Each was adversarially verified against the rule's own documented contract
  before a line was changed.

  - `react-features/hooks-exhaustive-deps`: the hook callback's own parameters
    were reported as missing dependencies, and the suggestion's fixer rewrote
    working code into a `ReferenceError`.
  - `secure-coding/no-redos-vulnerable-regex`: `(?:a|a)+` escaped the
    identical-alternatives detector because its regex swallowed the `?:`, and
    every `/v` pattern using a `\p{...}` escape was silently dropped as
    "unparseable" because `unicodeSets` never reached the analyser.
  - `secure-coding/detect-object-injection`: a counter declared in a `for` head
    was cleared on its declaration alone, so reassigning it from user input
    inside the loop body went unreported. The same reassignment now also
    disqualifies an Array-callback index parameter (`(v, i) => { i = k; … }`).
  - `reliability/no-unhandled-promise` and the `maintainability` fork of the same
    rule: appending `.finally(cleanup)` silenced the chain, though `.finally`
    does not handle a rejection. A handler-less
    `.catch()` / `.catch(undefined)` / `.catch(null)` no longer counts as
    handling the chain either.

- **🐛 Fix** — `cognitive-complexity` charges an `else if` a flat +1 instead of a nesting increment

  A nested `else if` was scored `1 + nesting`, the same as a brand-new nested `if`. The docs' Complexity Factors table charges "Conditionals | +1 | `if`, `else if`", and RSPEC-3776, which the docs cite, adds no nesting increment for `else if`. Only the head `if` of a chain now pays for its depth.

## 3.2.14

### Patch Changes

- **🐛 Fix** — `no-unhandled-promise` dropped `ignoreInTests` on `.mts` / `.cts` / `.mjs` / `.cjs`

  The predicate was `/\.(test|spec)\.(ts|tsx|js|jsx)$/` — an alternation that never learned about the ESM and CommonJS module extensions. The same source body, with only the filename varied at default options:

  ```text
  c.test.ts  -> 0 reports      c.test.mts -> 1 report
  c.test.tsx -> 0 reports      c.test.cts -> 1 report
  c.test.js  -> 0 reports      c.test.mjs -> 1 report
  c.test.jsx -> 0 reports      c.test.cjs -> 1 report
  ```

  A default-on option silently stopped applying, with no signal to the user, on a HIGH-severity CWE-tagged rule. `.test.mjs` and `.test.mts` are ordinary in `"type": "module"` packages and under Node's native test runner; this repo ships one itself in `eslint-formatter-sarif`.

  The documented contract is ecosystem-wide and extension-agnostic: `scripts/document-rule-options.ts` defines `ignoreInTests` once, for every plugin, as "Skip this rule in `*.test.*` / `*.spec.*` files", and the devkit implements that as `[cm]?[jt]sx?`.

  Both copies now read `/\.(test|spec)\.[cm]?[jt]sx?$/` — byte-for-byte the extension tail of the devkit's own `TEST_BASENAME`. The two rules are separate drifted files rather than a shared module, so each was fixed.

  Deliberately **not** switched to the devkit's `isTestFilePath` helper: that also exempts `fixture|mock|e2e-spec|stories|story` basenames and whole test _directories_, which would silence the rule on `.stories.ts` and on everything under `__tests__/`. That is a much larger behavior change than the extension defect being fixed here, and it is unmeasured. A comment at both sites records the reasoning so the next reader does not helpfully swap the helper in.

  Roughly a dozen other rules across the repo still hand-roll the same stale alternation; they are out of scope here and noted for a separate pass.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.6`

## 3.2.13

### Patch Changes

- **🐛 Fix** — `identical-functions` normalisation no longer erases or skips distinguishing text

  Nested literal placeholders are restored until none remain: a backticked word
  inside a quoted string was stashed twice and never expanded, so bodies
  differing only there compared identical. The object-key guard no longer
  swallows ternary consequents or TypeScript type annotations, which had stopped
  every annotated declaration from having its bindings renamed.

## 3.2.12

### Patch Changes

- **🐛 Fix** — four false positives found by sweeping the plugins over a real corpus

  Each was minimized to a standalone snippet, reproduced under `RuleTester`, and
  then argued against by an independent reviewer before any code changed. Three
  further candidates were rejected at that gate and are not in this release.

  **`no-missing-error-context` (reliability + maintainability)** — a message bound
  to a `const` one line above the `throw` reported "Thrown error missing message",
  which is false about the node:

  ```ts
  const message = 'The importMeta option is required.';
  throw new TypeError(message); // REPORTED
  ```

  `isProvablyString` already walks through `??`, `||`, `?:` and `+`; it now also
  resolves a single `const` definition. `const m = someVar`, a reassigned `let`,
  and `const m = ''` still report.

  **`require-render-return` (react-features)** — detection was the method name and
  nothing else, so any class with a `render` method — a terminal painter, a canvas,
  a template engine — drew a CRITICAL "must return a value" for a method whose
  contract is to return nothing. Now gated on the React superclass check the
  sibling rules already use.

  **`detect-object-injection` (secure-coding)** — `xs.forEach((v, i) => { dst[i] = v })`
  drew CVSS 9.8 on a key ECMA-262 guarantees is a Number, while the identical
  `for` counter was silent. The exemption is gated on the receiver being provably
  an Array: `Map`, `Set`, `Headers`, `FormData` and `URLSearchParams` pass a string
  KEY in that slot and still report.

  **`no-console-spaces` (conventions)** — the fixer deleted newlines from program
  output. `console.log('code=%j\n', code)` was rewritten to drop the `\n`, which
  reaches stdout; `util.format` appends the inter-argument space _after_ a trailing
  newline rather than absorbing it. The predicate and the fixer are both narrowed
  to the literal space that separator actually inserts.

- **🐛 Fix** — `consistent-function-scoping` told a module-scope function to move to module scope

  A function bound by assignment rather than by declaration was reported even when it already sat at the top level of a module:

  ```ts
  export const control = (): number => 1; // silent — correct
  api.direct = (): number => 1; // REPORTED "can be moved to higher scope"
  ```

  Same scope, same body, same capture set — the verdict turned purely on how the binding was spelled. Both arms of a module-scope ternary, and a module-scope logical fallback, reported for the same reason.

  The rule's fix text is "Move function declaration to module scope" and its doc says "Move functions to the highest possible scope". Module scope _is_ the highest, so the advice was impossible to act on. The rule already holds the principle — its own guard is commented "Already at the top scope, so there is nowhere to move it" — but the walk that reaches it only stepped over `VariableDeclarator`, `VariableDeclaration` and the four TypeScript type operators, so an `AssignmentExpression`, `ConditionalExpression` or `LogicalExpression` stopped it short of `Program`.

  This is the same defect as the type-operator case that guard was previously extended for, one node type over. `ExpressionStatement`, `AssignmentExpression`, `ConditionalExpression` and `LogicalExpression` join `BINDING_WRAPPERS`: like the declarator and the type operators, they can sit between a function and its scope without moving it.

  Surfaced at burgee `packages/burgee/src/yargs-parser.ts:899`, two lines below a function expression in the same scope that the rule correctly left alone.

  Deliberately narrow: this only affects whether the walk reaches `Program`. A function nested inside another function still meets a function or block ancestor first, so it still reports — pinned by the 51 pre-existing cases in the rule's test file, every one of which is a nested function and all of which still pass.

  Four fixtures failed before the fix and pass after.

- **🐛 Fix** — three false positives found by sweeping the plugins over a real corpus

  Each was minimized to a standalone snippet, reproduced mechanically, and then
  argued against by an independent reviewer that saw only the snippet and the
  rule's own docs. Two further candidates were rejected at that gate — one whose
  minimization would not reproduce, and one where the reviewer measured the
  proposed fix at 0 true positives out of 1 report and sent it back as a
  documentation defect instead. Neither is in this release.

  **`detect-object-injection` (secure-coding)** — the fix this rule's own docs
  prescribe drew CVSS 9.8 when it was bound to a name rather than used as an
  expression:

  ```ts
  const assigned = Object.assign(Object.create(null), src);
  assigned[key] = 1; // REPORTED
  ```

  `Object.assign` returns its first argument and never invokes `SetPrototypeOf`,
  so the binding holds the null-prototype target; a `__proto__` key in the source
  lands as an inert own data property. The rule already certified that expression
  as prototype-less when it was the assign _target_, then reported it one
  statement later as the indexed object. Plain `{}` targets, parameter targets and
  the two-step primitive `a[k1][k2] = 1` all still report.

  **`exports-last` (import-next)** — a file whose every statement is an export
  reported its own last-but-one line, telling `export default function a() {}` to
  "move this export to the end of the file" with nothing non-export after it.
  Declaration-exports were being reclassified as non-exports to exempt them from
  being reported, which also made each one a positional wall for the exports
  before it. Upstream `eslint-plugin-import`, which this rule links as its
  documentation, treats a declaration-export as an export unconditionally.

  **`cognitive-complexity` (maintainability)** — a factory whose own body is a
  single `return` was scored at its returned closure's complexity and reported
  alongside it, so one piece of code drew two HIGH findings and the one on the
  factory advised "Extract logic to helpers" about a body that was already
  nothing but a helper. The traversal descended into nested functions, charging
  their points to every enclosing function; since each nested function is already
  visited and reported independently, the descent only inflated ancestors. This
  matches SonarQube RSPEC-3776, which reports a function's own complexity and
  keeps the aggregate in a metrics sink.

## 3.2.11

### Patch Changes

- **🐛 Fix** — `consistent-function-scoping` was silent on a helper capturing only a module-level `const`

  `getOuterScopeVariables` unioned every scope below the current one, module scope included, so a nested helper whose only outer reference is a module binding looked captured and the report was withheld. But module scope is the destination the rule suggests moving to — a binding that lives there is equally in scope after the move and cannot be what prevents it.

  The rule already knew this: `Program()` deliberately declines to register module-level `function` declarations, with a comment citing burgee `yargs/usage.ts:247`. The `VariableDeclaration` visitor registered module-level `const`/`let` anyway, so the identical helper was reported or suppressed purely by spelling — `function getText(){}` reported, `const SRGB_MAX = 255` silent.

  Module scope is now dropped alongside the enclosing one. Bindings from any function scope in between are still counted, so a genuine closure stays silent — pinned by a new valid fixture taken from burgee `packages/flagstaff/src/table.ts:147`, where the captured binding really is local to the enclosing function. Found on burgee `packages/roundel/src/theme.ts:98`, `:131` and `:178`. Nothing pinned the old suppression; on burgee the rule goes 22 to 36 reports, all 14 additions genuinely movable and none lost.

- **🐛 Fix** — `identical-functions` compared comment prose as code, hiding duplicates behind a one-line `/* */`

  `normalizeBody` stashes regex literals before it strips comments, and its pattern was anchored to positions that include `{` and `;`. A single-line `/* text */` sitting after either one satisfied the regex-literal alternative — `*text*` contains no `/`, `\`, newline or `[` — so it was stashed as a pattern, skipped by the comment stripper that runs next, and restored verbatim into the string the similarity score is computed over. Comment text then decided the verdict: two byte-identical bodies carrying different remarks stopped being duplicates, while the same comments written as `//`, spread across two lines, or placed after `)` left the finding intact. Editing one character of comment prose moved the score off 100%, which is what proves the bytes were inside the comparison.

  The rule's own documented ❌ Incorrect example stops reporting once each function gains one differing single-line block comment.

  The fix narrows only the first character of the pattern to exclude `*`, per `RegularExpressionFirstChar` in ECMA-262: a regex literal can never open with `*`, which is exactly what makes `/*` a comment opener. Stripping comments earlier is not available as a fix — strings are stashed first precisely so that a `//` inside one survives, and a pattern such as `/https:\/\//` would lose its tail to the line-comment stripper.

  Surfaced against the burgee corpus, where a group of three byte-identical no-op interface implementations reported only two members; the third was excluded because its comment read `/* nothing to initialise */` rather than `/* nothing to merge */`.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.5`

## 3.2.10

### Patch Changes

- **🐛 Fix** — `cognitive-complexity` charges a homogeneous run of logical operators once, not once per operator. The docs' Complexity Factors table scores logical operators "+1 | `&&`, `||` (sequence breaks)" — a run costs one point and only a break in the run starts the next — but every `LogicalExpression` node was charged, so `a && b && c && d` cost 3 where the table says 1. That inflated every `&&`-heavy function against an unchanged Sonar-default threshold of 15. Mixed runs such as `a && b || c` still cost 2, as two sequences should.
- **🐛 Fix** — `identical-functions` no longer groups a function with a closure nested inside it. An outer function whose body is largely one call taking an inline callback shares almost all its text with that callback, so the pair cleared the similarity threshold by construction — but they are one implementation, and "extract to a reusable function" is impossible advice, because lifting a closure out of its own parent removes no code. A triple-nested `forEach` was reported as "3 duplicates" of itself. Removes 6 of burgee's 24 findings for this rule.

## 3.2.9

### Patch Changes

- **🐛 Fix** — FP/FN sweep against the burgee corpus — three confirmed rule defects.

  - `no-silent-errors` (maintainability + reliability): `allowWithComment` only examined
    comments above the `catch` keyword, so the canonical placement — the explanation
    inside the block — could not satisfy it. The above-the-catch window is kept and a
    range-scoped scan of the block is added beside it.
  - `consistent-existence-index-check` (conventions): an undocumented parent-type
    allowlist withheld the one autofix the docs promise whenever the call was nested
    (under `!`, inside `&&`, as an argument, array element, or conditional branch).
    Recovers 14 withheld autofixes on the corpus.
  - `no-unnecessary-rerenders` (react-features): a multi-line prop was interpolated raw
    into the message, breaking the documented first line down to the bare token `⚡ {`.
    Whitespace is now collapsed before truncation.

## 3.2.8

### Patch Changes

- **🐛 Fix** — `consistent-function-scoping` no longer reports a function that captures a sibling function declared in the same scope. Hoisting makes the sibling reachable from the outer scope, so the inner function cannot be moved there without breaking the reference — the rule was recommending a move that does not compile.

## 3.2.7

### Patch Changes

- **🐛 Fix** — `no-silent-errors`'s `allowWithComment` no longer disarms the rest of the file

  The proximity check had no lower bound: for a comment _below_ the catch,
  `catchStart.line - comment.loc.end.line` is negative, which satisfies `<= 2` at any
  distance. One stray `// TODO` or `// legacy` anywhere later in the file silenced every
  empty catch above it — two of them 988 lines up, in the case that surfaced this.

  The window is now bounded at both ends, matching the sibling `no-unsafe-type-narrowing`
  fix. Distance 0 is kept, so a comment trailing the catch's own line still counts. Both
  copies of the rule carried the identical expression; both are fixed.

## 3.2.6

### Patch Changes

- **🐛 Fix** — `consistent-function-scoping` sees destructured bindings and `this`

  The scope tracker recorded only plain `Identifier` binding targets, so `const { out } = opts`
  and `function f({ out })` bound nothing as far as the rule was concerned. A nested function
  capturing one looked as though it captured nothing, and the report asserted "doesn't capture
  outer variables" about code where ESLint's own scope manager resolves the reference to the
  enclosing function — with a suggested move that does not compile.

  An arrow also captures `this` lexically. The rule already exempted `MethodDefinition` and
  `PropertyDefinition` because they are "bound to the instance and cannot be moved to module
  scope", but that exemption never reached an arrow nested _inside_ a method — so the rule was
  backwards on the axis it says it cares about. Arrows only: a nested `function` declaration's
  `this` is dynamic, so hoisting it and calling it with `.call(this)` works, and that report
  stays.

- **🐛 Fix** — `nested-complexity-hotspots` no longer counts `else if` as a nesting level

  ESTree models `else if` as an `IfStatement` in the parent's `alternate`, and the depth walk
  counted each link, so a flat chain climbed one level per branch: code sitting at indentation
  level 2 reported "Nesting depth 6 exceeds maximum 4". The rule was flagging the exact shape
  its own fix text — "use early returns, guard clauses" — tells you to write.

  ESLint core's `max-depth` excludes `else if` for the same reason, and the sibling rule
  `cognitive-complexity` already carries `// else if doesn't increase nesting`. Genuine
  nesting inside an `else if` branch still accumulates and still reports.

- **🐛 Fix** — `identical-functions` stops calling private accessors identical

  `getDetectLocale() { return this.#detectLocale }` and `getExitProcess() { return
  this.#exitProcess }` were reported as "15 duplicates (100% similar)"; the public
  spelling of the same class was silent.

  The normaliser renames bindings to `VAR` but deliberately keeps member names —
  `.create(x)` is not `.destroy(x)`. The guard that protects them looked for a
  literal `.` immediately before the name, and `#` is a non-word character, so
  every private accessor normalised to `this.#VAR`. The 100% figure came from a
  string-identity short-circuit, true only because the differing token had been
  discarded. The suggested remedy was impossible anyway: `#` names are not
  reflectable, so no generic accessor can replace them.

  The guard now accepts `#` with or without a preceding dot, which also covers
  `#brand in obj`. On the burgee corpus: 27 reports to 24.

- **🐛 Fix** — `no-lonely-if` requires the `if` to actually be alone

  `isLonelyIf` checked that the parent block is an `else` block and stopped, so
  an `if` at any position in any multi-statement `else` was reported. With
  siblings present the rule's own advice — "Replace with else if" — would strand
  them, so every one of those reports shipped guidance that cannot be followed.

  The rule's docs state the contract four times: "a 'lonely if' occurs when an
  `if` statement is the **only** statement inside an `else` block". ESLint core's
  `no-lonely-if` and unicorn's both gate on the `body.length === 1` check this
  rule was missing. On the burgee corpus: 42 reports to 0, none of which were on
  an else block holding a sole `if`.

## 3.2.5

### Patch Changes

- **🐛 Fix** — `no-missing-error-context` reads three more shapes of throw

  - **`throw Error(msg)`** — the Error constructors work without `new` and build the same object; the spec says so and yargs writes it that way. The rule only looked at `NewExpression`, so the callable form read as a throw with no message. `hasErrorStack` had the same gap.
  - **A message built with a fallback** — only a string literal or a template literal counted as a message, so `throw new Error(message ?? \`Expected values to be strictly equal\`)`read as empty. A reader can see that a nullish-coalescing, a logical-or, a ternary or a concatenation yields a string when a branch of it does, and`isProvablyString`now says so. A bare`new Error(someVar)`still reports: nothing at the throw site says what`someVar` holds.
  - **`throw new ActionRequired(spec)`** — a custom error class carrying its context in the constructor was already accepted when its name ENDED in "Error". A class named for what happened rather than for its base got nothing. The name is no longer consulted; only the eight built-in Error constructors keep the stricter reading of their first argument.

- **🐛 Fix** — `no-unhandled-promise` no longer reports a promise whose value is used

  A promise floats when its value is discarded, not whenever it is unawaited. The rule reported every promise in a value position — assigned to a binding, passed as an argument, set as a property, returned — and none of those sites is where a `.catch` belongs. `Promise.race([work(), work()])` drew three findings for one expression: the race, and each promise the race consumes.

  `isValueConsumed` walks from the promise to the first parent that either discards it (an expression statement, a non-final comma operand) or uses it. `void p` stays a discard: `ignoreVoidExpressions` is the option for that and it is off by default. An argument counts as consumed only when the receiving call settles what it is given — `Promise.all` and friends — so `console.log(fetch(url))` still reports the inner call, which was a deliberate decision and stays one.

  Two smaller shapes with the same cause: `p.then(onFulfilled, onRejected)` carries its rejection handler in the second argument, and only `.catch` and `.finally` had counted; and the `maintainability` copy had no return-delegation guard at all, so `return work().then(…)` reported under that plugin and not under its twin.

  Across burgee's ported commander and yargs façades this moves 82 findings to 4, and the 4 that remain are floating `.then()` calls with nothing to settle them.

## 3.2.4

### Patch Changes

- **🐛 Fix** — `no-missing-error-context` accepts a custom `*Error` argument and a re-throw

  ```ts
  class UsageError extends Error {
    constructor(
      message: string,
      readonly hint?: string,
    ) {
      super(message);
    }
  }
  throw new UsageError(msg, 'pass --x'); // reported: "missing message"
  try {
    run();
  } catch (err) {
    throw err;
  } // reported: "missing message"
  ```

  A class whose name ends in `Error` builds its own message from whatever it is given, so the argument is the context; a re-thrown identifier already carries the message and stack it was thrown with. `eslint-plugin-reliability`'s copy of this rule has accepted both for some time and this one had not — the two had drifted. The arms are now identical in both, and the same test cases sit in both files. `throw new Error(someVar)` and `throw undefined` still report.

- **🐛 Fix** — `consistent-function-scoping` sees through a type assertion to module scope

  An arrow already at module scope was told to move to module scope when a type operator sat between it and its binding:

  ```ts
  const noExit = (() => undefined) as unknown as (code: number) => never; // reported
  ```

  The walk from the function up to `Program` stepped over the declarator and declaration only, so `as`, `satisfies`, `!` and `<T>` hid the fact that there was nowhere higher to go. A type operator changes what TypeScript believes about a value and nothing about where it lives; all four are now stepped over. The same cast inside a function still reports.

- **🐛 Fix** — `no-unhandled-promise` no longer treats a function-typed parameter as its enclosing async function

  Inside an `async` function, every call to a parameter reported as an unhandled promise:

  ```ts
  async function main(argv: string[], write: (s: string) => void) {
    write('hello'); // reported — write returns void
  }
  ```

  The binding resolver returned the definition's node for every kind of definition, and for a parameter that node is the function that declares it — so `write` resolved to `main`, inherited its `async`, and was "evidence" of a promise. A parameter is now evidence only through what the file shows about it: a `() => Promise<…>` annotation or an `async` default still report; a `void`-typed or unannotated parameter does not. Both plugins that ship this rule carry the same fix and the same cases.

## 3.2.3

### Patch Changes

- **🐛 Fix** — The README logo now links to the plugin's own documentation.

  Every plugin README opens with the Interlace logo, and it linked to the
  site root — so the most obvious thing to click on the npm page dropped
  the reader on a landing page and left them looking for the plugin they
  were already reading about. Both the header and footer logos now point
  at that plugin's docs page.

  The oxlint and ESLint logos still link to oxc.rs and eslint.org, which
  is where those belong.

  No rule behaviour changes.

## 3.2.2

### Patch Changes

- **🐛 Fix** — `Promise['all']` and `p['then']` are the same promise API

  `no-unhandled-promise` already resolved `x["then"]` in one place and not in
  the others, so `Promise['all']([...])` and a `.catch` reached through a
  subscript still read as unhandled.

- **🧹 Refactor** — the promise-handling check no longer casts an unnameable member

  `SET.has(propertyName(node) as string)` reaches the right answer for the wrong
  reason. `propertyName` returns `string | null` because `o[k]` names a property
  the AST cannot read, and that is not the same answer as "named, and not one of
  these" — the cast collapses both, and `Set.prototype.has(null)` being false is
  what made it look correct.

  1 site across 1 file now ask the two questions separately, via
  `namesOneOf` / `memberPropertyName` from the devkit or an explicit `!== null`.

  No rule behaviour changes: this package's test count and coverage are unchanged.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.0`

## 3.2.1

### Patch Changes

- **🐛 Fix** — Add an install-size badge to the README prelude, linking to each package's packagephobia page. npm renders the README from the last publish, so a badge only appears on npmjs.com after a release.

  Install size rather than bundle size: bundlephobia measures a browser bundle,
  and nobody bundles an ESLint plugin into one, so the number would describe no
  real cost. It was also returning `429` for every package, `react` included.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.2`

## 3.2.0

### Minor Changes

- **✨ Feature** — **🐛 Fix** — a template literal is a string, in 82 rules that disagreed

  A rule that matched `require('child_process')` did not match
  ``require(`child_process`)``. A rule that matched `res.headers['x-api-key']`
  did not match ``res.headers[`x-api-key`]``. Nothing about the two spellings
  differs at runtime, and no consumer chose one on purpose — which is exactly
  why the miss was invisible: the rule looked correct in its own tests, because
  its tests were written in the same spelling as its implementation.

  Rules across these plugins now read a static string wherever the value is
  statically known: a plain literal, a template literal with no substitutions,
  and a concatenation of either. The same pass fixed computed member access, so
  `o['foo']` is read wherever `o.foo` was.

  **These rules now report on code they previously stayed quiet on.** That is
  the point — the missed spelling was a false negative, not an exemption — but
  a codebase written with backticks may see new findings on upgrade.

### Patch Changes

- **🐛 Fix** — **🐛 Fix** — `no-unhandled-promise` silenced a promise passed as an argument

  The nested-argument skip decided on the INNER call rather than the outer one,
  so a genuinely unhandled promise handed to another function went unreported.

  Pinned by a case that fails on the unfixed rule. The same defect existed in
  `eslint-plugin-reliability`; the two rules share a shape but not a code path,
  and two of the branches are dead in one and live in the other — which is why
  the fix was made and verified separately in each.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.0`

## 3.1.2

### Patch Changes

- **🐛 Fix** — `max-parameters` no longer counts TypeScript's `this` parameter

  `function f(this: Window, a, b, c, d)` takes **four** arguments. The `this`
  parameter is a type annotation for the calling context — erased before emit,
  never passed by a caller — so counting it inflated the arity by one and
  reported a function sitting exactly at the limit.

  This matches `@typescript-eslint/max-params`, whose `countVoidThis` option
  defaults to `false` for the same reason.

  Nothing else changes: rest and defaulted parameters still count, one
  destructured object still counts as one, and five real parameters still report
  whether or not a `this` annotation is present.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.4`

## 3.1.1

### Patch Changes

- **🐛 Fix** — point `meta.docs.url` at documentation that exists ([#683](https://github.com/ofri-peretz/eslint/pull/683))

  `meta.docs.url` is what ESLint hands to editors, CLI output and SARIF, so a wrong
  value is a dead "see docs" link in every consumer's IDE. It was wrong for 319 of
  478 rules, all pointing at `packages/eslint-plugin/` — a package that does not
  exist in this repo.

  `withCanonicalDocsUrls` already existed to fix this, but `docsUrlFor` hardcoded
  the `/docs/security/` path segment, so it could not express the nine quality
  plugins and rollout had stalled at three of twenty-six. The category is now
  derived per plugin, and every documented plugin stamps its rules on export.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.2`

## 3.1.0

### Minor Changes

- [#609](https://github.com/ofri-peretz/eslint/pull/609) [`a22fd9b`](https://github.com/ofri-peretz/eslint/commit/a22fd9b7755f3988739f9d67a7c209b77836612a) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `identical-functions` stops reporting on code nobody edits.

  On the pinned 8-repository corpus the rule produced **3,707** findings. Two
  classes accounted for nine tenths of them, both correct detections of real
  duplication and neither actionable — which under the effective-FP standard
  costs the rule exactly what a wrong finding would.

  **Test files (52.9%).** `ignoreTestFiles` already defaulted to `true`, but its
  predicate was `/\.(test|spec)\.[jt]sx?$/` — a _basename_ test. okta-auth-js
  keeps its whole suite under `test/spec/**` with plain names
  (`test/spec/TokenManager/browser.ts`), so the option did nothing there. It now
  uses the devkit's shared `isTestFilePath`, which decides the directory case by
  exact path **segment** — never `filename.includes('test')`, which would make a
  verdict depend on where the repo is checked out.

  A repeated `it()` block is not a maintenance defect. The repetition _is_ the
  test: each case restates its setup so it reads independently when it fails.

  **Generated files (35.6%).** New `ignoreGeneratedFiles` option, default `true`.
  twilio-node's `src/rest/**` is emitted by OpenAPI Generator; every resource
  gets the same `fetch`, `remove` and `page`. You cannot DRY it, and the next
  generator run rewrites it wholesale.

  Decided by the file's **own declaration** — an `@generated` docblock or a
  "this code was generated by" banner in the leading comments — not by whether
  the path contains the word. `src/generated-reports/summary.ts` is a name, and
  still reports. The banner must be a header: a generation phrase below the first
  statement does not silence the module.

  Result: **3,707 → 371**. Every one of the 507 silenced files carries a banner,
  and all of them are in the one repository that ships generated code; the other
  seven repositories lost nothing. twilio-node keeps 15 findings, in its
  hand-written `src/base`, `src/jwt` and `examples`.

  Both skips are options. Setting either to `false` restores the findings, and a
  test pins that in each direction.

  `@interlace/eslint-devkit` exports `isGeneratedFile` for rules that give
  maintainability advice. Security rules must not use it: generated code ships
  and runs, so an injection in it is live whoever typed it.

  ***

  `cognitive-complexity` and `max-parameters` skip generated files too.

  `createRule` gains an opt-in `skipGeneratedFiles`, the counterpart to the
  existing `skipTestFiles`. The two are not symmetric: `skipTestFiles` stays off
  for these rules on purpose, because a convoluted test is still a readability
  cost to whoever debugs it. Generated code has no such reader.

  Measured on the pinned corpus, then applied:

  | rule                   | before |      after |
  | ---------------------- | -----: | ---------: |
  | `cognitive-complexity` |  1,409 | 965 (−32%) |
  | `max-parameters`       |    407 | 296 (−27%) |

  The predicted shares were 32% and 27%, so the predicate silenced the generated
  set and nothing else.

### Patch Changes

- [#599](https://github.com/ofri-peretz/eslint/pull/599) [`43db150`](https://github.com/ofri-peretz/eslint/commit/43db150127c7729f8b4099655fd66d0ea6d4a480) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `identical-functions` requires an **exact** match on short bodies.

  An adversarial wave reported 6 of 9 deliberately-distinct pairs as duplicates,
  every one differing by a single semantically load-bearing token:

  ```js
  const t = 5000   vs   const t = 250
  x + y            vs   x - y
  x === 1          vs   x !== 1
  ```

  On a three-line body a one-character difference is still 95%+ similar, so a
  ratio carries almost no information there. "Extract to a reusable function" is
  bad advice for two bodies that differ by an operator — you cannot extract them
  without parameterising the very thing that makes them different.

  Below 120 normalised characters the answer must now be exact. The ratio still
  applies above it, where it means something: a long near-duplicate still
  reports, and an exact renamed copy reports at any length.

  No change on the pinned corpus.

- Updated dependencies [[`3854526`](https://github.com/ofri-peretz/eslint/commit/38545268c6028267787a1cb7c0a7e065babad99c), [`16bae7b`](https://github.com/ofri-peretz/eslint/commit/16bae7ba0451ed19757231be60b8ed88abb35d9e), [`5e0e029`](https://github.com/ofri-peretz/eslint/commit/5e0e029acc7ad5877c915d56bea5f4f707983fe6), [`d81469f`](https://github.com/ofri-peretz/eslint/commit/d81469fa2921043b44b1f042e23cb9148ae72c04), [`a22fd9b`](https://github.com/ofri-peretz/eslint/commit/a22fd9b7755f3988739f9d67a7c209b77836612a), [`6f9124e`](https://github.com/ofri-peretz/eslint/commit/6f9124e5e29a7cf7c5e0dde3127bcf219c1538d7)]:
  - @interlace/eslint-devkit@1.17.0

## 3.0.17

### Patch Changes

- [#595](https://github.com/ofri-peretz/eslint/pull/595) [`05c2267`](https://github.com/ofri-peretz/eslint/commit/05c22675f07e69e1f682148e8064c7e699b1260f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `identical-functions` no longer erases the things that tell two functions
  apart. Three bugs in `normalizeBody`:

  **Keywords were renamed.** The pattern `[a-z_$][a-zA-Z0-9_$]*` matches
  `return`, `throw`, `if` and `this` as well as bindings, so these compared
  identical:

  ```js
  return client.create(id); //  VAR VAR.VAR(VAR)
  throw client.create(id); //  VAR VAR.VAR(VAR)
  ```

  Once bindings are generic, control flow is the only thing left to compare.

  **Comments ran last**, after whitespace had been collapsed onto one line — at
  which point `//.*` deletes from the first line comment to the _end of the
  function_. Two bodies were compared as their opening lines.

  **String contents were renamed**, so `"/api/v1/authn/recovery/password"` and
  `"/api/v1/authn/recovery/unlock"` both became `"/VAR/VAR/VAR/VAR/VAR"` and two
  methods calling different endpoints matched at 100%.

  Property names are now preserved too — `.create(x)` and `.destroy(x)` are not
  the same call.

  **3,530 → 2,082** on the pinned corpus. What remains is real duplication,
  1,643 of it in a generated SDK.

## 3.0.16

### Patch Changes

- [#499](https://github.com/ofri-peretz/eslint/pull/499) [`47070de`](https://github.com/ofri-peretz/eslint/commit/47070de2ccb391252891c72633191709a9bdd03c) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Bound the TypeScript peer range and declare the React peer

  `maintainability`, `react-features` and `import-next` shipped
  `"typescript": ">=4.8.4"`, which claims support for every future major —
  including ones the repo has already pinned Dependabot away from. The range is
  now the majors actually tested: `^4.8.4 || ^5.0.0 || ^6.0.0`.

  `react-a11y` and `react-features` lint `JSXElement`, `JSXAttribute` and
  `JSXOpeningElement` and named no React peer, so nothing recorded which React
  majors their rules were written against. Both now declare
  `react: ^17 || ^18 || ^19`, optional, so no adopter is forced to install it.

## 3.0.15

### Patch Changes

- [#407](https://github.com/ofri-peretz/eslint/pull/407) [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Correct the declared ESLint floor: `^8.0.0` → `^8.40.0`.

  `context.sourceCode` landed in ESLint 8.40. The shared devkit reads it without a
  fallback and 20 plugins read it directly, so on ESLint 8.0–8.39 the install
  resolved cleanly and then every rule threw
  `Cannot read properties of undefined (reading 'ast')` at lint time — npm reported
  nothing, because the manifest claimed the version was supported.

  Measured on 8.0.0 / 8.39.0 (throw on load) versus 8.40.0 / 8.57.1 / 9.0.0 /
  9.39.2 / 10.8.0 (all produce the expected finding). No runtime behaviour
  changes; this only makes the manifest match what the code can actually run.

- [#430](https://github.com/ofri-peretz/eslint/pull/430) [`7a18db3`](https://github.com/ofri-peretz/eslint/commit/7a18db32a82e63f92f49194c76aef41ad355ad84) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Make `identical-functions` ~35x faster without changing a single finding.

  The rule compared every pair of functions in a file and built a full
  |a|x|b| Levenshtein matrix for each pair. Measured with `TIMING` over 60 files
  (~14.6k lines) with four plugins enabled, it accounted for **933 ms — 90.9% of
  all rule time**, against 21.8 ms for the next-slowest rule. Cost grew
  quadratically: 4.3x the source took 8.3x the time.

  Two exact prunes now skip work that provably cannot produce a match:

  - **Length bound** — edit distance is at least the length difference, so
    similarity can never exceed `shorter.length / longer.length`. If that ceiling
    is already under the threshold, no matrix is built.
  - **Distance budget** — a match needs a distance no greater than
    `longer.length * (1 - threshold)`; once an entire DP row exceeds it the walk
    stops, and the matrix is two rows rather than |a|+1 of them.

  Same corpus after: **26.2 ms**, and the rule falls from 90.9% to 21.2% of rule
  time. Findings are byte-for-byte identical — 42 before, 42 after, including the
  reported `{{similarity}}%`, which is computed only over pairs already above the
  threshold and therefore never touched by a prune.

  The distance budget is computed as `L - ceil(L * threshold)` rather than the
  more obvious `floor(L * (1 - threshold))`. The latter is lossy: `1 - 0.9` is
  `0.09999999999999998`, so at the default threshold every length that is a
  multiple of 10 came out one unit short, and a pair sitting exactly on the
  threshold — two 20-character bodies differing by exactly 2 — was pruned away
  instead of reported. That is a false negative, the one failure mode a prune
  must never have. Caught in review; it left the 600-file corpus above unchanged
  at 215 findings, because the defect needs a pair to land precisely on the
  boundary, but it is locked now by a sweep over five thresholds and lengths
  10..200 in `identical-functions-perf.test.ts`.

- [#423](https://github.com/ofri-peretz/eslint/pull/423) [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Correct the ESLint peer range shown in the README Compatibility table.

  The manifest floor moved to 8.40.0, but every package README still advertised
  `^8.0.0 || ^9.0.0 || ^10.0.0`. The README is what npm renders on the package
  page, so the requirement consumers actually read disagreed with the one npm
  enforced: an install on 8.39.x warns about a peer conflict while the README
  says that version is supported.

  The range was missed by the original sweep because a markdown table escapes
  the union as `\|\|`, so a grep for the plain shape matched none of the 29
  files.

  Also updates `.agent/rules/readme-structure.md` and
  `.agent/compatibility-matrix.md`, which template this table for new packages,
  and adds a README-vs-manifest assertion to
  `scripts/__tests__/eslint-peer-floor.test.ts` so the two cannot drift again.

- [#309](https://github.com/ofri-peretz/eslint/pull/309) [`237a6b0`](https://github.com/ofri-peretz/eslint/commit/237a6b03313e2ea935999ee84b2a6c8af33e50bc) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `meta.hasSuggestions` now matches what each rule actually emits.

  ILB-Remediation measured 27 rules where the declaration and the implementation
  disagreed: 22 declared `hasSuggestions: true` without ever passing `suggest:`
  to `context.report()` (IDE quick-fix menus advertising remediation that never
  arrives), and 5 emitted `suggest:` without the declaration (latent — ESLint
  throws on that combination as soon as one of those suggestions carries a real
  fixer).

  `eslint-plugin-mongodb-security` gains four real suggestions where the rewrite
  is mechanical:

  - `require-lean-queries` — appends `.lean()`
  - `no-unbounded-find` — appends `.limit(100)`
  - `no-debug-mode-production` — rewrites the flag to `process.env.NODE_ENV !== 'production'`
  - `require-tls-connection` — adds (or flips) `tls: true` in the connection options

  Every other dead declaration was removed rather than faked. A workspace lock
  (`scripts/__tests__/suggestions-meta-lock.test.ts`) now fails CI on either
  direction of the drift.

- Updated dependencies [[`b59e984`](https://github.com/ofri-peretz/eslint/commit/b59e984f8f98dcb59e6bd5d4ef23a75376821d17), [`5ecf4d1`](https://github.com/ofri-peretz/eslint/commit/5ecf4d1baa56135ed2029a4477e9c45d8a921e25), [`4794017`](https://github.com/ofri-peretz/eslint/commit/4794017c3e21db2aa0b0f64af2d1703ebca97211)]:
  - @interlace/eslint-devkit@1.11.0

## 3.0.14

### Patch Changes

- [#411](https://github.com/ofri-peretz/eslint/pull/411) [`d0cc8b6`](https://github.com/ofri-peretz/eslint/commit/d0cc8b647a41c1a85950c87a60296ece0f3abc31) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Ship the JavaScript without tsc's layout.

  Every emitted `.js` is re-written through esbuild's `minifyWhitespace`, which
  removes indentation and line breaks. Across the ecosystem that is 3233 kB ->
  2023 kB of shipped JavaScript, a 37% cut; on disk a package install drops about
  28%. Indentation alone was ~32% of a compiled rule file.

  This is deliberately NOT minification. Identifiers keep their names, string
  contents are untouched, and the syntax tree is not rewritten — rule `meta`
  (messages, schema, docs URLs) stays byte-identical, which is what the docs site
  and `--print-config` read, and a stack trace from inside a rule still names
  the function it came from. Full mangling would have bought another 4 kB gzipped
  and cost both.

  Verified against the published artifact: identical lint findings including
  message IDs, identical rule names, and zero differences across every rule's
  meta, messages, schema and presets.

- Updated dependencies [[`7663cfd`](https://github.com/ofri-peretz/eslint/commit/7663cfda0d2c41b4c7dc0b4c680550cb74a27faa), [`d0cc8b6`](https://github.com/ofri-peretz/eslint/commit/d0cc8b647a41c1a85950c87a60296ece0f3abc31)]:
  - @interlace/eslint-devkit@1.10.0

## 3.0.13

### Patch Changes

- [#381](https://github.com/ofri-peretz/eslint/pull/381) [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Load rule modules on demand instead of at plugin load.

  Every plugin barrel used to `require` all of its rules the moment ESLint loaded
  the plugin, whether or not your config enabled them. `plugin.rules[id]` is only
  ever read for rules a config turns on, so the rest was parse-and-compile cost
  for code that never ran.

  The published entry now exposes each rule behind a getter, so a rule module is
  read the first time something asks for it. Measured on a 7-plugin config with 34
  rules enabled: 163 rule modules loaded and 251 ms of plugin load, against 34
  modules and 8.5 ms — total ESLint wall time 251 ms → 109 ms. On a preset that
  enables most of a plugin (`node-security/recommended`, 25 of 37) it is a wash,
  72 ms → 65 ms. It is never slower; the win scales with how many plugins you
  stack and how few of their rules you use.

  Nothing about the plugin API changes. `Object.keys(plugin.rules)` still lists
  every rule without loading any of them, repeated reads return the same object,
  and the `./oxlint` sub-export is the same plugin object it always was.

  `eslint-plugin-jwt` and `eslint-plugin-vercel-ai-security` also re-export their
  rule objects as named top-level exports, which cannot be deferred — those two
  keep loading eagerly.

- [#381](https://github.com/ofri-peretz/eslint/pull/381) [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Declare what we support, load only what we use

  **`tslib` is gone from every package.** It was a NON-optional peer of
  `@interlace/eslint-devkit`, so all 26 plugins declared it as a dependency to
  satisfy that peer — 124 kB every consumer installed so twelve
  `require("tslib")` calls could resolve. The shipped JavaScript now inlines
  the TypeScript helpers instead (`--importHelpers false` on the emit pass that
  already re-writes it), costing ~9.5 kB in devkit. Zero `tslib` requires remain
  anywhere; verified by installing every plugin with no `tslib` in the tree and
  loading all 26 with every rule intact.

  **`eslint-plugin-import-next` had a phantom dependency.** Its rules
  `require("typescript")` at module load, but it was declared in neither
  `dependencies` nor `peerDependencies` — it worked only because something else
  in the tree happened to install it. A clean install crashed the whole plugin,
  not just the type-aware rules. `typescript` is now a required peer, which is
  what the code actually needs.

  **23 "technologies we support" declarations did nothing.** Seven plugins
  listed their target libraries in `peerDependenciesMeta` with no matching
  `peerDependencies` entry, and npm ignores meta for a package that is not
  declared a peer — verified by installing `eslint-plugin-express-security` and
  watching nothing install and nothing warn. `eslint-plugin-jwt` appeared to
  support six JWT libraries and formally supported none. All 23 are now real
  optional peers, matching the convention `pg`, `mongodb`, `prisma` and the
  other nine already followed:

  | plugin                                                          | technologies now actually declared                                                                    |
  | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
  | `eslint-plugin-jwt`                                             | jsonwebtoken, @nestjs/jwt, express-jwt, jose, jwks-rsa, jwt-decode                                    |
  | `eslint-plugin-lambda-security`                                 | @aws-sdk/client-lambda, @middy/core, @middy/http-cors, @middy/http-security-headers, @middy/validator |
  | `eslint-plugin-express-security`                                | express, helmet, cors, csurf, express-rate-limit                                                      |
  | `eslint-plugin-nestjs-security`                                 | @nestjs/common, @nestjs/throttler, class-validator, class-transformer                                 |
  | `eslint-plugin-vercel-ai-security`                              | ai                                                                                                    |
  | `eslint-plugin-maintainability`, `eslint-plugin-react-features` | typescript                                                                                            |

  All optional, so nothing is installed on the consumer’s behalf — the
  declaration is the supported-technology signal, which is exactly what it was
  meant to be.

  **A new gate compares declared dependencies against what the emitted
  JavaScript actually loads**, in both directions: a `require` with no
  declaration (works until someone installs cleanly) and a declaration nothing
  requires (weight every consumer pays). It understands that a dependency may
  exist to satisfy an optional peer of another dependency, which is why
  `eslint-plugin-import-next` legitimately declares `oxc-resolver` that devkit
  lazily loads.

- [#335](https://github.com/ofri-peretz/eslint/pull/335) [`47cde07`](https://github.com/ofri-peretz/eslint/commit/47cde07f13fb128e973a46f2a66a68c3419cdef3) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix the `./oxlint` subpath export, which pointed at `src/oxlint.js` — a file no build produces. `require('<package>/oxlint')` threw MODULE_NOT_FOUND on every published package, while every README documented that exact wiring for oxlint's `jsPlugins`. The export now points at the build output, `dist/src/oxlint.js`.

  The path was hardcoded in `scripts/generate-oxlint-shims.ts`, so the generator rewrote any manual correction back to the broken value on the next drift check — fixed there rather than per package.

  This release also carries npm provenance: the affected packages were last published from a workstation, which has no OIDC token to attest with, so the published tarballs had no attestation. Publishing through the release workflow signs them.

- [#335](https://github.com/ofri-peretz/eslint/pull/335) [`47cde07`](https://github.com/ofri-peretz/eslint/commit/47cde07f13fb128e973a46f2a66a68c3419cdef3) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix SDK peer declarations that npm silently ignored

  Twelve plugins listed their target SDKs under `peerDependenciesMeta` with
  `{"optional": true}` but never declared them in `peerDependencies`. npm drops
  any `peerDependenciesMeta` entry that has no matching `peerDependencies` key,
  so the metadata was inert — these packages effectively declared **no SDK peer
  at all**. Nothing warned: the failure mode of a dependency you never declared
  is silence.

  Each SDK now appears in both maps, matching the shape `eslint-plugin-pg` and
  `eslint-plugin-mongodb-security` already use — a supported major range in
  `peerDependencies`, `optional: true` in `peerDependenciesMeta`:

  | Plugin               | SDK                              | Range                                        |
  | :------------------- | :------------------------------- | :------------------------------------------- |
  | `express-security`   | `express`                        | `^4.0.0 \|\| ^5.0.0`                         |
  |                      | `helmet`                         | `^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0`             |
  |                      | `cors`                           | `^2.0.0`                                     |
  |                      | `csurf`                          | `^1.0.0`                                     |
  |                      | `express-rate-limit`             | `^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0` |
  | `jwt`                | `jsonwebtoken`                   | `^8.0.0 \|\| ^9.0.0`                         |
  |                      | `@nestjs/jwt`                    | `^9.0.0 \|\| ^10.0.0 \|\| ^11.0.0`           |
  |                      | `express-jwt`                    | `^7.0.0 \|\| ^8.0.0`                         |
  |                      | `jose`                           | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0`             |
  |                      | `jwks-rsa`                       | `^3.0.0 \|\| ^4.0.0`                         |
  |                      | `jwt-decode`                     | `^3.0.0 \|\| ^4.0.0`                         |
  | `lambda-security`    | `@aws-sdk/client-lambda`         | `^3.0.0`                                     |
  |                      | `@middy/core`                    | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/http-cors`               | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/http-security-headers`   | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/validator`               | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  | `maintainability`    | `typescript`                     | `>=4.8.4`                                    |
  | `nestjs-security`    | `@nestjs/common`                 | `^9.0.0 \|\| ^10.0.0 \|\| ^11.0.0`           |
  |                      | `@nestjs/throttler`              | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0`             |
  |                      | `class-validator`                | `^0.14.0 \|\| ^0.15.0`                       |
  |                      | `class-transformer`              | `^0.5.0`                                     |
  | `react-features`     | `typescript`                     | `>=4.8.4`                                    |
  | `vercel-ai-security` | `ai`                             | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  | `jwt-security`       | same six as `jwt`                | (identical ranges)                           |
  | `openai-security`    | `openai`                         | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@openai/agents`                 | `>=0.1.0 <1.0.0`                             |
  | `anthropic-security` | `@anthropic-ai/sdk`              | `>=0.1.0 <1.0.0`                             |
  |                      | `@anthropic-ai/claude-agent-sdk` | `>=0.1.0 <1.0.0`                             |
  | `gemini-security`    | `@google/genai`                  | `^1.0.0 \|\| ^2.0.0`                         |
  | `mcp-sdk-security`   | `@modelcontextprotocol/sdk`      | `^1.0.0`                                     |

  Ranges were taken from each SDK's real release history, bounded below by the
  oldest major whose call shape the rules still match and above by the current
  major. `cors`, `csurf`, `class-transformer` and `@aws-sdk/client-lambda` have
  only ever shipped one usable major. The `ai` range spans v4 because
  `require-max-steps` deliberately accepts both the v4 `maxSteps` option and the
  v5+ `stopWhen` form. The two `typescript` entries reuse the `>=4.8.4` bound
  `@interlace/eslint-devkit` already declares, since these are the same
  type-aware-graceful rules behind the same optional TS program.

  Every range admits the version this repo's `__compatibility__` specs are
  actually tested against, so the declaration cannot drift from what CI proves.

  The four SDKs still on `0.x` (`@openai/agents`, both Anthropic packages) use an
  explicit `>=0.1.0 <1.0.0` rather than a caret, because `^0.115.0` resolves to
  `>=0.115.0 <0.116.0` — a range narrow enough to warn on almost every real
  install. These rules match on call shape and never import the SDK, so the
  honest constraint is the pre-1.0 line, not a single minor.

  `peer-declaration-integrity.test.ts` now locks the invariant across every
  workspace package: a `peerDependenciesMeta` key with no `peerDependencies` twin
  fails the suite and is named in the diff. This class had already been fixed
  once, in a commit that never merged — nothing went red in its absence, so the
  bug came back on four newly published packages. A silent failure needs a lock,
  not review attention.

  **Nothing to migrate.** Every entry stays optional, so no install adds a
  package or emits a warning when the SDK is absent. What changes is that a
  consumer on an unsupported major now gets a peer warning instead of nothing —
  which was the point of the metadata in the first place.

- Updated dependencies [[`85e57a7`](https://github.com/ofri-peretz/eslint/commit/85e57a7c2facace33cae73749f6385fb8c7da41b), [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98), [`e5d31ab`](https://github.com/ofri-peretz/eslint/commit/e5d31abb924de8473ba64093d6d514f3c44049ae), [`1fb1cad`](https://github.com/ofri-peretz/eslint/commit/1fb1caddf8e5c20d43de9cede5d66565b297bee6), [`d1a3d8c`](https://github.com/ofri-peretz/eslint/commit/d1a3d8c62778ed027a8c522a3cf9b12a3b1c90b9)]:
  - @interlace/eslint-devkit@1.8.0

## 3.0.12

### Patch Changes

- [#364](https://github.com/ofri-peretz/eslint/pull/364) [`86baa02`](https://github.com/ofri-peretz/eslint/commit/86baa026485bf93d63f1523d6eb382e0a40cbb3f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add the ecosystem and oxlint marks to the README logo row. Each plugin now
  leads with Interlace -> its ecosystem (node, nestjs, express, react, mongodb,
  postgresql, mysql, sqlite, prisma, drizzle, knex, typeorm, sequelize, lambda,
  vercel, jwt) -> oxlint -> ESLint; the generic quality plugins carry the row
  without an ecosystem mark. README-only change - no rule behaviour is affected.
  The patch bump is what carries the new README onto npm, which only refreshes a
  package README on publish.

## 3.0.11

### Patch Changes

- [#358](https://github.com/ofri-peretz/eslint/pull/358) [`1b8c0df`](https://github.com/ofri-peretz/eslint/commit/1b8c0df38d460dda7d18e886c891984208e62259) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix SDK peer declarations that npm silently ignored

  Seven plugins listed their target SDKs under `peerDependenciesMeta` with
  `{"optional": true}` but never declared them in `peerDependencies`. npm drops
  any `peerDependenciesMeta` entry that has no matching `peerDependencies` key,
  so the metadata was inert — these packages effectively declared **no SDK peer
  at all**. Nothing warned: the failure mode of a dependency you never declared
  is silence.

  Each SDK now appears in both maps, matching the shape `eslint-plugin-pg` and
  `eslint-plugin-mongodb-security` already use — a supported major range in
  `peerDependencies`, `optional: true` in `peerDependenciesMeta`:

  | Plugin               | SDK                            | Range                                        |
  | :------------------- | :----------------------------- | :------------------------------------------- |
  | `express-security`   | `express`                      | `^4.0.0 \|\| ^5.0.0`                         |
  |                      | `helmet`                       | `^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0`             |
  |                      | `cors`                         | `^2.0.0`                                     |
  |                      | `csurf`                        | `^1.0.0`                                     |
  |                      | `express-rate-limit`           | `^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0` |
  | `jwt`                | `jsonwebtoken`                 | `^8.0.0 \|\| ^9.0.0`                         |
  |                      | `@nestjs/jwt`                  | `^9.0.0 \|\| ^10.0.0 \|\| ^11.0.0`           |
  |                      | `express-jwt`                  | `^7.0.0 \|\| ^8.0.0`                         |
  |                      | `jose`                         | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0`             |
  |                      | `jwks-rsa`                     | `^3.0.0 \|\| ^4.0.0`                         |
  |                      | `jwt-decode`                   | `^3.0.0 \|\| ^4.0.0`                         |
  | `lambda-security`    | `@aws-sdk/client-lambda`       | `^3.0.0`                                     |
  |                      | `@middy/core`                  | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/http-cors`             | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/http-security-headers` | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  |                      | `@middy/validator`             | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |
  | `maintainability`    | `typescript`                   | `>=4.8.4`                                    |
  | `nestjs-security`    | `@nestjs/common`               | `^9.0.0 \|\| ^10.0.0 \|\| ^11.0.0`           |
  |                      | `@nestjs/throttler`            | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0`             |
  |                      | `class-validator`              | `^0.14.0 \|\| ^0.15.0`                       |
  |                      | `class-transformer`            | `^0.5.0`                                     |
  | `react-features`     | `typescript`                   | `>=4.8.4`                                    |
  | `vercel-ai-security` | `ai`                           | `^4.0.0 \|\| ^5.0.0 \|\| ^6.0.0 \|\| ^7.0.0` |

  Ranges were taken from each SDK's real release history, bounded below by the
  oldest major whose call shape the rules still match and above by the current
  major. `cors`, `csurf`, `class-transformer` and `@aws-sdk/client-lambda` have
  only ever shipped one usable major. The `ai` range spans v4 because
  `require-max-steps` deliberately accepts both the v4 `maxSteps` option and the
  v5+ `stopWhen` form. The two `typescript` entries reuse the `>=4.8.4` bound
  `@interlace/eslint-devkit` already declares, since these are the same
  type-aware-graceful rules behind the same optional TS program.

  Every range admits the version this repo's `__compatibility__` specs are
  actually tested against, so the declaration cannot drift from what CI proves.

  **Nothing to migrate.** Every entry stays optional, so no install adds a
  package or emits a warning when the SDK is absent. What changes is that a
  consumer on an unsupported major now gets a peer warning instead of nothing —
  which was the point of the metadata in the first place.

- Updated dependencies [[`e8e9ee6`](https://github.com/ofri-peretz/eslint/commit/e8e9ee6d521bac301d0554e54ec22afbe8f49e98)]:
  - @interlace/eslint-devkit@1.7.0

## 3.0.10

### Patch Changes

- [#338](https://github.com/ofri-peretz/eslint/pull/338) [`dc25c81`](https://github.com/ofri-peretz/eslint/commit/dc25c81ffda3c261c9f3d80a87931679cf8c059f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Re-publish every package so npm carries the optimised artifact

  No source changed. This is a no-op patch whose entire purpose is to ship the
  artifact the current build already produces.

  **Manifests.** `scripts` and `devDependencies` are now stripped from every
  published `package.json`. Neither can do anything in a consumer’s
  node_modules — npm never runs one and never installs the other — but they
  shipped in all 27 manifests, cluttered the npm page, and were read by SCA
  tools scanning installed manifests. No package declares a lifecycle hook, so
  nothing observable changes. Every published package is bumped so this applies
  uniformly rather than to a subset.

  **Tarballs.** 20 packages were last published before the build pipeline
  changed and still ship `AGENTS.md`, `CHANGELOG.md`, JSDoc in the emitted
  `.js`, and the full generated `.d.ts` tree:

  | package                            | published | rebuilt | saving  |
  | ---------------------------------- | --------- | ------- | ------- |
  | `eslint-plugin-react-features`     | 547 kB    | 320 kB  | −227 kB |
  | `eslint-plugin-secure-coding`      | 653 kB    | 477 kB  | −176 kB |
  | `eslint-plugin-conventions`        | 241 kB    | 116 kB  | −125 kB |
  | `eslint-plugin-browser-security`   | 380 kB    | 291 kB  | −89 kB  |
  | `eslint-plugin-maintainability`    | 178 kB    | 116 kB  | −62 kB  |
  | `eslint-plugin-react-a11y`         | 232 kB    | 173 kB  | −59 kB  |
  | `eslint-plugin-reliability`        | 148 kB    | 90 kB   | −58 kB  |
  | `eslint-plugin-vercel-ai-security` | 187 kB    | 130 kB  | −57 kB  |
  | `eslint-plugin-operability`        | 90 kB     | 43 kB   | −47 kB  |
  | `eslint-plugin-jwt`                | 140 kB    | 95 kB   | −45 kB  |
  | `eslint-plugin-modularity`         | 98 kB     | 58 kB   | −40 kB  |
  | `eslint-plugin-nestjs-security`    | 122 kB    | 86 kB   | −36 kB  |
  | `eslint-plugin-sqlite-security`    | 54 kB     | 20 kB   | −34 kB  |
  | `eslint-plugin-sequelize-security` | 54 kB     | 21 kB   | −34 kB  |
  | `eslint-plugin-prisma-security`    | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-mysql-security`     | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-typeorm-security`   | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-drizzle-security`   | 52 kB     | 19 kB   | −33 kB  |
  | `eslint-plugin-knex-security`      | 51 kB     | 19 kB   | −32 kB  |
  | `eslint-plugin-modernization`      | 45 kB     | 38 kB   | −7 kB   |

  Those 20 go from 3428 kB to 2169 kB — **−36.7%**. The remaining
  7 were released after the pipeline change and only gain the manifest strip.

  A new check in `scripts/check-published-artifacts.ts` fails the build if
  `scripts` or `devDependencies` ever reappear in a published manifest, so the
  strip cannot silently regress.

  The dependency ranges did **not** need updating: every plugin pins
  `@interlace/eslint-devkit` with a caret that 1.6.0 satisfies, verified by a
  clean install of an unchanged plugin resolving devkit 1.6.0 with zero
  dependencies and no `typescript` in the tree.

- Updated dependencies [[`dc25c81`](https://github.com/ofri-peretz/eslint/commit/dc25c81ffda3c261c9f3d80a87931679cf8c059f)]:
  - @interlace/eslint-devkit@1.6.1

## 3.0.9

### Patch Changes

- [#294](https://github.com/ofri-peretz/eslint/pull/294) [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Rewrite `description` and `keywords` on every published package for npm search discovery. npm ranks on name, description, and keywords, and the registry only picks up these fields at publish — so this is metadata-only and takes effect for each package on its next release.

  **Descriptions now lead with the search phrase.** Every one starts `ESLint plugin for <the thing you'd search>` instead of a brand-first or category-first framing, and names the concrete vulnerabilities the plugin actually detects. Three were corrected while doing so:

  - `eslint-plugin-import-next` claimed "100x faster no-cycle detection". No 100x measurement exists: `CLAIMS.md` records **3.1x end-to-end** (8x in pure rule execution) on a 5,483-file React codebase, and the highest number in any benchmark result is 54.9x on the synthetic corpus. The description now states the real-codebase figure.
  - `eslint-plugin-secure-coding` claimed SQL injection, XSS and CSRF coverage — none of which are its rules. It now names what it does detect: LDAP, XPath, XXE, GraphQL and template injection, unsafe deserialization, ReDoS, missing authentication, and PII in logs.
  - `eslint-plugin-secure-coding` ("89 rules") and `eslint-plugin-react-a11y` ("37 rules") hard-coded rule counts that had drifted from reality. Counts are generated into `interlace-numbers.json`; hand-typed copies are removed rather than corrected.

  **Keywords now match the vocabulary of the plugins that rank.** `eslint-plugin-security`, `eslint-plugin-jsx-a11y`, `eslint-plugin-n` and `eslint-plugin-import` all carry the `eslint` / `eslintplugin` / `eslint-plugin` trio — six of our packages were missing `eslintplugin`, and every one now carries all three plus `static-analysis`, `linting` and `code-quality`. Security plugins add `sast`, `appsec` and `vulnerability`; `node-security` and `secure-coding` also carry `nodesecurity`, the exact keyword `eslint-plugin-security` ranks on. Each plugin gained the CWE identifiers and attack names for what it detects (`cwe-78` command injection, `cwe-22` path traversal, `cwe-89` SQL injection, `cwe-79` XSS, `cwe-347` JWT algorithm confusion, `cwe-352` CSRF, `cwe-943` NoSQL injection), and `node-security` gained the crypto vocabulary it had been missing entirely despite absorbing the crypto rule set (`crypto`, `cryptography`, `weak-hash`, `md5`, `sha1`, `timing-attack`).

  No rule behavior, exports, or configuration changes.

- Updated dependencies [[`e1cdf83`](https://github.com/ofri-peretz/eslint/commit/e1cdf83e3db761907f0ab06f7fc6c1f1da7513a5), [`659f6dc`](https://github.com/ofri-peretz/eslint/commit/659f6dc0181b03b675f72b5949fcf123dd066358)]:
  - @interlace/eslint-devkit@1.4.3

## 3.0.8

### Patch Changes

- [#269](https://github.com/ofri-peretz/eslint/pull/269) [`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - docs: dual-logo README header (Interlace mark + ESLint mark side by side) and closing Interlace footer — refreshes the README rendered on npmjs.com. No runtime changes.

- Updated dependencies [[`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad)]:
  - @interlace/eslint-devkit@1.4.2

## 3.0.7

### Patch Changes

- [#252](https://github.com/ofri-peretz/eslint/pull/252) [`d67e395`](https://github.com/ofri-peretz/eslint/commit/d67e3953c2748ad36e6aebe0f24b1d04e518b4d0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix Codecov badge showing "unknown" — switch from flag to component URL format

## 3.0.6

### Patch Changes

- [#225](https://github.com/ofri-peretz/eslint/pull/225) [`34ff5a8`](https://github.com/ofri-peretz/eslint/commit/34ff5a8e6f5126c5d1c0a524759e0af2b5476b46) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - CI-only: pin all coverage thresholds at 100% (integration target, merges last).

## 3.0.5

### Patch Changes

- [#200](https://github.com/ofri-peretz/eslint/pull/200) [`02e0baf`](https://github.com/ofri-peretz/eslint/commit/02e0baf7a4e8ba83e8b2ec2b82169f733e4f4d87) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix: republish `recommended` preset with the correct plugin namespace

  The published builds of `eslint-plugin-maintainability` and
  `eslint-plugin-operability` shipped a `recommended` config whose plugin KEY
  (`@interlace/maintainability`) did not match its rule PREFIX
  (`@interlace/maintainability/maintainability/…` — doubled). ESLint cannot
  resolve that, so spreading `...configs.recommended` throws
  "could not find plugin" the moment a consumer lints a file — under both
  ESLint 9 and 10.

  The source was corrected in the 2026-05-16 namespace cleanup (alongside
  `react-features`, which has since been republished via other changesets), but
  these two plugins were never bumped — so npm still serves the broken builds and
  they are the only two doubled-namespace plugins still unfixed downstream. This
  republishes them from the corrected source.

  Regression lock: `packages/eslint-config-interlace/src/ecosystem-integrity.test.ts`
  loads every plugin's every config preset into a real ESLint instance and fails
  if any rule→plugin reference cannot be resolved. Run it against the built
  `dist/` in the release pipeline (pre-publish) to also catch a stale-artifact
  publish — the failure mode that let these two ship broken.

## 3.0.4

### Patch Changes

- [#197](https://github.com/ofri-peretz/eslint/pull/197) [`ecb8491`](https://github.com/ofri-peretz/eslint/commit/ecb849121833bf63b00256fa837f329bb721fbac) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - fix: republish `recommended` with correctly-namespaced, unscoped rule ids

  `eslint-plugin-maintainability@3.0.3` and `eslint-plugin-operability@3.0.5`
  shipped a `recommended` preset whose rule ids carried a doubled, scoped plugin
  segment (`@interlace/maintainability/maintainability/cognitive-complexity`)
  that no registered plugin key matched. Enabling the preset alongside any other
  config made ESLint throw at load:

  ```text
  Could not find plugin "@interlace/maintainability/maintainability".
  ```

  (and the equivalent `@interlace/operability/operability` for operability.)

  The source was already corrected to the bare, unscoped form
  (`maintainability/cognitive-complexity` under a `maintainability` plugin key)
  but was never republished, so npm still served the broken build. This release
  ships the corrected build. `plugin.meta.name` is also fixed to the unscoped
  `eslint-plugin-maintainability` (was `@interlace/eslint-plugin-maintainability`,
  which drifted from the package name and every other plugin).

  Each plugin is configured on its own — there is no unified config. No rule
  behaviour changes.

  New regression locks in each plugin's `index.test.ts` reproduce ESLint's rule-id
  resolution, pin the plugin name and key as unscoped, and load each `recommended`
  preset in a real ESLint instance — failing closed if a scoped or doubly
  namespaced config could ship again.

### Bug Fixes

- align codecov component IDs with full package names ([2831b968](https://github.com/ofri-peretz/eslint/commit/2831b968))

### Documentation

- fix changelog header format across all packages ([c3a15082](https://github.com/ofri-peretz/eslint/commit/c3a15082))

### ❤️ Thank You

- Ofri Peretz

## 3.0.3 — 2026-02-08

## 3.0.2 — 2026-02-06

### Bug Fixes

- align codecov component names and update docs components ([0a59a86c](https://github.com/ofri-peretz/eslint/commit/0a59a86c))

### ❤️ Thank You

- Ofri Peretz

## 3.0.1 — 2026-02-02

This was a version bump only for eslint-plugin-maintainability to align it with other projects, there were no code changes.

### Documentation

- 📘 Launched new documentation site: [eslint.interlace.tools](https://eslint.interlace.tools/)
- 📝 Achieved 100% documentation parity (both .md and .mdx files)

## 3.0.0 — 2026-02-02

This was a version bump only for eslint-plugin-maintainability to align it with other projects, there were no code changes.

## 1.0.0 — 2026-01-26

### Added

- Initial stable release with 12 maintainability rules
- LLM-optimized error messages for AI-assisted development
- 100% test coverage across all rules
- ESLint 9 flat config support
- TypeScript type definitions for all rule options

### Rules

#### Complexity Rules

| Rule                        | Description                      |
| :-------------------------- | :------------------------------- |
| `max-cognitive-complexity`  | Limit cognitive complexity score |
| `max-cyclomatic-complexity` | Limit cyclomatic complexity      |
| `max-depth`                 | Limit nesting depth              |
| `max-lines`                 | Limit file length                |
| `max-lines-per-function`    | Limit function length            |
| `max-params`                | Limit function parameters        |

#### Code Smell Rules

| Rule                       | Description                         |
| :------------------------- | :---------------------------------- |
| `no-magic-numbers`         | Disallow magic numbers              |
| `no-nested-ternary`        | Disallow nested ternary expressions |
| `no-deep-callback-nesting` | Disallow deeply nested callbacks    |
| `no-long-parameter-list`   | Disallow long parameter lists       |

#### Clean Code Rules

| Rule                  | Description                                 |
| :-------------------- | :------------------------------------------ |
| `prefer-early-return` | Prefer early returns over nested conditions |
| `no-duplicate-logic`  | Detect duplicated logic blocks (DRY)        |

### Presets

- `recommended` - Balanced maintainability thresholds

### SOLID Principles Mapping

Rules are annotated with SOLID principle alignment:

- Single Responsibility: `max-lines-per-function`, `max-lines`
- Open/Closed: `prefer-early-return`
