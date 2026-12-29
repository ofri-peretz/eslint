# eslint-plugin-conventions

All notable changes to `eslint-plugin-conventions` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 7.11.0

### Minor Changes

- **✨ Feature** — Add `no-empty-link-text`.

## 7.10.0

### Minor Changes

- **✨ Feature** — add `use-type-alias`, `catch-error-name`, `class-reference-in-static-methods`, `comma-spacing`, `comment-content`, `consistent-arrow-return-style`, `consistent-boolean-name`, `consistent-class-member-order`, `consistent-compound-words`
- **✨ Feature** — add `consistent-conditional-object-spread`, `consistent-destructuring`, `consistent-export-decorator-position`, `consistent-function-style`, `consistent-template-literal-escape`, `consistent-tuple-labels`, `default-export-style`, `dom-node-dataset`, `empty-brace-spaces`, `escape-case`
- **✨ Feature** — add `explicit-length-check`, `explicit-timer-delay`, `iteration-fallback-style`, `name-replacements`, `no-array-reduce`, `no-asterisk-prefix-in-documentation-comments`, `no-await-expression-member`, `no-for-each`
- **✨ Feature** — add `no-keyword-prefix`, `no-manually-wrapped-comments`, `no-null`, `no-static-only-class`, `no-this-assignment`, `no-typeof-undefined`, `no-unreadable-array-destructuring`, `no-unreadable-for-of-expression`

## 7.9.0

### Minor Changes

- **✨ Feature** — add `use-type-alias`, `catch-error-name`, `class-reference-in-static-methods`, `comma-spacing`, `comment-content`, `consistent-arrow-return-style`, `consistent-boolean-name`, `consistent-class-member-order`, `consistent-compound-words`

## 7.8.0

### Minor Changes

- **✨ Feature** — add `file-header`, `file-name-differ-from-class`, `max-union-size`, `no-nested-incdec`, `no-sonar-comments`, `no-undefined-assignment`, `prefer-object-literal`, `public-static-readonly`, `shorthand-property-grouping`, `too-many-break-or-continue-in-loop`

## 7.7.1

### Patch Changes

- **🐛 Fix** — Fewer false positives found on 15 real repos: no-commented-code skips prose that opens with if/return/a call, no-nested-then sees later chain links and intermediate-function locals, identical-functions skips subclass constructors, no-misleading-unbraced-body skips minified code.

## 7.7.0

### Minor Changes

- **✨ Feature** — Add `function-name`, `variable-name`, `id-match`, `no-non-function-verb-prefix`, `arrow-function-convention`, `bool-param-default`, `call-argument-line`, `comment-regex`, `declarations-in-global-scope` and `elseif-without-else`.

## 7.6.0

### Minor Changes

- **✨ Feature** — Add `class-name`, `consistent-date-clone`, `consistent-empty-array-spread`, `consistent-json-file-read` and `consistent-optional-chaining`; widen `no-magic-numbers` (`flatDepth`), `require-module-attributes` (autofix) and `custom-error-definition` (`passMessage`).

## 7.5.1

### Patch Changes

- **🐛 Fix** — Reflow each rule's `meta.interop` to the repository's formatting. No behavior change.

## 7.5.0

### Minor Changes

- **✨ Feature** — Add ten rules from the quality gap:

  - `conventions/no-useless-re-export`, `require-module-specifiers`, `require-module-attributes`, `custom-error-definition` (in `recommended` at `warn`), and `prefer-export-from`, `no-todo-tag`, `no-fixme-tag` (opt-in).
  - `modernization/no-global-this`, `prefer-promise-shorthand`, `prefer-while` (in `recommended` at `warn`).

## 7.4.0

### Minor Changes

- **✨ Feature** — Add five rules from the quality gap, each in `recommended` at `warn`:

  - `maintainability/prefer-direct-boolean-return`: return the condition instead of `if (c) return true; return false;`.
  - `maintainability/no-redundant-jump`: a `return;` or `continue;` that is already the last statement.
  - `maintainability/no-negated-comparison`: `!(a === b)` where a direct operator exists.
  - `conventions/no-blanket-eslint-disable`: an `eslint-disable` comment that names no rule (ESLint only).
  - `conventions/no-empty-file`: a source file with no code.

## 7.3.0

### Minor Changes

