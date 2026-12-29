# oxlint-plugin-maintainability

All notable changes to `oxlint-plugin-maintainability` are documented here.

Entries below `## <version>` are generated from [changesets](https://github.com/changesets/changesets);
the format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/spec/v2.0.0.html).

## 4.9.0

### Minor Changes

- **✨ Feature** — twenty maintainability rules close gaps against eslint-plugin-unicorn: `no-unnecessary-nested-ternary`, `no-unnecessary-parameters`, `no-unnecessary-polyfills`, `no-unnecessary-slice-end`, `no-unnecessary-splice`, `no-unnecessary-string-trim`, `no-unused-builtin-method-return`, `no-unused-iterator-helper`, `no-unused-properties`, `no-useless-boolean-cast`, `no-useless-coercion`, `no-useless-collection-argument`, `no-useless-compound-assignment`, `no-useless-delete-check`, `no-useless-error-capture-stack-trace`, `no-useless-fallback-in-spread`, `no-useless-iterator-to-array`, `no-useless-length-check`, `no-useless-logical-operand`, `no-useless-recursion`.
- **✨ Feature** — add 19 rules covering `eslint-plugin-unicorn` and `eslint-plugin-sonarjs` checks: `no-useless-switch-case`, `max-lines`, `max-lines-per-function`, `no-unused-function-argument`, `no-useless-spread`, `no-useless-template-literals`, `no-useless-set-construction`, `no-unused-vars`, `no-dead-store`, `unused-import`, `no-useless-concat`, `no-useless-else`, `no-useless-override`, `no-small-switch`, `no-redundant-optional`, `function-return-type`, `no-return-type-any`, `no-selector-parameter`, `no-useless-intersection`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.9.0`

## 4.8.0

### Minor Changes

- **✨ Feature** — twenty maintainability rules close gaps against eslint-plugin-unicorn: `no-unnecessary-nested-ternary`, `no-unnecessary-parameters`, `no-unnecessary-polyfills`, `no-unnecessary-slice-end`, `no-unnecessary-splice`, `no-unnecessary-string-trim`, `no-unused-builtin-method-return`, `no-unused-iterator-helper`, `no-unused-properties`, `no-useless-boolean-cast`, `no-useless-coercion`, `no-useless-collection-argument`, `no-useless-compound-assignment`, `no-useless-delete-check`, `no-useless-error-capture-stack-trace`, `no-useless-fallback-in-spread`, `no-useless-iterator-to-array`, `no-useless-length-check`, `no-useless-logical-operand`, `no-useless-recursion`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.8.0`

## 4.7.4

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.7.4`

## 4.7.3

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.7.3`

## 4.7.2

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.7.2`

## 4.7.1

### Patch Changes

- **🧹 Refactor** — `no-unnecessary-array-flat-map` drops a null check that only produced equivalent mutants; no behaviour change.
- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.7.1`

## 4.7.0

### Minor Changes

- **✨ Feature** — ten maintainability rules close gaps against eslint-plugin-unicorn: `no-redundant-comparison`, `no-repeated-call-wrappers`, `no-unnecessary-array-flat-depth`, `no-unnecessary-array-flat-map`, `no-unnecessary-array-splice-count`, `no-unnecessary-await`, `no-unnecessary-boolean-comparison`, `no-unnecessary-default-arguments`, `no-unnecessary-fetch-options` and `no-unnecessary-global-this`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.7.0`

## 4.6.0

### Minor Changes

- **✨ Feature** — four maintainability rules close gaps against eslint-plugin-sonarjs and eslint-plugin-unicorn: `no-redundant-assignment`, `max-nested-calls`, `no-intermediate-array-in-for-of` and `no-outer-scope-in-isolated-function`.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.6.0`

## 4.5.0

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.5.0`

## 4.4.0

### Minor Changes

- **✨ Feature** — three promise rules now report what eslint-plugin-promise reports, so each may report more on upgrade (see each rule's "Behaviour" section). `no-double-promise-settle` follows every path through the executor (branches, loops, `switch`, `try`/`catch`/`finally`, nested callbacks) and passes all 31 of `no-multiple-resolved`'s cases. `no-redundant-promise-wrap` also reports `Promise.resolve`/`Promise.reject` returned from `.then(ok, err)` and `.catch` handlers: 51/51 of `no-return-wrap`. `no-unhandled-promise` treats `p["catch"](h)` as `.catch`, ignores Cypress `cy` chains and reports an empty `.then` rejection handler: 31/43 of `catch-or-return`, the rest deliberate (a two-argument `.then` counts as handled).

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.4.0`

