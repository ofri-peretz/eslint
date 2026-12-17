/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint } from '@interlace/eslint-devkit';
import { withCanonicalDocsUrls } from '@interlace/eslint-devkit';

// Error handling rules
import { noUnhandledPromise } from './rules/error-handling/no-unhandled-promise';
import { noSilentErrors } from './rules/error-handling/no-silent-errors';
import { noMissingErrorContext } from './rules/error-handling/no-missing-error-context';
import { errorMessage } from './rules/error-handling/error-message';

// Reliability rules
import { noMissingNullChecks } from './rules/reliability/no-missing-null-checks';
import { noUnsafeTypeNarrowing } from './rules/reliability/no-unsafe-type-narrowing';
import { requireNetworkTimeout } from './rules/reliability/require-network-timeout';
import { noAwaitInLoop } from './rules/reliability/no-await-in-loop';
import { noJsdocTerminatorInExample } from './rules/reliability/no-jsdoc-terminator-in-example';
import { noUnboundedCauseRecursion } from './rules/reliability/no-unbounded-cause-recursion';
import { noAwaitInPromiseCombinator } from './rules/reliability/no-await-in-promise-combinator';
import { noSinglePromiseCombinator } from './rules/reliability/no-single-promise-combinator';
import { noInlineListenerRemoval } from './rules/reliability/no-inline-listener-removal';
import { noIdenticalOperands } from './rules/reliability/no-identical-operands';
import { noCombinedCaseValues } from './rules/reliability/no-combined-case-values';
import { noTransposedAssignmentOperator } from './rules/reliability/no-transposed-assignment-operator';
import { noOverwrittenIncrement } from './rules/reliability/no-overwritten-increment';
import { noUnthrownError } from './rules/reliability/no-unthrown-error';
import { noAllIdenticalBranches } from './rules/reliability/no-all-identical-branches';
import { noDuplicateBranchBody } from './rules/reliability/no-duplicate-branch-body';
import { noOverwrittenElement } from './rules/reliability/no-overwritten-element';
import { noLabelInSwitch } from './rules/reliability/no-label-in-switch';
import { noThenProperty } from './rules/reliability/no-then-property';
import { noWriteOnlyCollection } from './rules/reliability/no-write-only-collection';
import { noEmptyCollectionRead } from './rules/reliability/no-empty-collection-read';
import { noMismatchedLoopCounter } from './rules/reliability/no-mismatched-loop-counter';
import { noXorAsPower } from './rules/reliability/no-xor-as-power';
import { noNegatedEqualityOperand } from './rules/reliability/no-negated-equality-operand';
import { noRepeatedCompoundTarget } from './rules/reliability/no-repeated-compound-target';
import { noAlwaysZeroArithmetic } from './rules/reliability/no-always-zero-arithmetic';
import { noImpossibleLengthComparison } from './rules/reliability/no-impossible-length-comparison';
import { noLoopCounterReassignment } from './rules/reliability/no-loop-counter-reassignment';
import { noEqualityLoopExit } from './rules/reliability/no-equality-loop-exit';
import { noBooleanSortComparator } from './rules/reliability/no-boolean-sort-comparator';
import { noSharedFillReference } from './rules/reliability/no-shared-fill-reference';
import { noDuplicateSetEntry } from './rules/reliability/no-duplicate-set-entry';
import { noLiteralCall } from './rules/reliability/no-literal-call';
import { noVoidResultUse } from './rules/reliability/no-void-result-use';
import { noExtraArguments } from './rules/reliability/no-extra-arguments';
import { noImpossibleCharComparison } from './rules/reliability/no-impossible-char-comparison';
import { noDoublePromiseSettle } from './rules/reliability/no-double-promise-settle';
import { noAccidentalBitwiseOperator } from './rules/reliability/no-accidental-bitwise-operator';
import { noArrayPushResult } from './rules/reliability/no-array-push-result';
import { noAsyncFinallyCallback } from './rules/reliability/no-async-finally-callback';
import { requireJoinSeparator } from './rules/reliability/require-join-separator';
import { noConfusingArraySplice } from './rules/reliability/no-confusing-array-splice';
import { noConfusingArrayWith } from './rules/reliability/no-confusing-array-with';
import { noCombinableComparison } from './rules/reliability/no-combinable-comparison';
import { requireToFixedDigits } from './rules/reliability/require-to-fixed-digits';
import { noUnclosedSpawnLogFd } from './rules/reliability/no-unclosed-spawn-log-fd';

