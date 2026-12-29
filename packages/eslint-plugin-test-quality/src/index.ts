/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint } from '@interlace/eslint-devkit';
import { withCanonicalDocsUrls } from '@interlace/eslint-devkit';

import { noAssertionOutsideTest } from './rules/no-assertion-outside-test';
import { requireTestAssertion } from './rules/require-test-assertion';
import { noUnawaitedAsyncAssertion } from './rules/no-unawaited-async-assertion';
import { noIndeterminateChaiAssertion } from './rules/no-indeterminate-chai-assertion';
import { noCompoundAssertion } from './rules/no-compound-assertion';
import { noOversizedMochaTimeout } from './rules/no-oversized-mocha-timeout';
import { noEarlyReturnTestSkip } from './rules/no-early-return-test-skip';
import { noBareAssertCall } from './rules/no-bare-assert-call';
import { requireHooksBeforeTestCases } from './rules/require-hooks-before-test-cases';
import { noInvertedAssertionArguments } from './rules/no-inverted-assertion-arguments';
import { noCodeAfterDone } from './rules/no-code-after-done';
import { noUiTestDebugCommand } from './rules/no-ui-test-debug-command';
import { noDuplicateParameterizedTestCase } from './rules/no-duplicate-parameterized-test-case';
import { noEmptyParameterizedTestDataset } from './rules/no-empty-parameterized-test-dataset';
import { noDuplicateTestTitle } from './rules/no-duplicate-test-title';
import { noEmptyTestFile } from './rules/no-empty-test-file';
import { noEmptyTestTitle } from './rules/no-empty-test-title';
import { noExclusiveTests } from './rules/no-exclusive-tests';
import { noFixedWait } from './rules/no-fixed-wait';
import { noForcedUiInteraction } from './rules/no-forced-ui-interaction';
import { noIncompatibleAssertionTypes } from './rules/no-incompatible-assertion-types';
import { noIncompleteAssertion } from './rules/no-incomplete-assertion';
import { noInterpolatedInlineSnapshot } from './rules/no-interpolated-inline-snapshot';
import { noAsyncTestWithDone } from './rules/no-async-test-with-done';
import { noNetworkidleWait } from './rules/no-networkidle-wait';
import { noSelfComparisonAssertion } from './rules/no-self-comparison-assertion';
import { noUnexplainedTestSkip } from './rules/no-unexplained-test-skip';
import { noTrivialAssertion } from './rules/no-trivial-assertion';
import { preferParameterizedTests } from './rules/prefer-parameterized-tests';
import { noAssertionInCypressThen } from './rules/no-assertion-in-cypress-then';
import { preferSpecificAssertion } from './rules/prefer-specific-assertion';
import { noTestRetries } from './rules/no-test-retries';
import { noUnthrowableExceptionAssertion } from './rules/no-unthrowable-exception-assertion';
import { noAsyncSuiteCallback } from './rules/no-async-suite-callback';
import { noUnspecificExceptionAssertion } from './rules/no-unspecific-exception-assertion';
import { noInvalidDisappearanceQuery } from './rules/no-invalid-disappearance-query';
import { noMismatchedPresenceQuery } from './rules/no-mismatched-presence-query';
import { noNestedVitestMock } from './rules/no-nested-vitest-mock';