## 4.3.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.3.1`

## 4.3.0

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.3.0`

## 4.2.0

### Minor Changes

- **✨ Feature** — five rules for promise combinators, listener removal and nesting. In reliability's `recommended` as errors: `no-await-in-promise-combinator` (`Promise.all([await a, b])` runs the awaited one first, not in parallel), `no-single-promise-combinator` (`Promise.all([p])` wraps one promise for nothing) and `no-inline-listener-removal` (`removeEventListener('x', () => …)` removes nothing). In maintainability's `recommended` as warnings: `no-redundant-promise-wrap` (`return Promise.resolve(x)` inside an async function) and `prefer-merged-if` (an `if` whose only statement is another `if`). They match unicorn/no-await-in-promise-methods, no-single-promise-in-promise-methods, no-invalid-remove-event-listener and no-useless-promise-resolve-reject, and sonarjs/no-collapsible-if.

  no-then-property also reports `export * as then from '...'`, a namespace re-export that makes the module thenable.

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.2.0`

## 4.1.0

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.1.0`

## 4.0.8

### Patch Changes

- **🐛 Fix** — no-silent-errors accepts a two-word reason in an empty catch

  With `allowWithComment`, a comment inside an empty catch counted as an explanation only when it matched one of the keywords or ran to three words of prose. `// pre-init — skip` was reported, because the dash is not a word, while a bare `// ignore` passed on the keyword list. Two words that do not open with a placeholder (`todo`, `handle`, `empty`, `nothing`, ...) now count. A single non-keyword word (`// skip`) and a placeholder (`/* handle later */`) still report. The same rule in `eslint-plugin-maintainability` gets the same change. Fixes #1554.

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.8`

## 4.0.7

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.7`

## 4.0.6

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.6`

## 4.0.5

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.5`

## 4.0.4

### Patch Changes

- **📚 Docs** — Getting Started now leads each plugin README, with the ESLint install line and a flat config that loads

  The install block was below the Description and the doctrine, and on 17 of the 31 plugins there was no flat-config snippet on the page at all. `eslint-plugin-secure-coding`'s README showed `...securePlugin.configs.recommended`, which throws `TypeError: ... is not iterable` when pasted, because `configs.recommended` is one object. Every plugin README now opens with `npm install --save-dev eslint <plugin>` and `import { configs } from '<plugin>'` and `export default [configs.recommended]` in an `eslint.config.mjs`, then the Description. A test now loads that snippet in ESLint for every plugin.

  The star banner above the first heading, the footer block with the star counter and the Dev.to ask are replaced by one `## Support` paragraph at the end: report a false positive, or star the repo if the plugin helped.

  `eslint-plugin-import-next` opens with its drop-in grade, read from the newest `benchmarks/results/ilb-import-parity` result with its date: passes 2,035 of 2,135 (95.3%) of eslint-plugin-import 2.32.0's own test cases, measured 2026-11-19.

  Eight taglines now say what the plugin flags instead of "security rules for X" (secure-coding, node-security, browser-security, nestjs-security, express-security, vercel-ai-security, react-a11y, import-next). `eslint-plugin-node-security` adds one proof line: the public repositories that list it, with the date they were checked.

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.4`

## 4.0.3

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.3`

## 4.0.2

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.2`

## 4.0.1

### Patch Changes

- **🧹 Chore** — complete the npm metadata in every package manifest

  Every manifest declares `"sideEffects": false`; no module changes state outside itself when it is loaded, so a bundler may drop what it does not use. The `funding` field is removed: it pointed at the source repository, not at a funding page, so `npm fund` led nowhere useful. Each `oxlint-plugin-*` alias also declares an `exports` map (`.` and `./index.js`, each with `types` first, and `./package.json`); every path that resolved before still resolves. No code changes.

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.1`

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

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@4.0.0`

## 3.3.1

### Patch Changes

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@3.3.1`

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

- **🔗 Dependencies** — updated workspace dependencies: `eslint-plugin-maintainability@3.3.0`
