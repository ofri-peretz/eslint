<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-maintainability?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="90" /></picture></a>
  &nbsp;&nbsp;
  <a href="https://oxc.rs" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/oxlint-dark.svg"><img src="https://eslint.interlace.tools/logos/oxlint-light.svg" alt="oxlint" height="90" /></picture></a>
</p>

<p align="center">
  Maintainability rules — complexity ceilings, dead code, and readability guardrails.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/oxlint-plugin-maintainability" target="_blank"><img src="https://img.shields.io/npm/v/oxlint-plugin-maintainability.svg" alt="NPM Version" /></a>
  <a href="https://www.npmjs.com/package/oxlint-plugin-maintainability" target="_blank"><img src="https://img.shields.io/npm/dm/oxlint-plugin-maintainability.svg" alt="NPM Downloads" /></a>
  <a href="https://packagephobia.com/result?p=oxlint-plugin-maintainability" target="_blank"><img src="https://badgen.net/packagephobia/install/oxlint-plugin-maintainability" alt="Install Size" /></a>
  <a href="https://opensource.org/licenses/MIT" target="_blank"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="Package License" /></a>
  <a href="https://app.codecov.io/gh/ofri-peretz/eslint/components?components%5B0%5D=eslint-plugin-maintainability" target="_blank"><img src="https://codecov.io/gh/ofri-peretz/eslint/graph/badge.svg?component=eslint-plugin-maintainability" alt="Codecov" /></a>
  <a href="https://github.com/ofri-peretz/eslint" target="_blank"><img src="https://img.shields.io/badge/Since-Dec_2025-blue?logo=rocket&logoColor=white" alt="Since Dec 2025" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/ofri-peretz/eslint" target="_blank"><img src="https://api.securityscorecards.dev/projects/github.com/ofri-peretz/eslint/badge" alt="OpenSSF Scorecard" /></a>
</p>

## Description