export const rules = {
  'no-unhandled-promise': noUnhandledPromise,
  'no-silent-errors': noSilentErrors,
  'no-missing-error-context': noMissingErrorContext,
  'error-message': errorMessage,
  'no-missing-null-checks': noMissingNullChecks,
  'no-unsafe-type-narrowing': noUnsafeTypeNarrowing,
  'require-network-timeout': requireNetworkTimeout,
  'no-await-in-loop': noAwaitInLoop,
  'no-jsdoc-terminator-in-example': noJsdocTerminatorInExample,
  'no-unbounded-cause-recursion': noUnboundedCauseRecursion,
  'no-await-in-promise-combinator': noAwaitInPromiseCombinator,
  'no-single-promise-combinator': noSinglePromiseCombinator,
  'no-inline-listener-removal': noInlineListenerRemoval,
  'no-identical-operands': noIdenticalOperands,
  'no-combined-case-values': noCombinedCaseValues,
  'no-transposed-assignment-operator': noTransposedAssignmentOperator,
  'no-overwritten-increment': noOverwrittenIncrement,
  'no-unthrown-error': noUnthrownError,
  'no-all-identical-branches': noAllIdenticalBranches,
  'no-duplicate-branch-body': noDuplicateBranchBody,
  'no-overwritten-element': noOverwrittenElement,
  'no-label-in-switch': noLabelInSwitch,
  'no-then-property': noThenProperty,
  'no-write-only-collection': noWriteOnlyCollection,
  'no-empty-collection-read': noEmptyCollectionRead,
  'no-mismatched-loop-counter': noMismatchedLoopCounter,
  'no-xor-as-power': noXorAsPower,
  'no-negated-equality-operand': noNegatedEqualityOperand,
  'no-repeated-compound-target': noRepeatedCompoundTarget,
  'no-always-zero-arithmetic': noAlwaysZeroArithmetic,
  'no-impossible-length-comparison': noImpossibleLengthComparison,
  'no-loop-counter-reassignment': noLoopCounterReassignment,
  'no-equality-loop-exit': noEqualityLoopExit,
  'no-boolean-sort-comparator': noBooleanSortComparator,
  'no-shared-fill-reference': noSharedFillReference,
  'no-duplicate-set-entry': noDuplicateSetEntry,
  'no-literal-call': noLiteralCall,
  'no-void-result-use': noVoidResultUse,
  'no-extra-arguments': noExtraArguments,
  'no-impossible-char-comparison': noImpossibleCharComparison,
  'no-double-promise-settle': noDoublePromiseSettle,
  'no-accidental-bitwise-operator': noAccidentalBitwiseOperator,
  'no-array-push-result': noArrayPushResult,
  'no-async-finally-callback': noAsyncFinallyCallback,
  'require-join-separator': requireJoinSeparator,
  'no-confusing-array-splice': noConfusingArraySplice,
  'no-confusing-array-with': noConfusingArrayWith,
  'no-combinable-comparison': noCombinableComparison,
  'require-to-fixed-digits': requireToFixedDigits,
  'no-unclosed-spawn-log-fd': noUnclosedSpawnLogFd,

  // Categorized names
  'error-handling/no-unhandled-promise': noUnhandledPromise,
  'error-handling/no-silent-errors': noSilentErrors,
  'error-handling/no-missing-error-context': noMissingErrorContext,
  'error-handling/error-message': errorMessage,
  'reliability/no-missing-null-checks': noMissingNullChecks,
  'reliability/no-unsafe-type-narrowing': noUnsafeTypeNarrowing,
  'reliability/require-network-timeout': requireNetworkTimeout,
  'reliability/no-await-in-loop': noAwaitInLoop,
  'reliability/no-jsdoc-terminator-in-example': noJsdocTerminatorInExample,
  'reliability/no-unbounded-cause-recursion': noUnboundedCauseRecursion,
  'reliability/no-await-in-promise-combinator': noAwaitInPromiseCombinator,
  'reliability/no-single-promise-combinator': noSinglePromiseCombinator,
  'reliability/no-inline-listener-removal': noInlineListenerRemoval,
  'reliability/no-identical-operands': noIdenticalOperands,
  'reliability/no-combined-case-values': noCombinedCaseValues,
  'reliability/no-transposed-assignment-operator':
    noTransposedAssignmentOperator,
  'reliability/no-overwritten-increment': noOverwrittenIncrement,
  'reliability/no-unthrown-error': noUnthrownError,
  'reliability/no-all-identical-branches': noAllIdenticalBranches,
  'reliability/no-duplicate-branch-body': noDuplicateBranchBody,
  'reliability/no-overwritten-element': noOverwrittenElement,
  'reliability/no-label-in-switch': noLabelInSwitch,
  'reliability/no-then-property': noThenProperty,
  'reliability/no-write-only-collection': noWriteOnlyCollection,
  'reliability/no-empty-collection-read': noEmptyCollectionRead,
  'reliability/no-mismatched-loop-counter': noMismatchedLoopCounter,
  'reliability/no-xor-as-power': noXorAsPower,
  'reliability/no-negated-equality-operand': noNegatedEqualityOperand,
  'reliability/no-repeated-compound-target': noRepeatedCompoundTarget,
  'reliability/no-always-zero-arithmetic': noAlwaysZeroArithmetic,
  'reliability/no-impossible-length-comparison': noImpossibleLengthComparison,
  'reliability/no-loop-counter-reassignment': noLoopCounterReassignment,
  'reliability/no-equality-loop-exit': noEqualityLoopExit,
  'reliability/no-boolean-sort-comparator': noBooleanSortComparator,
  'reliability/no-shared-fill-reference': noSharedFillReference,
  'reliability/no-duplicate-set-entry': noDuplicateSetEntry,
  'reliability/no-literal-call': noLiteralCall,
  'reliability/no-void-result-use': noVoidResultUse,
  'reliability/no-extra-arguments': noExtraArguments,
  'reliability/no-impossible-char-comparison': noImpossibleCharComparison,
  'reliability/no-double-promise-settle': noDoublePromiseSettle,
  'reliability/no-accidental-bitwise-operator': noAccidentalBitwiseOperator,
  'reliability/no-array-push-result': noArrayPushResult,
  'reliability/no-async-finally-callback': noAsyncFinallyCallback,
  'reliability/require-join-separator': requireJoinSeparator,
  'reliability/no-confusing-array-splice': noConfusingArraySplice,
  'reliability/no-confusing-array-with': noConfusingArrayWith,
  'reliability/no-combinable-comparison': noCombinableComparison,
  'reliability/require-to-fixed-digits': requireToFixedDigits,
  'reliability/no-unclosed-spawn-log-fd': noUnclosedSpawnLogFd,
} satisfies Record<string, TSESLint.RuleModule<string, readonly unknown[]>>;