- **✨ Feature** — The `guidance` preset now lints slash commands (`.claude/commands/**/*.md`, and a plugin's `commands/*.md` beside `.claude-plugin/plugin.json`). A command's description is listed in every session beside the skills', so `guidance-budget` holds its description and body to the skill budgets, and `enforced-rule-in-prose` reads its prose.

## 7.2.1

### Patch Changes

- **🐛 Fix** — AGENTS.md lists the rules in no preset by name on one line (README.md describes each), so the file an agent loads stays inside its guidance budget.
- **🐛 Fix** — `subagent-declares-model` accepts a subagent that denies the built-in tools that write (`disallowedTools: Edit, Write, Bash`) in place of a `tools` allowlist, for subagents whose MCP tools are not known in advance.

## 7.2.0

### Minor Changes

- **✨ Feature** — The guidance rules read a Claude Code plugin's subagents (`agents/*.md` beside `.claude-plugin/plugin.json`) as subagents, and the `guidance` preset lints `**/agents/*.md` for them. Before this, `subagent-declares-model` never saw a plugin's agents.

### Patch Changes

- **🐛 Fix** — The README says the `guidance` preset needs ESLint 9 or later: it runs on the `markdown/gfm` language, and ESLint 8 has no language plugins.
- **🐛 Fix** — no-commented-code false positive on a label-like prose prefix

  `Word:` followed by a run of bare words and a parenthetical aside (e.g.
  `Always: scoped log statement (function-specific log group)`) read as
  commented-out code.

## 7.1.0

### Minor Changes

- **✨ Feature** — `guidance` preset — lint CLAUDE.md, AGENTS.md, skills and subagents for where each rule lives

  Five Markdown rules over agent guidance files, run on `@eslint/markdown` and enabled by the new
  `guidance` preset at `warn`: `guidance-budget` (bytes and lines per always-loaded file, lines and
  description length per skill, with a per-repo ratchet that may only go down),
  `enforced-rule-in-prose` (a `never` / `always` line naming something a tool could check, with no
  link to the rule, hook or lock test that enforces it — or with one, so the line is removable),
  `procedure-in-memory` (a long numbered procedure in a file read on every session),
  `subagent-declares-model` (`model:` and `tools:` in every `.claude/agents/*.md`) and
  `no-duplicated-guidance` (the same line in two always-loaded files). The `recommended` preset is
  unchanged.

## 7.0.4

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

## 7.0.3

### Patch Changes

- **📚 Docs** — ship an AGENTS.md that tells AI assistants how to enable the plugin and what each preset catches

  Generated from the package's own presets and rules, so it cannot drift. `eslint-plugin-secure-coding`: the README no longer shows `...configs.recommended` spread into an array, which threw "not iterable".

## 7.0.2

### Patch Changes

- **📚 Docs** — npm descriptions lead with what people search for

  Each description now opens with the search phrase, such as "ESLint NestJS security rules — …" instead of "ESLint plugin for NestJS security — …". npm search ranks that opening phrase above download counts, so the old wording kept these packages out of the results for searches like "eslint security". The oxlint-plugin-* aliases open the same way, with "Oxlint". No rule or code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.4`

## 7.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@2.0.1`

## 7.0.0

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

## 6.1.1

### Patch Changes

- **🐛 Fix** — rules now decide by code structure, found by the new Quint fidelity models.

  - `analytics-event-naming`: an event name bound to a `const` is read like the literal.
  - `utm-taxonomy`: a UTM value a template placeholder completes (`utm_source=dev${suffix}`) is unknown and no longer reported.
  - `no-raw-cross-property-href`: `href={'…'}` and ``href={`…`}`` are the same raw link as `href="…"`.
  - `prefer-code-point`: an optional call (`s?.charCodeAt(0)`) is reported.
  - `prefer-dom-node-text-content`: destructuring `innerText` out of an element is reported.
  - `no-magic-numbers`: `ignore` matches a negative number as written (`ignore: [-42]` allows `-42`).
  - `no-json-schema-tags`: only JSDoc (`/** */`) block tags are read; `@word` inside prose, plain block comments and JSDoc's own `@enum` / `@const` are no longer reported.
  - `require-data-testid`: a member reference (`ids.submit`) or a choice between stable values is a stable `data-testid`; a name in `requireOn` is in scope even when it is a component without an event handler.
  - `no-console-spaces`: only the side of an argument that touches another is reported (a leading space on the first argument or a trailing one on the last is the message's own); the global `console` is found by binding (`globalThis.console`, `node:console`; an injected `console` is not reported).
  - `consistent-existence-index-check`: the built-in `Object` by binding, so `globalThis.Object.hasOwn` is read.
  - `expiring-todo-comments`: `[-pkg]` comes due once the package is removed, not while it is present.
  - `no-deprecated-api`: `new OldClass()` and a call through a renamed import are reported.
  - `prefer-dependency-version-strategy`: `allowWorkspace` / `allowFile` / `allowLink: false` now report those protocols; the `range` strategy accepts `^` / `~`; `overrides` apply under `strategy: 'any'`.

  Placeholder docs (`no-commented-code`, and the template "Known False Negatives" sections) now state each rule's contract; options that were undocumented (`no-magic-numbers`, `require-data-testid`'s `componentRequiresHandler`) are documented, and `dateFormat` / `warnDaysBeforeRemoval` are documented as having no effect.

## 6.1.0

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

## 6.0.8

### Patch Changes

- **🐛 Fix** — `prefer-dependency-version-strategy` reads manifests, not shapes

  The rule treated any object of package names to version strings as a
  dependency map, so a table of exact versions a compatibility oracle graded got
  one report per entry, and the autofix would have rewritten those pins to
  ranges. It now reads only objects under a `dependencies`, `devDependencies`,
  `peerDependencies` or `optionalDependencies` key. Other objects of that shape
  are no longer reported.

  Two false negatives are fixed on the way, so some projects will see new
  findings:

  - `optionalDependencies` is now checked.
  - The documented `**/package.json` setup through `jsonc-eslint-parser` reported
    nothing, because the rule only matched ESTree `Property` nodes. It now also
    matches `JSONProperty`, so a real `package.json` is linted.

  A quoted `"dependencies"` block in source is no longer reported twice, and an
  unquoted `dependencies:` key is matched by name rather than by the removed
  shape fallback.

- **🐛 Fix** — `ignoreInTests` now skips `.test`/`.spec` files with `.mjs`, `.cjs`, `.mts` and `.cts` extensions.

  Eight rules matched test files with `/\.(test|spec)\.(ts|tsx|js|jsx)$/`, so a
  `foo.test.cjs` or `foo.spec.mts` was linted as production code despite
  `ignoreInTests` defaulting to `true`. They now use `/\.(test|spec)\.[cm]?[jt]sx?$/`,
  the pattern reliability adopted in #1080: `no-commented-code`, `no-silent-errors`,
  `no-missing-error-context`, `no-external-api-calls-in-utils`,
  `no-missing-aria-labels`, `no-keyboard-inaccessible-elements`,
  `no-unnecessary-rerenders` and `react-render-optimization`.

## 6.0.7

### Patch Changes

- **🐛 Fix** — consistent-existence-index-check no longer instructs a rewrite it refuses to perform.

  On a site where converting between the four existence checks would change what
  the code does, the rule correctly withholds its autofix — and then emitted
  `Fix: Use "Object.hasOwn" instead of "in" for property checks` anyway. Applied to
  a duck-type probe of a prototype member, that instruction both fails to compile
  (`Object.hasOwn` is declared `boolean`, not a type predicate, so all narrowing is
  lost) and inverts the answer at runtime (`'on' in emitter` is `true`,
  `Object.hasOwn(emitter, 'on')` is `false`). The rule's own docs say that rewrite
  must not happen.

  Those sites now carry a separate message naming what actually differs — an
  inherited key, method dispatch on the object, or the argument list — instead of
  an instruction to rewrite. Which sites report is unchanged.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.7`

## 6.0.6

### Patch Changes

- **🐛 Fix** — `no-commented-code` grouped across live source and its suggestion deleted it

  The `Program` visitor built groups of "consecutive" comments by walking `getAllComments()` and only breaking the group on a comment that does _not_ look like code. Intervening source was never a boundary, so two code-like comments with a hundred lines of live statements between them formed one group — and the group's suggestion removes `[first.range[0], last.range[1]]` as a single range, taking everything in between with it.

  Minimized, the Quick Fix labelled "Delete the commented code block" reduces

  ```js
  // const a = 1;
  export function realCode() {
    return 42;
  }
  // const b = 2;
  ```

  to a single newline: `realCode` is gone. On burgee's vendored `ora/test.js:1658` the range was 5,604 characters and swallowed the `});` closing the enclosing `test(...)` call, so the output did not parse. The in-source comment above that branch already described the intent as "Multiple consecutive comments"; the implementation grouped comments consecutive in the _filtered_ stream, which is not the same thing.

  Groups now break when live source separates two comments, asked of the token stream rather than of line numbers so blank lines and interleaved prose comments still group as before. Each commented-out region becomes its own report with its own non-destructive fix, which also restores a suppression site for the second region — previously only the first comment carried a marker.

  `createWithMockContext` gains a `getTokenAfter` stub. A real `SourceCode` has one and the rule now needs it; per the standing note in that file, the mock is completed rather than the rule made defensive about a shape ESLint always provides.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.6`

