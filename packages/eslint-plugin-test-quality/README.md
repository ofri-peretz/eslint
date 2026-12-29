<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-test-quality?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="90" /></picture></a>
  &nbsp;&nbsp;
  <a href="https://oxc.rs" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/oxlint-dark.svg"><img src="https://eslint.interlace.tools/logos/oxlint-light.svg" alt="oxlint" height="90" /></picture></a>
  &nbsp;&nbsp;
  <a href="https://eslint.org" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/eslint-dark.svg"><img src="https://eslint.interlace.tools/logos/eslint-light.svg" alt="ESLint" height="90" /></picture></a>
</p>

<p align="center">
  Test quality rules: tests that can fail, and fail for the right reason.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/eslint-plugin-test-quality" target="_blank"><img src="https://img.shields.io/npm/v/eslint-plugin-test-quality.svg" alt="NPM Version" /></a>
  <a href="https://www.npmjs.com/package/eslint-plugin-test-quality" target="_blank"><img src="https://img.shields.io/npm/dm/eslint-plugin-test-quality.svg" alt="NPM Downloads" /></a>
  <a href="https://packagephobia.com/result?p=eslint-plugin-test-quality" target="_blank"><img src="https://badgen.net/packagephobia/install/eslint-plugin-test-quality" alt="Install Size" /></a>
  <a href="https://opensource.org/licenses/MIT" target="_blank"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="Package License" /></a>
  <a href="https://app.codecov.io/gh/ofri-peretz/eslint/components?components%5B0%5D=eslint-plugin-test-quality" target="_blank"><img src="https://codecov.io/gh/ofri-peretz/eslint/graph/badge.svg?component=eslint-plugin-test-quality" alt="Codecov" /></a>
  <a href="https://github.com/ofri-peretz/eslint" target="_blank"><img src="https://img.shields.io/badge/Since-Dec_2026-blue?logo=rocket&logoColor=white" alt="Since Dec 2026" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/ofri-peretz/eslint" target="_blank"><img src="https://api.securityscorecards.dev/projects/github.com/ofri-peretz/eslint/badge" alt="OpenSSF Scorecard" /></a>
</p>

## Getting Started