/**
 * Stamp canonical documentation URLs onto every rule above.
 *
 * Applied as a statement rather than by wrapping the object literal: the docs
 * stats generator locates the rule map with `export const rules ... = {`, and a
 * wrapping call makes that regex miss and silently report zero rules. The helper
 * mutates in place and returns the same object, so this is equivalent.
 */
withCanonicalDocsUrls('plugin-reliability', rules);

export const plugin = {
  meta: {
    name: 'eslint-plugin-reliability',
    version: '5.10.1',
  },
  rules,
} satisfies TSESLint.FlatConfig.Plugin;

export const configs = {
  recommended: {
    plugins: {
      reliability: plugin,
    },
    rules: {
      'reliability/no-silent-errors': 'error',
      'reliability/no-missing-null-checks': 'warn',
      'reliability/require-network-timeout': 'error',
      'reliability/no-await-in-promise-combinator': 'error',
      'reliability/no-single-promise-combinator': 'error',
      'reliability/no-inline-listener-removal': 'error',
      'reliability/no-identical-operands': 'error',
      'reliability/no-combined-case-values': 'error',
      'reliability/no-transposed-assignment-operator': 'error',
      'reliability/no-overwritten-increment': 'error',
      'reliability/no-unthrown-error': 'error',
      'reliability/no-all-identical-branches': 'error',
      'reliability/no-duplicate-branch-body': 'error',
      'reliability/no-overwritten-element': 'error',
      'reliability/no-label-in-switch': 'error',
      'reliability/no-then-property': 'error',
      'reliability/no-write-only-collection': 'warn',
      'reliability/no-empty-collection-read': 'warn',
      'reliability/no-mismatched-loop-counter': 'warn',
      'reliability/no-xor-as-power': 'warn',
      'reliability/no-negated-equality-operand': 'warn',
      'reliability/no-repeated-compound-target': 'warn',
      'reliability/no-always-zero-arithmetic': 'warn',
      'reliability/no-impossible-length-comparison': 'warn',
      'reliability/no-loop-counter-reassignment': 'warn',
      'reliability/no-equality-loop-exit': 'warn',
      'reliability/no-boolean-sort-comparator': 'warn',
      'reliability/no-shared-fill-reference': 'warn',
      'reliability/no-duplicate-set-entry': 'warn',
      'reliability/no-literal-call': 'warn',
      'reliability/no-void-result-use': 'warn',
      'reliability/no-extra-arguments': 'warn',
      'reliability/no-impossible-char-comparison': 'warn',
      'reliability/no-double-promise-settle': 'warn',
      'reliability/no-accidental-bitwise-operator': 'warn',
      'reliability/no-array-push-result': 'warn',
      'reliability/no-async-finally-callback': 'warn',
      'reliability/require-join-separator': 'warn',
      'reliability/no-confusing-array-splice': 'warn',
      'reliability/no-confusing-array-with': 'warn',
      'reliability/no-combinable-comparison': 'warn',
      'reliability/require-to-fixed-digits': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,
} satisfies Record<string, TSESLint.FlatConfig.Config>;

export default plugin;