## 6.0.5

### Patch Changes

- **🐛 Fix** — `consistent-existence-index-check` — two detection-scope fixes.

  `#field in obj` is no longer reported — a private-name brand check is not one of the four
  spellings the rule arbitrates, walks no prototype chain, and has no
  own-property form, so the suggested `Object.hasOwn(o, #field)` was a
  SyntaxError. And `obj.hasOwnProperty(key, extra)` is now reported: detection was
  gated on an undocumented argument count, which suppressed the report rather than
  the fix, while the `.call` sibling read the same doc notation as two-or-more.

## 6.0.4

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

## 6.0.3

### Patch Changes

- **🐛 Fix** — `no-magic-numbers` no longer offers a suggestion that fails to parse

  In a braceless single-statement body — `if (col.border) wrapWidth -= 4;` and the `while`/`for`/`else`/labelled equivalents — the extraction suggestion inserted the constant before a statement that is not an element of a statement list, producing `if (col.border) const MAGIC_4 = 4;`. That is `SyntaxError: Unexpected token 'const'` (TS1156), and it also hoisted the guarded statement out of its conditional so it ran unconditionally (TypeScript's own control-flow analysis reports the escape as TS2454). ESLint's rule-tester asserts that an applied suggestion must not produce a parse error, as a requirement written separately from and identically to the one for autofixes, so `suggestion`-not-`fix` does not excuse it — and this rule already treated the same failure mode as a bug once, for `const MAGIC_1e+21`. The suggestion is now withheld when the constant has nowhere legal to go; the report itself still fires. Note the rule-tester's parse guard does not catch this under the TypeScript parser, which recovers from TS1156, so the new fixture asserts the absence of the suggestion explicitly.

- **🐛 Fix** — `prefer-dependency-version-strategy` no longer rewrites objects that are not dependency maps

  The `ObjectExpression` fallback decided "is this a dependency map" from the
  VALUES alone, never the keys — despite its own comment stating the contract as
  "keyed by package name AND every value is a version specifier". Only the second
  conjunct was implemented, so the guard passed vacuously whenever no
  disqualifying sibling was left, and the rule offered a `fixable: 'code'`
  rewrite on data that is not a dependency anywhere:

  - an npm `dist-tags` map (`{ latest: '2.1.0' }`) — keys are TAG names and a
    dist-tag resolves to one exact version, so `^2.1.0` is not a thing npm accepts
  - a manifest's own `version` field (`{ version: '1.0.0' }` → `'^1.0.0'`, an
    unpublishable package.json)

  `{ name: 'x', version: '1.0.0', main: 'index.js' }` was already exempt; narrowing
  it to one property brought the report back.

  The fallback now also reads keys: a key naming a package.json manifest field
  says the object is a manifest, and a block whose parent key is a known
  non-dependency block (`dist-tags`, `versions`, `engines`, …) is skipped
  outright. `dependencies` / `devDependencies` / `peerDependencies` are
  deliberately absent from that list. A block key chosen at runtime names nothing
  and is still read, so the fix buys no new false negative.

  Found by the burgee FP/FN sweep at `packages/compat-oracle/src/registry.test.ts:74`
  and `packages/compat-oracle/src/watch.test.ts:99`.