- To check out the [guide](https://eslint.interlace.tools/docs/quality/plugin-test-quality?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality), visit [eslint.interlace.tools](https://eslint.interlace.tools/?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality). 📚

<!-- AUTO-GENERATED:INSTALL:START - Do not edit manually -->

```bash
npm install --save-dev eslint eslint-plugin-test-quality
```

```js
// eslint.config.mjs
import { configs } from 'eslint-plugin-test-quality';

export default [configs.recommended];
```

`recommended` is the preset to start with. The others are listed under Configuration Presets below.

Using oxlint or Vite+? Install `oxlint-plugin-test-quality`: the same rules under the same `test-quality/<rule>` IDs, without ESLint. Its [page](https://www.npmjs.com/package/oxlint-plugin-test-quality) has the setup.

<!-- AUTO-GENERATED:INSTALL:END -->

## Description

Test quality rules — assertions that cannot fail, skipped and focused tests, flaky waits.

<!-- AUTO-GENERATED:DOCTRINE:START - Do not edit manually -->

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

<!-- AUTO-GENERATED:DOCTRINE:END -->

## ⚙️ Configuration Presets

| Preset        | Description                                                    |
| :------------ | :------------------------------------------------------------- |
| `recommended` | The rules to start with, as warnings. Enable the rest by name. |

Lint test files only:

```js
// eslint.config.mjs
import { configs } from 'eslint-plugin-test-quality';

export default [
  { files: ['**/*.{test,spec,cy}.{js,jsx,ts,tsx}'], ...configs.recommended },
];
```

`no-incompatible-assertion-types` needs [type information](https://typescript-eslint.io/getting-started/typed-linting/) and `typescript` installed; without them the rule reports nothing.

## 📦 Compatibility

| Package | Version                            |
| :------ | :--------------------------------- |
| ESLint  | `^8.40.0 \|\| ^9.0.0 \|\| ^10.0.0` |
| Node.js | `>=22.13.0`                        |

See the [ESLint Version Support Policy](../../docs/ESLINT_VERSION_SUPPORT.md) — current ecosystem share data, the 20% gate, and the forward-looking exception that covers v10.

## Rules

**Legend**

| Icon | Description                                                        |
| :--: | :----------------------------------------------------------------- |
|  💼  | **Recommended**: Included in the recommended preset.               |
|  ⚠️  | **Warns**: Set to warn in recommended preset.                      |
|  🔧  | **Auto-fixable**: Automatically fixable by the `--fix` CLI option. |
|  💡  | **Suggestions**: Providing code suggestions in IDE.                |
|  🚫  | **Deprecated**: This rule is deprecated.                           |

<!-- AUTO-GENERATED:RULES_TABLE:START - Do not edit manually -->

| Rule                                                                                                                                                                                                                             | CWE | OWASP | CVSS | Description                                                                      | 🧠  | 💼  | ⚠️  | 🔧  | 💡  | 🚫  |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-: | :---: | :--: | :------------------------------------------------------------------------------- | :-: | :-: | :-: | :-: | :-: | :-: |
| [no-assertion-in-cypress-then](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-assertion-in-cypress-then?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                 |     |       |      | Disallow non-retrying assertions after Cypress DOM queries                       | 🟢  |     | ⚠️  |     |     |     |
| [no-assertion-outside-test](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-assertion-outside-test?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                       |     |       |      | Disallow assertions outside a test case or hook                                  | 🟢  |     | ⚠️  |     |     |     |
| [no-async-suite-callback](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-async-suite-callback?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                           |     |       |      | Disallow async suite callbacks                                                   | 🟢  |     | ⚠️  |     |     |     |
| [no-async-test-with-done](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-async-test-with-done?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                           |     |       |      | Disallow mixing async functions and done callbacks in tests                      | 🟢  |     |     |     |     |     |
| [no-bare-assert-call](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-bare-assert-call?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                   |     |       |      | Require assert.ok() instead of calling node:assert directly                      | 🟢  |     | ⚠️  | 🔧  |     |     |
| [no-code-after-done](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-code-after-done?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                     |     |       |      | Disallow code after the done() callback of a test                                | 🟢  |     | ⚠️  |     |     |     |
| [no-compound-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-compound-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                               |     |       |      | Disallow asserting several conditions in one boolean assertion                   | 🟢  |     |     |     |     |     |
| [no-duplicate-parameterized-test-case](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-duplicate-parameterized-test-case?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality) |     |       |      | Disallow duplicate rows in a parameterized test                                  | 🟢  |     | ⚠️  | 🔧  |     |     |
| [no-duplicate-test-title](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-duplicate-test-title?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                           |     |       |      | Disallow duplicate test titles within a suite                                    | 🟢  |     | ⚠️  |     |     |     |
| [no-early-return-test-skip](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-early-return-test-skip?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                       |     |       |      | Disallow skipping a test with an early return                                    | 🟢  |     | ⚠️  |     |     |     |
| [no-empty-parameterized-test-dataset](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-empty-parameterized-test-dataset?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)   |     |       |      | Disallow parameterized tests with no cases                                       | 🟢  |     | ⚠️  |     |     |     |
| [no-empty-test-file](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-empty-test-file?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                     |     |       |      | Disallow test files without a test                                               | 🟢  |     |     |     |     |     |
| [no-empty-test-title](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-empty-test-title?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                   |     |       |      | Disallow empty test and suite titles                                             | 🟢  |     | ⚠️  |     |     |     |
| [no-exclusive-tests](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-exclusive-tests?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                     |     |       |      | Disallow focused (.only) tests and suites                                        | 🟢  |     | ⚠️  |     |     |     |
| [no-fixed-wait](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-fixed-wait?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                               |     |       |      | Disallow fixed-duration waits in UI tests                                        | 🟢  |     | ⚠️  |     |     |     |
| [no-forced-ui-interaction](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-forced-ui-interaction?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                         |     |       |      | Disallow forced UI interactions in browser tests                                 | 🟢  |     | ⚠️  |     |     |     |
| [no-incompatible-assertion-types](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-incompatible-assertion-types?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)           |     |       |      | Disallow equality assertions between incompatible types (needs type information) | 🟠  |     | ⚠️  |     |     |     |
| [no-incomplete-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-incomplete-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                           |     |       |      | Disallow assertions that are never completed                                     | 🟢  |     | ⚠️  |     |     |     |
| [no-indeterminate-chai-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-indeterminate-chai-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)           |     |       |      | Disallow chai assertions that can succeed for more than one reason               | 🟢  |     | ⚠️  |     |     |     |
| [no-interpolated-inline-snapshot](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-interpolated-inline-snapshot?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)           |     |       |      | Disallow interpolation in inline snapshots                                       | 🟢  |     | ⚠️  |     |     |     |
| [no-invalid-disappearance-query](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-invalid-disappearance-query?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)             |     |       |      | Require queryBy* queries when waiting for an element to disappear                | 🟢  |     | ⚠️  | 🔧  |     |     |
| [no-inverted-assertion-arguments](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-inverted-assertion-arguments?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)           |     |       |      | Disallow passing the expected value where the actual value goes                  | 🟢  |     | ⚠️  |     |     |     |
| [no-mismatched-presence-query](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-mismatched-presence-query?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                 |     |       |      | Require getBy* to assert presence and queryBy* to assert absence                 | 🟢  |     | ⚠️  | 🔧  |     |     |
| [no-nested-vitest-mock](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-nested-vitest-mock?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                               |     |       |      | Require vi.mock() at module scope                                                | 🟢  |     | ⚠️  |     |     |     |
| [no-networkidle-wait](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-networkidle-wait?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                   |     |       |      | Disallow networkidle waits in Playwright tests                                   | 🟢  |     |     |     |     |     |
| [no-oversized-mocha-timeout](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-oversized-mocha-timeout?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                     |     |       |      | Disallow Mocha timeouts above the largest timer delay                            | 🟢  |     | ⚠️  |     |     |     |
| [no-self-comparison-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-self-comparison-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                 |     |       |      | Disallow assertions whose arguments repeat each other                            | 🟢  |     | ⚠️  |     |     |     |
| [no-test-retries](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-test-retries?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                           |     |       |      | Disallow configuring retries for flaky tests                                     | 🟢  |     | ⚠️  |     |     |     |
| [no-trivial-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-trivial-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                                 |     |       |      | Disallow assertions that always have the same result                             | 🟢  |     | ⚠️  |     |     |     |
| [no-ui-test-debug-command](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-ui-test-debug-command?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                         |     |       |      | Disallow debugging commands in UI tests                                          | 🟢  |     | ⚠️  | 🔧  |     |     |
| [no-unawaited-async-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-unawaited-async-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                 |     |       |      | Require async assertions to be awaited or returned                               | 🟢  |     | ⚠️  |     |     |     |
| [no-unexplained-test-skip](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-unexplained-test-skip?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                         |     |       |      | Disallow skipping tests without an explanation                                   | 🟢  |     | ⚠️  |     |     |     |
| [no-unspecific-exception-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-unspecific-exception-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)       |     |       |      | Disallow exception tests that accept any error                                   | 🟢  |     | ⚠️  |     |     |     |
| [no-unthrowable-exception-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/no-unthrowable-exception-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)     |     |       |      | Disallow synchronous exception assertions that cannot see the exception          | 🟡  |     | ⚠️  |     |     |     |
| [prefer-parameterized-tests](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/prefer-parameterized-tests?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                     |     |       |      | Require copy-pasted tests that differ only in values to be parameterized         | 🟢  |     | ⚠️  |     |     |     |
| [prefer-specific-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/prefer-specific-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                       |     |       |      | Require the dedicated matcher where one exists                                   | 🟢  |     | ⚠️  |     |     |     |
| [require-hooks-before-test-cases](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/require-hooks-before-test-cases?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)           |     |       |      | Require lifecycle hooks before the test cases of their suite                     | 🟢  |     | ⚠️  |     |     |     |
| [require-test-assertion](https://eslint.interlace.tools/docs/quality/plugin-test-quality/rules/require-test-assertion?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality)                             |     |       |      | Require every test case to assert something                                      | 🟡  |     | ⚠️  |     |     |     |

<!-- AUTO-GENERATED:RULES_TABLE:END -->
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

<!-- AUTO-GENERATED:ECOSYSTEM_TABLE:END -->

<!-- INTERLACE:STAR_CTA:START -->

## Support

Found a false positive? [Open an issue](https://github.com/ofri-peretz/eslint/issues): that is a bug. If the plugin helped, a star on [ofri-peretz/eslint](https://github.com/ofri-peretz/eslint) helps others find it.

<!-- INTERLACE:STAR_CTA:END -->

## 📄 License

MIT © [Ofri Peretz](https://github.com/ofri-peretz)

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-test-quality?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality"><img src="https://eslint.interlace.tools/images/og-test-quality.png" alt="ESLint Interlace Plugin" width="100%" /></a>
</p>

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-test-quality?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="70" /></picture></a>
</p>