export const rules = {
  'no-assertion-outside-test': noAssertionOutsideTest,
  'require-test-assertion': requireTestAssertion,
  'no-unawaited-async-assertion': noUnawaitedAsyncAssertion,
  'no-indeterminate-chai-assertion': noIndeterminateChaiAssertion,
  'no-compound-assertion': noCompoundAssertion,
  'no-oversized-mocha-timeout': noOversizedMochaTimeout,
  'no-early-return-test-skip': noEarlyReturnTestSkip,
  'no-bare-assert-call': noBareAssertCall,
  'require-hooks-before-test-cases': requireHooksBeforeTestCases,
  'no-inverted-assertion-arguments': noInvertedAssertionArguments,
  'no-code-after-done': noCodeAfterDone,
  'no-ui-test-debug-command': noUiTestDebugCommand,
  'no-duplicate-parameterized-test-case': noDuplicateParameterizedTestCase,
  'no-empty-parameterized-test-dataset': noEmptyParameterizedTestDataset,
  'no-duplicate-test-title': noDuplicateTestTitle,
  'no-empty-test-file': noEmptyTestFile,
  'no-empty-test-title': noEmptyTestTitle,
  'no-exclusive-tests': noExclusiveTests,
  'no-fixed-wait': noFixedWait,
  'no-forced-ui-interaction': noForcedUiInteraction,
  'no-incompatible-assertion-types': noIncompatibleAssertionTypes,
  'no-incomplete-assertion': noIncompleteAssertion,
  'no-interpolated-inline-snapshot': noInterpolatedInlineSnapshot,
  'no-async-test-with-done': noAsyncTestWithDone,
  'no-networkidle-wait': noNetworkidleWait,
  'no-self-comparison-assertion': noSelfComparisonAssertion,
  'no-unexplained-test-skip': noUnexplainedTestSkip,
  'no-trivial-assertion': noTrivialAssertion,
  'prefer-parameterized-tests': preferParameterizedTests,
  'no-assertion-in-cypress-then': noAssertionInCypressThen,
  'prefer-specific-assertion': preferSpecificAssertion,
  'no-test-retries': noTestRetries,
  'no-unthrowable-exception-assertion': noUnthrowableExceptionAssertion,
  'no-async-suite-callback': noAsyncSuiteCallback,
  'no-unspecific-exception-assertion': noUnspecificExceptionAssertion,
  'no-invalid-disappearance-query': noInvalidDisappearanceQuery,
  'no-mismatched-presence-query': noMismatchedPresenceQuery,
  'no-nested-vitest-mock': noNestedVitestMock,
} satisfies Record<string, TSESLint.LooseRuleDefinition>;

withCanonicalDocsUrls('plugin-test-quality', rules);

export const plugin = {
  meta: {
    name: 'eslint-plugin-test-quality',
    version: '0.0.0',
  },
  rules,
} satisfies TSESLint.FlatConfig.Plugin;

export const configs = {
  recommended: {
    plugins: {
      'test-quality': plugin,
    },
    rules: {
      'test-quality/no-assertion-outside-test': 'warn',
      'test-quality/require-test-assertion': 'warn',
      'test-quality/no-unawaited-async-assertion': 'warn',
      'test-quality/no-indeterminate-chai-assertion': 'warn',
      'test-quality/no-oversized-mocha-timeout': 'warn',
      'test-quality/no-early-return-test-skip': 'warn',
      'test-quality/no-bare-assert-call': 'warn',
      'test-quality/require-hooks-before-test-cases': 'warn',
      'test-quality/no-inverted-assertion-arguments': 'warn',
      'test-quality/no-code-after-done': 'warn',
      'test-quality/no-ui-test-debug-command': 'warn',
      'test-quality/no-duplicate-parameterized-test-case': 'warn',
      'test-quality/no-empty-parameterized-test-dataset': 'warn',
      'test-quality/no-duplicate-test-title': 'warn',
      'test-quality/no-empty-test-title': 'warn',
      'test-quality/no-exclusive-tests': 'warn',
      'test-quality/no-fixed-wait': 'warn',
      'test-quality/no-forced-ui-interaction': 'warn',
      'test-quality/no-incompatible-assertion-types': 'warn',
      'test-quality/no-incomplete-assertion': 'warn',
      'test-quality/no-interpolated-inline-snapshot': 'warn',
      'test-quality/no-self-comparison-assertion': 'warn',
      'test-quality/no-unexplained-test-skip': 'warn',
      'test-quality/no-trivial-assertion': 'warn',
      'test-quality/prefer-parameterized-tests': 'warn',
      'test-quality/no-assertion-in-cypress-then': 'warn',
      'test-quality/prefer-specific-assertion': 'warn',
      'test-quality/no-test-retries': 'warn',
      'test-quality/no-unthrowable-exception-assertion': 'warn',
      'test-quality/no-async-suite-callback': 'warn',
      'test-quality/no-unspecific-exception-assertion': 'warn',
      'test-quality/no-invalid-disappearance-query': 'warn',
      'test-quality/no-mismatched-presence-query': 'warn',
      'test-quality/no-nested-vitest-mock': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,
} satisfies Record<string, TSESLint.FlatConfig.Config>;

export default plugin;