- **🐛 Fix** — `prefer-dependency-version-strategy` no longer autofixes a range into a caret

  Under the default `caret` strategy the fixer stripped a range OPERATOR as though it were a prefix, so `<2.0.0` autofixed to `^2.0.0` — and the two are disjoint (`semver.intersects('<2.0.0', '^2.0.0') === false`), meaning an unattended `--fix` installed the very major the author had pinned away from. `1.0.0 - 2.0.0` became `^1.0.0 - 2.0.0`, which `semver.validRange` rejects outright. It was never a deliberate policy either: the rule's entry gate admits exactly one operator character, so `>=1.0.0 <2.0.0` — this rule's own documented example of a range — was already exempt while its one-character cousins were rewritten. Range specifiers are now left alone by the `caret`, `tilde` and `exact` strategies, using the same predicate the `range` strategy already applies. Plain versions are still caret-ed exactly as before.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.5`

## 6.0.2

### Patch Changes

- **🐛 Fix** — `no-console-spaces` now re-escapes the string it emits. The fixer spliced the cooked value between single quotes, so `console.log("it's here ")` was rewritten to `console.log('it's here')`, which does not parse; an interior newline produced an unterminated literal, and a backslash silently changed the string's runtime value. ESLint writes that output to disk rather than rolling it back.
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

## 6.0.1

### Patch Changes

- **🐛 Fix** — `filename-case` stops prescribing a rename it would reject

  For a multi-dot basename the suggested name was not a fixed point of the
  rule's own check:

  ```
  Filename "vitest.config.ts" violates kebabCase naming convention
  Fix: Rename file from "vitest.config.ts" to "vitest.config.ts"
  ```

  Performing that rename could never clear the report. The mixed-case form was
  stuck the same way without being identical — `My.Config.ts` suggested
  `my.config.ts`, which `isKebabCase` still rejects, because `getSuggestedName`
  transformed `[a-z][A-Z]`, `_` and whitespace but never `.`.

  Reporting these filenames is unchanged and correct: `.` is not a kebab-case
  character, the stripped-suffix list (`.spec`/`.test`/`.stories`/`.story`/
  `.e2e`/`.d`) is deliberately enumerated, and the docs point at
  `ignore: [/\.config\./]` for config files. Only the target was wrong. The case
  transformers now treat `.` as a word separator, as they already do `-`, `_`
  and whitespace, so every suggestion satisfies `matchesCase`.

## 6.0.0

### Major Changes

- **💥 Breaking** — `consistent-existence-index-check` defaults to `Object.hasOwn`, not `in`

  A default is what a codebase gets for having no opinion, and this one pointed every such codebase at `in` — the one form of the three that answers `true` for an INHERITED key. That is the direction a prototype-pollution guard is written to avoid.

  `Object.hasOwn` exists because `in` and the `hasOwnProperty` dances were each the wrong answer often enough for the language to add a third; eslint core's `prefer-object-has-own` points the same way.

  **What changes for a consumer who set no options.** `key in obj` is now reported and `Object.hasOwn(obj, key)` is not — the reverse of before. Nothing is rewritten across that boundary in either direction: `in` and the own-property checks ask different questions, so only the report is made. The single autofix, `Object.prototype.hasOwnProperty.call(obj, key)` → `Object.hasOwn(obj, key)`, is unchanged.

  ## Migration

  If you set no options and want the old behaviour, name it:

  ```js
  // before — `in` by default
  {
    rules: {
      'conventions/consistent-existence-index-check': 'error',
    },
  }

  // after — the same behaviour, stated
  {
    rules: {
      'conventions/consistent-existence-index-check': ['error', { preferred: 'in' }],
    },
  }
  ```

  If you want the new default, change nothing in your config and fix the reports:

  ```js
  // before — reported under the new default
  if (key in obj) {
  }

  // after
  if (Object.hasOwn(obj, key)) {
  }
  ```

  `--fix` will not do that second one for you, deliberately: `in` also answers for inherited keys, so a machine cannot know whether your code wanted that. Only `Object.prototype.hasOwnProperty.call(obj, key)` → `Object.hasOwn(obj, key)` is autofixed.

  `preferred: 'in'` remains the right setting where a prototype-chain lookup is what the code means. It is now a choice someone makes rather than one they inherit.

  The rule's docs carried a `❌ obj.hasOwnProperty` / `✅ array.includes` example pair that described a different rule entirely; they now show the three reported forms, the one safe rewrite, and why the others are report-only.

### Patch Changes

- **🐛 Fix** — `consistent-existence-index-check` will not splice a sequence expression

  `Object.prototype.hasOwnProperty.call((0, mod.argv), key)` was rewritten to
  `Object.hasOwn(0, mod.argv, key)`. Parentheses belong to the parent node, not
  the node's range, so `getText()` returned `0, mod.argv` and the inner comma was
  promoted to an argument separator. `Object.hasOwn.length === 2`: the rewrite
  asks about `0` and answers `false` where the original answered `true`.

  The rule declares in its own source that "every other pairing is reported
  without a fix, so `--fix` can never change a program's meaning". The existing
  `surplusArguments` guard counts AST arguments — two here — so it never fired;
  the defect was in the arity of the _output_. The fixer is now withheld for an
  argument whose text would splice, the same answer the rule already gives to a
  call the author wrote with a surplus argument.

## 5.3.5

### Patch Changes

- **🐛 Fix** — `consistent-existence-index-check` no longer autofixes between checks that are not equivalent

  Two boundaries the fixer used to cross, either of which changes what the code does.

  **The prototype chain.** `in` walks it and the own-property checks do not, so under the default `preferred: 'in'` a `--fix` turned an own-property check into one that answers `true` for an inherited key — the exact rewrite a parser reading a user-supplied object exists to prevent.

  **The dispatch.** `obj.hasOwnProperty(k)` looks the method up ON `obj`: it throws on a null-prototype object and calls whatever a shadowing own property points at. Rewriting `Object.hasOwn(Object.create(null), k)` into `Object.create(null).hasOwnProperty(k)` turns a working check into a TypeError.

  One conversion survives both and stays fixable: `Object.prototype.hasOwnProperty.call(obj, k)` and `Object.hasOwn(obj, k)` ask the same question through the same dispatch.

  The preference is still reported in every case — which form a codebase writes is the user's style to pick. Only the fix stops, so `--fix` can no longer change a program's meaning.

  Existing cases that asserted the unsafe rewrites as correct output now assert the report with the source unchanged.

## 5.3.4

### Patch Changes

- **🐛 Fix** — `prefer-dependency-version-strategy` no longer reads a manifest as a dependency map

  Any object literal holding one version-like string was checked as if every property were a dependency:

  ```ts
  writeFileSync(
    'package.json',
    JSON.stringify({ name: 'x', version: '1.0.0', main: 'index.js' }),
  );
  // reported: Dependency "version" should use caret version
  ```

  A dependency map is keyed by package name and every value is a version specifier. The object-literal fallback now stands down when any value is not one — a name, a path, a date, a number, an array — so package.json fixtures in tests and records that carry a `version` beside other fields are left alone. Homogeneous maps (`{ react: '18.0.0', lodash: '^4.17.21' }`), maps with dist-tags or `*`, and the `dependencies` block inside a manifest still report.

## 5.3.3

### Patch Changes

- **🐛 Fix** — `no-console-spaces` no longer reports the space beside an interpolation in a template literal

  ``console.error(`No workflows dir at ${dir}`)`` was reported because the
  quasi before `${dir}` ends with a space. The rule looped over every quasi and
  reported any that began or ended with whitespace, so every template literal
  that put a space next to `${…}` was a finding.

  The rule is about leading/trailing whitespace of the whole argument, which
  console would duplicate when it joins parameters. For a template literal that
  means only the first quasi's leading whitespace and the last quasi's trailing
  whitespace. Interior boundaries around interpolations are the body of one
  string, and are no longer checked.

## 5.3.2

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

## 5.3.1

### Patch Changes

- **🐛 Fix** — utm-taxonomy reads tagged quasis again

  `@typescript-eslint` 8.68.0 changed `TemplateElement.value.cooked`: 8.54.0
  typed it `string` and emitted the RAW text for an escape it could not cook,
  8.68.0 types it `string | null` and emits `null`. Both directions were verified
  against a real 8.54.0 install, not read off a changelog.

  `utm-taxonomy` walks every quasi of every `TemplateLiteral`, tagged ones
  included, and reports straight off the text. A null `cooked` meant a
  `String.raw` link with an off-taxonomy `utm_source` stopped being reported at
  all. It falls back to `raw`, locked by a test that fails without it.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.1`

## 5.3.0

### Minor Changes

- **🐛 Fix** — `console['log']` is the same call as `console.log`

  `no-console-spaces` — `console['log'](' x ')` reaches the same property the dotted spelling does, and the rule went
  silent on it. That is the notation bundlers emit, so the rule was off on built
  output.

  A dynamic `o[m]` has no statically known property name, so it is still ignored.

### Patch Changes

- **🐛 Fix** — member gates resolve a quoted key without a second arm

  `prefer-code-point` and `prefer-dom-node-text-content` each carried a
  separate branch for `obj['charCodeAt']` / `element['innerText']` alongside the
  dotted one. `propertyName` answers both, so the duplicate arms are gone rather
  than left as dead code — as is `shouldIgnoreCall`'s runtime-key arm, which the
  caller's own `isCharCodeAtCall` check now filters out first.

- **🐛 Fix** — commented-out code is recognised through a string subscript

  `no-commented-code` decides whether a comment holds code from source-text
  shapes, and every call pattern required a DOT — so `// await
  client['connect']()` did not read as code. Minified or generated code pasted
  into a comment is still commented-out code.

- **🐛 Fix** — remaining member gates resolve a subscripted key

  A member spelled `o['k']` reaches exactly what `o.k` reaches, and these gates
  compared `property.name` before asking what the property was. They now resolve
  through the devkit's `propertyName`, which still abstains on the one shape that
  genuinely cannot be resolved: a key chosen at runtime, whose name is not
  statically known.

- **🧹 Refactor** — `no-console-spaces` returns the console method it resolved, or null

  `SET.has(propertyName(node) as string)` reaches the right answer for the wrong
  reason. `propertyName` returns `string | null` because `o[k]` names a property
  the AST cannot read, and that is not the same answer as "named, and not one of
  these" — the cast collapses both, and `Set.prototype.has(null)` being false is
  what made it look correct.

  2 sites across 1 file now ask the two questions separately, via
  `namesOneOf` / `memberPropertyName` from the devkit or an explicit `!== null`.

  No rule behaviour changes: this package's test count and coverage are unchanged.

- **🐛 Fix** — `no-deprecated-api` reads a subscripted member, and its suggestion stays valid

  `obj['deprecatedMethod']()` calls exactly the API `obj.deprecatedMethod()`
  calls; the rule matched on `property.name` and ignored it. A test had pinned
  that miss under a run named after the coverage line it existed to execute,
  with the genuine refusal `obj[propName]()` listed beside it as though the two
  were the same case.

  The fixer needed correcting in the same change: writing the bare replacement
  over a computed property produced `obj[newMethod]()` — a reference to a
  variable that does not exist, offered to the user as the fix. A computed
  property now keeps its quotes.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.19.0`

## 5.2.1

### Patch Changes

- **🐛 Fix** — Add an install-size badge to the README prelude, linking to each package's packagephobia page. npm renders the README from the last publish, so a badge only appears on npmjs.com after a release.

  Install size rather than bundle size: bundlephobia measures a browser bundle,
  and nobody bundles an ESLint plugin into one, so the number would describe no
  real cost. It was also returning `429` for every package, `react` included.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.2`

## 5.2.0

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

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.18.0`

## 5.1.0

### Minor Changes

- **✨ Feature** — `analytics-event-naming` accepts `copy` as an action verb.

  Copy-to-clipboard is a canonical dev-content action — code blocks, install
  commands — but the fixed verb list rejected it, forcing workaround names
  like `article:code_copy_click` for events that are copies, not clicks.
  `article:code_copy` is now valid.

- **🐛 Fix** — `prefer-dom-node-text-content` no longer gates on the variable's name

  The rule matched a vocabulary — `^(element|el|div|span|node|ref|dom|elem)$`
  plus an `(Element|Node|Ref)$` suffix — before reporting. **Six of seven genuine
  DOM elements were missed** for having ordinary names:

  ```js
  const heading = document.getElementById('x');
  heading.innerText; // not reported
  ```

  `innerText` is defined on `HTMLElement` and nowhere else in the language, so
  anything you read it from is a DOM element — the property access is itself the
  evidence, and a second "does this look like an element" test could only
  subtract.

  The gate is gone rather than replaced. A DOM element arriving as a function
  parameter or an import resolves to nothing, so following the binding instead of
  the name would have traded one set of misses for another.

  `textContent` and every other property remain untouched.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.4`

## 5.0.0

### Major Changes

- **💥 Breaking** — `recommended` no longer enables `no-magic-numbers` ([#694](https://github.com/ofri-peretz/eslint/pull/694))

  It produced **1421** findings on the pinned 8-repository corpus — the largest
  single source in the ecosystem — and the project's own triage records it as
  "correct in contract, and a taste rule by nature". Those two facts together are
  the argument: a taste rule on by default is what makes a consumer stop reading
  the output, and an ignored tool has zero recall regardless of what it detects.

  This is parity with upstream, not a novel opinion. ESLint core ships
  `no-magic-numbers` and deliberately excludes it from `eslint:recommended`.

  **Nothing is removed from the plugin.** The rule is still exported, documented
  and tested — only its membership in `recommended` changed.

  ## Migration

  If you were relying on `recommended` to enable it, add one line. Most projects
  want the opposite and need to do nothing.

  ```js
  // Before — enabled implicitly by the preset
  export default [conventions.configs.recommended];

  // After — enable it explicitly
  export default [
    conventions.configs.recommended,
    { rules: { 'conventions/no-magic-numbers': 'warn' } },
  ];
  ```

  Same reasoning as `eslint-plugin-import-next` 2.4.0, which dropped `order`,
  `first` and `newline-after-import` from its `recommended`.

### Minor Changes

- **✨ Feature** — Three rules no longer report inside generated files: `conventions/no-magic-numbers`, `conventions/no-commented-code` and `modernization/prefer-template-literal`. ([#691](https://github.com/ofri-peretz/eslint/pull/691))

  Each one's remedy is unavailable in a file a generator owns. "Name this
  constant", "delete this commented-out code" and "use a template literal" all
  mean _edit this file_ — and the next codegen run overwrites the edit. The
  finding is correct and unactionable, which is the definition of an effective
  false positive.

  `no-magic-numbers` alone is the largest single source of findings on the pinned
  corpus at 1421, and the project's triage already recorded it as "correct in
  contract, and a taste rule by nature".

  This is not a blanket exemption for generated code. A rule whose finding
  describes what SHIPS — a hardcoded secret, a debug endpoint — still reports
  there, because the artifact reaches production and the fix belongs in the
  generator. The test is whether the finding can be acted on where it is raised.

  Detection keys on the file's own `@generated` / `Code generated by …` banner,
  not on a path convention.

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

- **📚 Docs** — eight published rules finally have documentation ([#683](https://github.com/ofri-peretz/eslint/pull/683))

  `analytics-event-naming`, `no-magic-numbers`, `no-raw-cross-property-href` and
  `utm-taxonomy` (conventions), plus `no-user-controlled-redirect` and deprecation
  notices for `no-missing-cors-check` / `no-missing-csrf-protection` /
  `no-missing-security-headers` (express-security) had implementations, README
  rows and exported ids — but no rule docs. Examples are lifted from each rule's
  own test fixtures. README rules tables regenerated.

- **🔗 Dependencies** — updated workspace dependencies: `@interlace/eslint-devkit@1.17.2`

## 4.3.0

### Minor Changes

- [#604](https://github.com/ofri-peretz/eslint/pull/604) [`3393c4f`](https://github.com/ofri-peretz/eslint/commit/3393c4f9aa87c238348102a7eafaaa73bca6cd26) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-magic-numbers` gains three exemptions, and stops being the highest-volume
  rule in the ecosystem.

  **`detectObjects`** (default `false`) — object property values are no longer
  reported, matching ESLint core's own `no-magic-numbers`, which has shipped that
  default for years. A config object is a place to write literals.

  ```js
  const cfg = { timeout: 5000, retries: 7 }; // no longer reported
  ```

  **`ignoreLoopBounds`** (default `true`) — a numeric bound in a `for` header is
  the loop's shape, not a magic number. The loop **body** still reports.

  **`ignoreLengthComparisons`** (default `true`) — **equality only**.
  `arguments.length === 3` is an arity check; `users.length > 100` is a business
  threshold and still reports.

  **22,942 → 15,924** on a 20-repository corpus; **1,635 → 1,421** on the pinned
  eight.

- [#640](https://github.com/ofri-peretz/eslint/pull/640) [`6f9124e`](https://github.com/ofri-peretz/eslint/commit/6f9124e5e29a7cf7c5e0dde3127bcf219c1538d7) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-magic-numbers` stops reading machine-packed output.

  8 minified bundles carried **2,446 of this rule's 10,129 findings** on the
  pinned corpus, and one of them — `assets/speedscope/import.bcbb2033.js` — was
  1,973 by itself. "Name this constant" is advice to whoever edits the file, and
  nobody edits a bundle.

  Corpus: **10,129 → 7,532.**

  `@interlace/eslint-devkit` gains `isMinifiedFile` and a `skipMinifiedFiles`
  flag on `createRule`, joining `skipTestFiles` and `skipGeneratedFiles`.

  **Decided from the file's own shape, never its path.** `dist/`, `.min.js` and
  `vendor/` are conventions a stranger's repository is free to ignore, and the
  largest offender announces nothing in its name.

  **Average line length, not maximum** — and that distinction is the whole
  predicate. 13 corpus files had a line over 1,000 characters and only 8 were
  minified; the rest were ordinary source with one long line, including SVG icon
  components whose `d` attribute is a single 1,600-character path. Skipping those
  would have been silent recall loss in application code.

  |                     |  average line |
  | ------------------- | ------------: |
  | minified bundles    | 712 – 203,807 |
  | hand-written source |       32 – 58 |

  A 2 KB floor sits under the average, because a short file can exceed it without
  being packed — a one-line barrel re-export is not a bundle.

  Security rules must not set this: a bundle ships and runs, and a minified
  bundle is exactly where a supply-chain problem would hide.

### Patch Changes

- [#599](https://github.com/ofri-peretz/eslint/pull/599) [`43db150`](https://github.com/ofri-peretz/eslint/commit/43db150127c7729f8b4099655fd66d0ea6d4a480) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-commented-code` no longer reports JSDoc blocks.

  An `@example` body is the one place a comment is _supposed_ to contain code:

  ```js
  /**
   * @example
   *     const x = doThing()
   *     return x
   */
  ```

  Found by the 20-repository case ledger, where `/**` was the single largest
  shape — **3,557 → 1,879**, with the pinned corpus unchanged.

  Deliberately narrow: only `/**` is exempt. A plain `/* … */`, which is how
  people actually comment code out, is still checked.

- [#599](https://github.com/ofri-peretz/eslint/pull/599) [`43db150`](https://github.com/ofri-peretz/eslint/commit/43db150127c7729f8b4099655fd66d0ea6d4a480) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-commented-code` reports commented-out STATEMENTS again, whatever they end with.

  The prose fix traded away recall, and the trade was documented as costing
  `// x = 1`. It cost far more — an adversarial wave found **11 of 14** genuinely
  commented-out lines going silent:

  ```js
  // const timeout = 5000
  // import fs from "fs"
  // throw new Error("x")
  // promise.then(x => x).catch(noop)
  ```

  The terminator test is a proxy for "is this a sentence". That is right for a
  line that merely _opens_ with a keyword, and far too blunt for a line that is
  unmistakably a statement. A declaration with an initializer, a module
  specifier, a constructed throw, a call on a member chain, an arrow, a strict
  comparison, a decorator or JSX now count as code regardless of punctuation.

  `throw` and `await` require a call shape after them, because a bare `await`
  matched _"await for the retry window to elapse"_ — the same trap as the keyword
  patterns, one keyword further along.

  A bare fragment with no structure and no terminator — — is still
  silent; the change covers structural shapes, not everything.

  All 14 adversarial shapes now report, with **zero** prose false positives
  across a 9-case prose set, and **zero** new findings on the pinned corpus.

- [#615](https://github.com/ofri-peretz/eslint/pull/615) [`e2452ae`](https://github.com/ofri-peretz/eslint/commit/e2452ae2fbdd5a3970eb4ffe850318f1254cc089) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-magic-numbers`: `ignoreArrayIndexes` exempts an index, not a position.

  The exemption tested only that the literal sat in the index slot of a computed
  member access. It never checked the value, so all of these were silently
  exempt:

  ```js
  arr[3.5]; // not an integer
  arr[1e21]; // past any array's length
  arr[4294967296]; // one past the largest addressable index
  ```

  None of them indexes anything. A non-integer or out-of-range key is an ordinary
  string-keyed property lookup, and the number in it is exactly as magic as one
  anywhere else. This now matches ESLint core, which has always required a
  non-negative integer below the array-length limit.

  `arr[42]` stays exempt — the fix costs no recall on the case the option exists
  for.

  Also fixes the extracted-constant name. `String(1e21)` is `"1e+21"`, and the
  generator replaced only `.`, so the suggestion produced
  `const MAGIC_1e+21 = 1e+21` — not an identifier. Applying it left the file
  unable to parse. Every non-alphanumeric character is now a separator.

  Both were found by an adversarial wave rather than by the corpus: the pinned
  8 repositories contain no such code, so the count there is unchanged at 1,421.

- Updated dependencies [[`3854526`](https://github.com/ofri-peretz/eslint/commit/38545268c6028267787a1cb7c0a7e065babad99c), [`16bae7b`](https://github.com/ofri-peretz/eslint/commit/16bae7ba0451ed19757231be60b8ed88abb35d9e), [`5e0e029`](https://github.com/ofri-peretz/eslint/commit/5e0e029acc7ad5877c915d56bea5f4f707983fe6), [`d81469f`](https://github.com/ofri-peretz/eslint/commit/d81469fa2921043b44b1f042e23cb9148ae72c04), [`a22fd9b`](https://github.com/ofri-peretz/eslint/commit/a22fd9b7755f3988739f9d67a7c209b77836612a), [`6f9124e`](https://github.com/ofri-peretz/eslint/commit/6f9124e5e29a7cf7c5e0dde3127bcf219c1538d7)]:
  - @interlace/eslint-devkit@1.17.0

## 4.2.10

### Patch Changes

- [#594](https://github.com/ofri-peretz/eslint/pull/594) [`c6ab1fa`](https://github.com/ofri-peretz/eslint/commit/c6ab1faf0749625f5063abf46dfd9366ce977f58) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-commented-code` no longer reports English prose.

  On the pinned 8-repository corpus this rule produced **2,441 findings**, and
  the overwhelming majority were sentences. Three mechanics did it:

  ```js
  // Copyright (c) 2018-Present, Okta, Inc.      <- the call pattern allowed a
  //                                                gap before the paren
  // https://developer.mozilla.org/…/fetch       <- `https:` matched `ident:`
  // for widget / idx-js backward compatibility  <- opens with a keyword
  ```

  The discriminator is punctuation: commented-out code is **copied** out of a
  file and keeps its semicolons and braces, while a sentence ends in a word.

  **2,441 → 143**, and what remains is real — `const target =
  actionDefinition.href;`, `err = wwwAuthErr ?? err;`.

  Known trade: a terminator-less fragment such as `// x = 1` is no longer
  reported.

## 4.2.9

### Patch Changes

- [#497](https://github.com/ofri-peretz/eslint/pull/497) [`461f8a8`](https://github.com/ofri-peretz/eslint/commit/461f8a8750b3e3025ca449e97a5f875e5458b45b) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Point `meta.docs.url` at the philosophies' new home

  `utm-taxonomy`, `no-raw-cross-property-href`, and `analytics-event-naming`
  shipped `meta.docs.url` values pointing at `UTM_PHILOSOPHY.md` and
  `ANALYTICS_PHILOSOPHY.md` at the root of this repo. Those documents moved to
  [ofri-peretz/interlace `docs/philosophies/`](https://github.com/ofri-peretz/interlace/tree/main/docs/philosophies),
  so the published URLs now 404 — the "read more" link on every one of these
  diagnostics is dead in `4.2.8`.

  Nothing in CI caught it: `check-links.ts` only scans external URLs in MDX, so
  a `meta.docs.url` string in a rule's `.ts` is invisible to it. Worth a
  follow-up lock that resolves every rule's `meta.docs.url`.

  No rule behaviour changes — five string literals.

- Updated dependencies [[`574b1ae`](https://github.com/ofri-peretz/eslint/commit/574b1aef52bdf06f0e48b3d86e9c67206a5a6617)]:
  - @interlace/eslint-devkit@1.12.0

## 4.2.8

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

## 4.2.7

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

## 4.2.6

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

- Updated dependencies [[`85e57a7`](https://github.com/ofri-peretz/eslint/commit/85e57a7c2facace33cae73749f6385fb8c7da41b), [`74bbf60`](https://github.com/ofri-peretz/eslint/commit/74bbf60fe22feaed15df4330e73db1f72a8cee98), [`e5d31ab`](https://github.com/ofri-peretz/eslint/commit/e5d31abb924de8473ba64093d6d514f3c44049ae), [`1fb1cad`](https://github.com/ofri-peretz/eslint/commit/1fb1caddf8e5c20d43de9cede5d66565b297bee6), [`d1a3d8c`](https://github.com/ofri-peretz/eslint/commit/d1a3d8c62778ed027a8c522a3cf9b12a3b1c90b9)]:
  - @interlace/eslint-devkit@1.8.0

## 4.2.5

### Patch Changes

- [#364](https://github.com/ofri-peretz/eslint/pull/364) [`86baa02`](https://github.com/ofri-peretz/eslint/commit/86baa026485bf93d63f1523d6eb382e0a40cbb3f) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Add the ecosystem and oxlint marks to the README logo row. Each plugin now
  leads with Interlace -> its ecosystem (node, nestjs, express, react, mongodb,
  postgresql, mysql, sqlite, prisma, drizzle, knex, typeorm, sequelize, lambda,
  vercel, jwt) -> oxlint -> ESLint; the generic quality plugins carry the row
  without an ecosystem mark. README-only change - no rule behaviour is affected.
  The patch bump is what carries the new README onto npm, which only refreshes a
  package README on publish.

## 4.2.4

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

## 4.2.3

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

## 4.2.2

### Patch Changes

- [#269](https://github.com/ofri-peretz/eslint/pull/269) [`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - docs: dual-logo README header (Interlace mark + ESLint mark side by side) and closing Interlace footer — refreshes the README rendered on npmjs.com. No runtime changes.

- Updated dependencies [[`7028fe2`](https://github.com/ofri-peretz/eslint/commit/7028fe2668a42266d831014184dcef70e73101ad)]:
  - @interlace/eslint-devkit@1.4.2

## 4.2.1

### Patch Changes

- [#252](https://github.com/ofri-peretz/eslint/pull/252) [`d67e395`](https://github.com/ofri-peretz/eslint/commit/d67e3953c2748ad36e6aebe0f24b1d04e518b4d0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Fix Codecov badge showing "unknown" — switch from flag to component URL format

## 4.2.0

### Minor Changes

- [#241](https://github.com/ofri-peretz/eslint/pull/241) [`69fe7ac`](https://github.com/ofri-peretz/eslint/commit/69fe7ac35589a8be64328fd5aa4fdedb60203a28) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `conventions/utm-taxonomy`: align the taxonomy with the live attribution
  system — add `devto` to `utm_source` and `article` to `utm_medium`, and drop
  the never-shipped `dev_to` spelling.

  The blog's `/go/` redirect handler routes by
  `article_platforms.platform === utm_source`, and those platform rows are
  stored as `'devto'` — the un-underscored form is load-bearing and cannot
  change. Every hand-written article link and the Dev.to publisher transform
  already emit `utm_source=devto&utm_medium=article`; the taxonomy's `dev_to`
  was the outlier. No real link ever carried `dev_to`, so removing it turns
  the rule into a typo guard instead of a cohort-splitter. Runtime consumers
  (visitor-profile inference) still accept `dev_to` on inbound URLs for
  historical links.

## 4.1.0

### Minor Changes

- [#129](https://github.com/ofri-peretz/eslint/pull/129) [`90b970c`](https://github.com/ofri-peretz/eslint/commit/90b970c547f867ee79ec393ecb4da3f3e22f11f0) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - Three new rules at `error` severity enforcing the Observability cluster of the design philosophies (ANALYTICS_PHILOSOPHY.md + UTM_PHILOSOPHY.md):
  - **`utm-taxonomy`** — `utm_source` and `utm_medium` query-param values in any URL string literal must match the fixed taxonomy. Free-text values (`Blog`, `blog_v2`, `BLOG`) destroy joinability in PostHog and are forbidden.
  - **`no-raw-cross-property-href`** — Hand-written `<a href="https://*.interlace.tools/…">` and `<a href="https://ofriperetz.dev/…">` JSX literals are flagged. The blessed escape hatch is the per-property `buildUtmHref()` helper from `lib/utm.ts`.
  - **`analytics-event-naming`** — Vendor-neutral. Matches `<obj>.capture()` (PostHog), `<obj>.track()` (Segment / Mixpanel / Amplitude), and bare `track()` (our primitive). Event names must follow `category:object_action` (lowercase snake_case) with action from a fixed verb list; `$`-prefixed reserved events are exempt; template-literal event names are forbidden.

  Also fixes `compareVersions` in `expiring-todo-comments` to normalise wildcards (`24.x` in `engines.node`) — without this, `parseSemver` returned `null` and the comparator falsely matched every `>= engine TODO` as expired.

- [#148](https://github.com/ofri-peretz/eslint/pull/148) [`82718c2`](https://github.com/ofri-peretz/eslint/commit/82718c282895710d42c36d4679fb24d47f1c35c7) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - feat(no-magic-numbers): add conventions/no-magic-numbers — closes prob_magic_numbers ILB-Arena-Quality FN

  Flags numeric literals that lack a named constant, catching the magic number
  code smell that makes intent unclear.

  **Built-in allowlist:** `-1, 0, 1, 2` are always allowed as universally idiomatic.

  **Context-aware skips (by default):**
  - `const` / `export const` declarations — the literal IS the named constant
  - Array index access: `items[3]` (`ignoreArrayIndexes: true`)
  - Default parameter values: `function f(n = 1000) {}`
  - TypeScript enum initializers: `enum Status { Active = 1 }`
  - Numeric object property keys: `{ 404: 'Not Found' }`

  **Options:** `ignore`, `ignoreArrayIndexes`, `ignoreDefaultValues`, `ignoreEnums`, `ignoreBitwiseExpressions`.

  Added at `warn` severity in `conventions/recommended`.

### Patch Changes

- [#154](https://github.com/ofri-peretz/eslint/pull/154) [`62e67a1`](https://github.com/ofri-peretz/eslint/commit/62e67a154a858b284899e17cfe39606e6bc08427) Thanks [@ofri-peretz](https://github.com/ofri-peretz)! - `no-magic-numbers`: add extract-const suggestion fixer. IDEs now offer a one-click "Extract to named constant" action that inserts a `const MAGIC_<value>` declaration before the containing statement and replaces the literal.

- Updated dependencies [[`736a5fe`](https://github.com/ofri-peretz/eslint/commit/736a5fed47e673f6157ea900b29fe2a54e4bc7df)]:
  - @interlace/eslint-devkit@1.4.1

## 4.0.7 — 2026-02-09

This was a version bump only for eslint-plugin-conventions to align it with other projects, there were no code changes.

## 4.0.5 — 2026-02-08

This was a version bump only for eslint-plugin-conventions to align it with other projects, there were no code changes.

## 4.0.4 — 2026-02-08

### Bug Fixes

- align codecov component IDs with full package names ([2831b968](https://github.com/ofri-peretz/eslint/commit/2831b968))

### Documentation

- fix changelog header format across all packages ([c3a15082](https://github.com/ofri-peretz/eslint/commit/c3a15082))

### ❤️ Thank You

- Ofri Peretz

## 4.0.3 — 2026-02-06

### Bug Fixes

- align codecov component names and update docs components ([0a59a86c](https://github.com/ofri-peretz/eslint/commit/0a59a86c))

### ❤️ Thank You

- Ofri Peretz

## 4.0.2 — 2026-02-02

This was a version bump only for eslint-plugin-conventions to align it with other projects, there were no code changes.

### Documentation

- 📘 Launched new documentation site: [eslint.interlace.tools](https://eslint.interlace.tools/)
- 📝 Achieved 100% documentation parity (both .md and .mdx files)

## 4.0.1 — 2026-02-02

This was a version bump only for eslint-plugin-conventions to align it with other projects, there were no code changes.

## 4.0.0 — 2026-02-02

This was a version bump only for eslint-plugin-conventions to align it with other projects, there were no code changes.

## 3.0.0 — 2026-02-02

This was a version bump only for eslint-plugin-conventions to align it with other projects, there were no code changes.

## 1.0.0 — 2026-01-26

### Added

- Initial stable release with 9 convention rules
- LLM-optimized error messages for AI-assisted development
- 100% test coverage across all rules
- ESLint 9 flat config support
- TypeScript type definitions for all rule options

### Rules

| Rule                                 | Description                                           | 💼  | ⚠️  |
| :----------------------------------- | :---------------------------------------------------- | :-: | :-: |
| `no-commented-code`                  | Disallow commented-out code blocks                    | 💼  | ⚠️  |
| `expiring-todo-comments`             | Enforce expiration dates on TODO comments             | 💼  | ⚠️  |
| `prefer-code-point`                  | Prefer `codePointAt` over `charCodeAt` for Unicode    |     |     |
| `prefer-dom-node-text-content`       | Prefer `textContent` over `innerText` for performance |     |     |
| `no-console-spaces`                  | Disallow leading/trailing spaces in console calls     |     |     |
| `no-deprecated-api`                  | Disallow usage of deprecated Node.js APIs             | 💼  | ⚠️  |
| `prefer-dependency-version-strategy` | Enforce consistent version strategies                 |     |     |
| `filename-case`                      | Enforce consistent file naming conventions            |     |     |
| `consistent-existence-index-check`   | Enforce consistent array index existence checks       |     |     |

### Presets

- `recommended` - Balanced conventions for most teams

### Known Limitations

Documented in `docs/KNOWN-LIMITATIONS.md`:

- `filename-case`: Framework-required names (e.g., `webpack.config.js`) require manual exclude lists
- `no-deprecated-api`: May not detect usage through wrapper libraries
- `expiring-todo-comments`: Requires consistent date formats (ISO 8601 recommended)
