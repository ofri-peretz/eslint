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

# eslint-plugin-test-quality

```bash
npm install --save-dev eslint-plugin-test-quality
```

```js
// eslint.config.mjs
import { configs } from 'eslint-plugin-test-quality';

export default [
  { files: ['**/*.{test,spec,cy}.{js,jsx,ts,tsx}'], ...configs.recommended },
];
```

`no-incompatible-assertion-types` needs [type information](https://typescript-eslint.io/getting-started/typed-linting/); without it the rule reports nothing.

## Rules

✅ in `recommended` · 🔧 auto-fix · 💡 suggestion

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

## License

MIT

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-test-quality?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality"><img src="https://eslint.interlace.tools/images/og-test-quality.png" alt="ESLint Interlace Plugin" width="100%" /></a>
</p>

<p align="center">
  <a href="https://eslint.interlace.tools/docs/quality/plugin-test-quality?utm_source=github&utm_medium=referral&utm_campaign=eslint-plugin-test-quality" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="70" /></picture></a>
</p>