`oxlint-plugin-maintainability` is the [oxlint](https://oxc.rs/docs/guide/usage/linter/js-plugins) and [Vite+](https://viteplus.dev/guide/lint) name for [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability). It carries the same rules under the same IDs (`maintainability/<rule>`), always at the same version, because it re-exports that package rather than copying it. Installing it does not install ESLint.

## Covered natively by oxlint

oxlint already ships 5 of these 62 rules as built-ins. Enable the built-in instead: it is the same check, runs natively, and running both would report every finding twice. Each rule carries the mapping as `meta.interop.nativeEquivalent`.

| This plugin                                   | oxlint built-in                       |
| :-------------------------------------------- | :------------------------------------ |
| `maintainability/consistent-function-scoping` | `unicorn/consistent-function-scoping` |
| `maintainability/error-message`               | `unicorn/error-message`               |
| `maintainability/no-lonely-if`                | `eslint/no-lonely-if`                 |
| `maintainability/no-nested-ternary`           | `eslint/no-nested-ternary`            |
| `maintainability/no-unreadable-iife`          | `unicorn/no-unreadable-iife`          |

What this package adds to oxlint is the other 57: every rule in the table below that is not listed here.

- **Why** — a linter nobody reads protects nothing. We would rather miss a finding
  than spend your attention on one that was never real.
- **How** — evidence, not names. A rule fires on what the code _does_, resolved
  through the AST and ESLint's own scope analysis.
- **What** — every finding carries its fix, in prose for a human and as structured
  JSON for an agent. Security rules add a CWE mapping and, where assigned, a CVSS score.

That trade costs recall, and we measure it:
[methodology](https://github.com/ofri-peretz/eslint/blob/main/BENCHMARK-METHODOLOGY.md)
· [results](https://github.com/ofri-peretz/eslint/blob/main/BENCHMARK-RESULTS.md)
· [a false positive is a bug](https://github.com/ofri-peretz/eslint/issues).

## Getting Started

```bash
npm install oxlint-plugin-maintainability --save-dev
```

### Vite+

```ts
// vite.config.ts
import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    jsPlugins: ['oxlint-plugin-maintainability'],
    rules: {
      'maintainability/no-outer-scope-in-isolated-function': 'error',
    },
  },
});
```

### oxlint

```json
{
  "jsPlugins": ["oxlint-plugin-maintainability"],
  "rules": {
    "maintainability/no-outer-scope-in-isolated-function": "error"
  }
}
```

These are the rules the plugin recommends (💼 in the table below), minus the ones oxlint already ships natively.

### ESLint

Install [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability) instead. It has the same rules, plus presets for ESLint's flat config.

## 📦 Compatibility

| Package | Version                                                          |
| :------ | :--------------------------------------------------------------- |
| oxlint  | verified on `1.96.0`: CI loads every rule ID through `jsPlugins` |
| Vite+   | `lint.jsPlugins` in `vite.config.ts`                             |
| Node.js | `>=22.13.0`                                                      |

## Rules

**Legend**

| Icon | Description                                                               |
| :--: | :------------------------------------------------------------------------ |
|  💼  | **Recommended**: Included in the recommended preset.                      |
|  ⚠️  | **Warns**: Set to warn in recommended preset.                             |
|  🔧  | **Auto-fixable**: Automatically fixable by the `--fix` CLI option.        |
|  💡  | **Suggestions**: Providing code suggestions in IDE.                       |
|  🚫  | **Deprecated**: This rule is deprecated.                                  |
|  🟢  | **Type-unaware**: AST-only, runs in oxlint JS-plugin tier.                |
|  🟡  | **Type-aware (refining)**: pure-AST primary path; types refine precision. |
|  🟠  | **Type-aware (graceful)**: requires TS program; silent without it.        |

| Rule                                                                                                                                                                                                                                   |   CWE    | OWASP | CVSS | Description                                                                                                    | 🧠  | 💼  | ⚠️  | 🔧  | 💡  | 🚫  |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: | :---: | :--: | :------------------------------------------------------------------------------------------------------------- | :-: | :-: | :-: | :-: | :-: | :-: |
| [cognitive-complexity](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/cognitive-complexity?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                 |          |       |      | Enforces a maximum cognitive complexity threshold with refactoring guidance                                    | 🟢  |     | ⚠️  |     | 💡  |     |
| [consistent-function-scoping](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/consistent-function-scoping?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                   |          |       |      | Move functions to the highest possible scope                                                                   | 🟢  |     |     |     | 💡  |     |
| [error-message](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/error-message?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                               |          |       |      | Enforce providing a message when creating built-in Error objects for better debugging.                         | 🟢  |     |     |     | 💡  |     |
| [expression-complexity](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/expression-complexity?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                               |          |       |      | Limit the conditional operators chained in one expression.                                                     | 🟢  |     | ⚠️  |     |     |     |
| [identical-functions](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/identical-functions?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                   | CWE-1104 |       |      | Detects duplicate function implementations with DRY refactoring suggestions                                    | 🟢  |     | ⚠️  |     | 💡  |     |
| [max-nested-calls](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/max-nested-calls?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                         |          |       |      | Limit how deep calls are nested inside call arguments.                                                         | 🟢  |     | ⚠️  |     |     |     |
| [max-parameters](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/max-parameters?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                             |          |       |      | Report functions that take more parameters than a caller can pass correctly.                                   | 🟢  |     | ⚠️  |     | 💡  |     |
| [max-switch-cases](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/max-switch-cases?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                         |          |       |      | Limit the number of non-empty cases in a switch.                                                               | 🟢  |     | ⚠️  |     |     |     |
| [nested-complexity-hotspots](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/nested-complexity-hotspots?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                     |          |       |      | Report control structures nested deeper than a readable limit.                                                 | 🟢  |     |     |     | 💡  |     |
| [no-duplicate-string](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-duplicate-string?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                   |          |       |      | Disallow the same long string literal repeated across a file.                                                  | 🟢  |     | ⚠️  |     |     |     |
| [no-intermediate-array-in-for-of](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-intermediate-array-in-for-of?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)           |          |       |      | Disallow .map() and .filter() directly in a for...of header, which builds an array just to loop over it.       | 🟢  |     | ⚠️  |     |     |     |
| [no-lonely-if](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-lonely-if?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                                 |          |       |      | Disallow if statements as the only statement in else blocks                                                    | 🟢  |     |     |     | 💡  |     |
| [no-misleading-unbraced-body](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-misleading-unbraced-body?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                   |          |       |      | Disallow an unbraced if or loop body followed by a statement indented as if it belonged to the body.           | 🟢  |     | ⚠️  |     |     |     |
| [no-missing-error-context](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-missing-error-context?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                         |          |       |      | Report a thrown value the code proves carries no message, or no stack trace when that is required.             | 🟢  |     |     |     | 💡  |     |
| [no-negated-comparison](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-negated-comparison?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                               |          |       |      | Disallow negating an equality comparison.                                                                      | 🟢  |     | ⚠️  |     |     |     |
| [no-nested-assignment](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-nested-assignment?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                 |          |       |      | Disallow an assignment inside another expression.                                                              | 🟢  |     | ⚠️  |     |     |     |
| [no-nested-functions](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-nested-functions?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                   |          |       |      | Disallow functions nested more than a threshold deep.                                                          | 🟢  |     | ⚠️  |     |     |     |
| [no-nested-switch](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-nested-switch?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                         |          |       |      | Disallow a switch inside another switch.                                                                       | 🟢  |     | ⚠️  |     |     |     |
| [no-nested-template-literals](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-nested-template-literals?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                   |          |       |      | Disallow a template literal with substitutions inside another template literal.                                | 🟢  |     | ⚠️  |     |     |     |
| [no-nested-ternary](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-nested-ternary?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                       |          |       |      | Prevent nested ternary expressions for better readability                                                      | 🟢  |     |     |     | 💡  |     |
| [no-outer-scope-in-isolated-function](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-outer-scope-in-isolated-function?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)   |          |       |      | Disallow functions that are serialised and run elsewhere from using variables of their enclosing scope.        | 🟢  | 💼  |     |     |     |     |
| [no-redundant-assignment](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-redundant-assignment?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                           |          |       |      | Disallow assigning a variable the value it already holds in straight-line code.                                | 🟢  |     | ⚠️  |     |     |     |
| [no-redundant-boolean](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-redundant-boolean?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                 |          |       |      | Disallow boolean literals in comparisons and boolean contexts.                                                 | 🟢  |     | ⚠️  |     |     |     |
| [no-redundant-comparison](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-redundant-comparison?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                           |          |       |      | Disallow a strict equality in an && chain that the other operands already imply.                               | 🟢  |     | ⚠️  |     |     |     |
| [no-redundant-jump](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-redundant-jump?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                       |          |       |      | Disallow a bare return or continue that is the last thing its function or loop does.                           | 🟢  |     | ⚠️  |     |     |     |
| [no-redundant-promise-wrap](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-redundant-promise-wrap?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                       |          |       |      | Disallow returning Promise.resolve or Promise.reject from an async function.                                   | 🟢  |     | ⚠️  |     |     |     |
| [no-repeated-call-wrappers](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-repeated-call-wrappers?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                       |          |       |      | Disallow wrapping every call of a function in the same conversion.                                             | 🟢  |     | ⚠️  |     |     |     |
| [no-same-line-if](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-same-line-if?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                           |          |       |      | Disallow an if on the line where the previous multi-line if ends.                                              | 🟢  |     | ⚠️  |     |     |     |
| [no-same-value-returns](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-same-value-returns?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                               |          |       |      | Disallow a function whose every return gives the same value.                                                   | 🟢  |     | ⚠️  |     |     |     |
| [no-silent-errors](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-silent-errors?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                         |          |       |      | Report catch blocks that do nothing, so an error is never silently swallowed.                                  | 🟢  |     |     |     | 💡  |     |
| [no-unhandled-promise](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unhandled-promise?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                 | CWE-1024 |       |      | Disallow unhandled Promise rejections with LLM-optimized suggestions for proper async error handling.          | 🟢  |     |     |     | 💡  |     |
| [no-unnecessary-array-flat-depth](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-array-flat-depth?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)           |          |       |      | Disallow passing 1 as the depth argument of flat().                                                            | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-array-flat-map](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-array-flat-map?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)               |          |       |      | Disallow flatMap() whose callback always returns a one-item array literal.                                     | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-array-splice-count](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-array-splice-count?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)       |          |       |      | Disallow .length or Infinity as the count argument of splice() and toSpliced().                                | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-await](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-await?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                 |          |       |      | Disallow awaiting values that can never be a promise.                                                          | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-boolean-comparison](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-boolean-comparison?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)       |          |       |      | Disallow strict comparison of a boolean expression against a boolean literal.                                  | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-default-arguments](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-default-arguments?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)         |          |       |      | Disallow passing trailing arguments that equal the default parameter values.                                   | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-fetch-options](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-fetch-options?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                 |          |       |      | Disallow fetch options that repeat their default values.                                                       | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-global-this](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-global-this?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                     |          |       |      | Disallow reading built-in globals through `globalThis`.                                                        | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-nested-ternary](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-nested-ternary?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)               |          |       |      | Disallow a nested ternary that repeats a branch of the outer ternary.                                          | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-parameters](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-parameters?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                       |          |       |      | Disallow a parameter that receives the same literal at every call of a local function.                         | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-polyfills](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-polyfills?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                         |          |       |      | Disallow importing a polyfill for a feature every configured target already ships.                             | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-slice-end](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-slice-end?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                         |          |       |      | Disallow .length or Infinity as the end argument of slice() on a builtin array or string.                      | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-splice](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-splice?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                               |          |       |      | Disallow Array#splice() when shift, unshift, pop, push or nothing at all does the same.                        | 🟢  |     | ⚠️  |     |     |     |
| [no-unnecessary-string-trim](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unnecessary-string-trim?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                     |          |       |      | Disallow trim() before startsWith() or endsWith() on a builtin string when trimStart() or trimEnd() is enough. | 🟢  |     | ⚠️  |     |     |     |
| [no-unreadable-iife](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unreadable-iife?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                     |          |       |      | Disallow unreadable IIFE (Immediately Invoked Function Expression) patterns                                    | 🟢  |     |     |     | 💡  |     |
| [no-unused-builtin-method-return](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unused-builtin-method-return?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)           |          |       |      | Disallow discarding the result of a non-mutating builtin array method.                                         | 🟢  |     | ⚠️  |     |     |     |
| [no-unused-iterator-helper](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unused-iterator-helper?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                       |          |       |      | Disallow calling a lazy iterator helper and discarding the iterator it returns.                                | 🟢  |     | ⚠️  |     |     |     |
| [no-unused-properties](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-unused-properties?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                 |          |       |      | Disallow properties of a local object literal that the file never reads.                                       | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-boolean-cast](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-boolean-cast?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                           |          |       |      | Disallow !! and Boolean() on the value a builtin array predicate callback returns.                             | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-coercion](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-coercion?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                   |          |       |      | Disallow String(), Number(), Boolean(), template and !! coercions of a value that already has that type.       | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-collection-argument](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-collection-argument?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)             |          |       |      | Disallow an empty or nullish argument to new Set(), new Map(), new WeakSet() and new WeakMap().                | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-compound-assignment](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-compound-assignment?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)             |          |       |      | Disallow compound assignments that leave a number unchanged, such as x += 0 and x *= 1.                        | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-delete-check](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-delete-check?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                           |          |       |      | Disallow checking for a key before deleting it from a Map, Set or plain object.                                | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-error-capture-stack-trace](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-error-capture-stack-trace?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability) |          |       |      | Disallow Error.captureStackTrace(this, new.target) in the constructor of a built-in error subclass.            | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-fallback-in-spread](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-fallback-in-spread?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)               |          |       |      | Disallow an empty-object fallback in an object spread.                                                         | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-iterator-to-array](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-iterator-to-array?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                 |          |       |      | Disallow .toArray() on an iterator where an iterable is accepted.                                              | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-length-check](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-length-check?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                           |          |       |      | Disallow an array length check before some(), every() or for…of, which already handle an empty array.          | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-logical-operand](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-logical-operand?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                     |          |       |      | Disallow a logical operand that cannot change the result, such as true && x or x \|\| false.                   | 🟢  |     | ⚠️  |     |     |     |
| [no-useless-recursion](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/no-useless-recursion?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                 |          |       |      | Disallow a function that returns a call to itself, which a loop expresses without stack growth.                | 🟢  |     | ⚠️  |     |     |     |
| [prefer-direct-boolean-return](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/prefer-direct-boolean-return?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                 |          |       |      | Prefer returning a condition over an if that returns true in one branch and false in the other.                | 🟢  |     | ⚠️  |     |     |     |
| [prefer-merged-if](https://eslint.interlace.tools/docs/quality/plugin-maintainability/rules/prefer-merged-if?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability)                                         |          |       |      | Prefer one if with && over an if whose only statement is another if, neither with an else.                     | 🟢  |     | ⚠️  |     |     |     |

<!-- AUTO-GENERATED:ECOSYSTEM_TABLE:START - Do not edit manually -->

## 🔗 Related ESLint Plugins

Part of the **Interlace ESLint ecosystem** — AI-native rules with LLM-optimized error messages:

**Security**

| Plugin                                                                                                 |                                                                               Downloads                                                                                | Description                   |
| :----------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------- |
| [`eslint-plugin-anthropic-security`](https://www.npmjs.com/package/eslint-plugin-anthropic-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-anthropic-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-anthropic-security)  | Anthropic SDK security.       |
| [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-browser-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-browser-security)    | XSS, DOM security.            |
| [`eslint-plugin-drizzle-security`](https://www.npmjs.com/package/eslint-plugin-drizzle-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-drizzle-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-drizzle-security)    | Drizzle security.             |
| [`eslint-plugin-express-security`](https://www.npmjs.com/package/eslint-plugin-express-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-express-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-express-security)    | Express middleware hardening. |
| [`eslint-plugin-gemini-security`](https://www.npmjs.com/package/eslint-plugin-gemini-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-gemini-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-gemini-security)     | Google Gemini SDK security.   |
| [`eslint-plugin-grpc-security`](https://www.npmjs.com/package/eslint-plugin-grpc-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-grpc-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-grpc-security)       | gRPC server security.         |
| [`eslint-plugin-jwt-security`](https://www.npmjs.com/package/eslint-plugin-jwt-security)               |        [![downloads](https://img.shields.io/npm/dt/eslint-plugin-jwt-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-jwt-security)        | Token security.               |
| [`eslint-plugin-knex-security`](https://www.npmjs.com/package/eslint-plugin-knex-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-knex-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-knex-security)       | Knex security.                |
| [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-lambda-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-lambda-security)     | AWS Lambda hardening.         |
| [`eslint-plugin-mcp-sdk-security`](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mcp-sdk-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security)    | MCP SDK security.             |
| [`eslint-plugin-mongodb-security`](https://www.npmjs.com/package/eslint-plugin-mongodb-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mongodb-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mongodb-security)    | MongoDB injection.            |
| [`eslint-plugin-mysql-security`](https://www.npmjs.com/package/eslint-plugin-mysql-security)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mysql-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mysql-security)      | MySQL security.               |
| [`eslint-plugin-nestjs-security`](https://www.npmjs.com/package/eslint-plugin-nestjs-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-nestjs-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-nestjs-security)     | NestJS framework hardening.   |
| [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-node-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-node-security)       | Server-side patterns.         |
| [`eslint-plugin-openai-security`](https://www.npmjs.com/package/eslint-plugin-openai-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-openai-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-openai-security)     | OpenAI SDK security.          |
| [`eslint-plugin-postgresql-security`](https://www.npmjs.com/package/eslint-plugin-postgresql-security) | [![downloads](https://img.shields.io/npm/dt/eslint-plugin-postgresql-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-postgresql-security) | PostgreSQL security.          |
| [`eslint-plugin-prisma-security`](https://www.npmjs.com/package/eslint-plugin-prisma-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-prisma-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-prisma-security)     | Prisma security.              |
| [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-secure-coding.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-secure-coding)       | Injection prevention.         |
| [`eslint-plugin-sequelize-security`](https://www.npmjs.com/package/eslint-plugin-sequelize-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-sequelize-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-sequelize-security)  | Sequelize ORM security.       |
| [`eslint-plugin-sqlite-security`](https://www.npmjs.com/package/eslint-plugin-sqlite-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-sqlite-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-sqlite-security)     | SQLite security.              |
| [`eslint-plugin-supabase-security`](https://www.npmjs.com/package/eslint-plugin-supabase-security)     |   [![downloads](https://img.shields.io/npm/dt/eslint-plugin-supabase-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-supabase-security)   | Supabase security.            |
| [`eslint-plugin-typeorm-security`](https://www.npmjs.com/package/eslint-plugin-typeorm-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-typeorm-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-typeorm-security)    | TypeORM security.             |
| [`eslint-plugin-vercel-ai-security`](https://www.npmjs.com/package/eslint-plugin-vercel-ai-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-vercel-ai-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-vercel-ai-security)  | AI SDK security.              |

**Code quality**

| Plugin                                                                                         |                                                                           Downloads                                                                            | Description                               |
| :--------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------- |
| [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-conventions.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-conventions)     | Team-specific habits and styles.          |
| [`eslint-plugin-import-next`](https://www.npmjs.com/package/eslint-plugin-import-next)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-import-next.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-import-next)     | Fast cycle + import-graph analysis.       |
| [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability) | [![downloads](https://img.shields.io/npm/dt/eslint-plugin-maintainability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-maintainability) | Cognitive load and clean-code patterns.   |
| [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization)     |   [![downloads](https://img.shields.io/npm/dt/eslint-plugin-modernization.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-modernization)   | ESNext migration + syntax evolution.      |
| [`eslint-plugin-modularity`](https://www.npmjs.com/package/eslint-plugin-modularity)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-modularity.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-modularity)      | Structural integrity and DDD patterns.    |
| [`eslint-plugin-operability`](https://www.npmjs.com/package/eslint-plugin-operability)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-operability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-operability)     | Production readiness and resource health. |
| [`eslint-plugin-react-a11y`](https://www.npmjs.com/package/eslint-plugin-react-a11y)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-react-a11y.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-react-a11y)      | React accessibility / WCAG.               |
| [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-react-features.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-react-features)  | React best practices and optimization.    |
| [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-reliability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-reliability)     | Runtime stability and error safety.       |
| [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-test-quality.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-test-quality)    | Tests that can actually fail.             |

<!-- AUTO-GENERATED:ECOSYSTEM_TABLE:END -->

## Support

Found a false positive? [Open an issue](https://github.com/ofri-peretz/eslint/issues): that is a bug. If the plugin helped, a star on [ofri-peretz/eslint](https://github.com/ofri-peretz/eslint) helps others find it.

## 📄 License

MIT © [Ofri Peretz](https://github.com/ofri-peretz)

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-maintainability?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability"><img src="https://eslint.interlace.tools/images/og-maintainability.png" alt="ESLint Interlace Plugin" width="100%" /></a>
</p>

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-maintainability?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-maintainability" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="70" /></picture></a>
</p>
