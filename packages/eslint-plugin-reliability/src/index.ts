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
import { requireThenReturn } from './rules/reliability/require-then-return';
import { noNestedThen } from './rules/reliability/no-nested-then';
import { noCallbackInPromise } from './rules/reliability/no-callback-in-promise';
import { noPromiseInCallback } from './rules/reliability/no-promise-in-callback';
import { noFinallyCallbackReturn } from './rules/reliability/no-finally-callback-return';
import { preferAwaitToCallbacks } from './rules/reliability/prefer-await-to-callbacks';
import { preferAwaitToThen } from './rules/reliability/prefer-await-to-then';
import { noNewPromise } from './rules/reliability/no-new-promise';
import { noNewPromiseStatic } from './rules/reliability/no-new-promise-static';
import { promiseExecutorParamNames } from './rules/reliability/promise-executor-param-names';
import { noNonstandardPromiseMethod } from './rules/reliability/no-nonstandard-promise-method';
import { validPromiseMethodArgs } from './rules/reliability/valid-promise-method-args';
import { preferCatch } from './rules/reliability/prefer-catch';
import { noFutureReservedWord } from './rules/reliability/no-future-reserved-word';
import { consistentNewCall } from './rules/reliability/consistent-new-call';
import { noDuplicateTypeConstituent } from './rules/reliability/no-duplicate-type-constituent';
import { noFloatEquality } from './rules/reliability/no-float-equality';
import { noHardcodedIpAddress } from './rules/reliability/no-hardcoded-ip-address';
import { noNodeModulesPathImport } from './rules/reliability/no-node-modules-path-import';
import { noRedundantTruthinessCheck } from './rules/reliability/no-redundant-truthiness-check';
import { noRedundantTypeAlias } from './rules/reliability/no-redundant-type-alias';
import { noStatefulGlobalRegex } from './rules/reliability/no-stateful-global-regex';
import { requireJoinSeparator } from './rules/reliability/require-join-separator';
import { noConfusingArraySplice } from './rules/reliability/no-confusing-array-splice';
import { noConfusingArrayWith } from './rules/reliability/no-confusing-array-with';
import { noAccessorRecursion } from './rules/reliability/no-accessor-recursion';
import { noArrayConcatInLoop } from './rules/reliability/no-array-concat-in-loop';
import { noIgnoredArrayThisArgument } from './rules/reliability/no-ignored-array-this-argument';
import { noArrayCallbackExtraParams } from './rules/reliability/no-array-callback-extra-params';
import { noSharedArrayMutation } from './rules/reliability/no-shared-array-mutation';
import { noCombinableComparison } from './rules/reliability/no-combinable-comparison';
import { requireToFixedDigits } from './rules/reliability/require-to-fixed-digits';
import { noUnclosedSpawnLogFd } from './rules/reliability/no-unclosed-spawn-log-fd';
import { noArraySortForMinMax } from './rules/reliability/no-array-sort-for-min-max';
import { noArraySplice } from './rules/reliability/no-array-splice';
import { noAsyncIteratorCallback } from './rules/reliability/no-async-iterator-callback';
import { noBlobToFile } from './rules/reliability/no-blob-to-file';
import { noBreakInNestedLoop } from './rules/reliability/no-break-in-nested-loop';
import { noCanvasToImage } from './rules/reliability/no-canvas-to-image';
import { noCollectionBracketAccess } from './rules/reliability/no-collection-bracket-access';
import { noComputedPropertyExistenceCheck } from './rules/reliability/no-computed-property-existence-check';
import { noConflictingConstraints } from './rules/reliability/no-conflicting-constraints';
import { noDeclarationsBeforeEarlyExit } from './rules/reliability/no-declarations-before-early-exit';
import { noErrorPropertyAssignment } from './rules/reliability/no-error-property-assignment';
import { noExportsInScripts } from './rules/reliability/no-exports-in-scripts';
import { noForLoop } from './rules/reliability/no-for-loop';
import { noGlobalObjectPropertyAssignment } from './rules/reliability/no-global-object-property-assignment';
import { noImmediateMutation } from './rules/reliability/no-immediate-mutation';
import { noIncompleteAccessorOverride } from './rules/reliability/no-incomplete-accessor-override';
import { noIncorrectQuerySelector } from './rules/reliability/no-incorrect-query-selector';
import { noIncorrectTemplateStringInterpolation } from './rules/reliability/no-incorrect-template-string-interpolation';
import { noInvalidArgumentCount } from './rules/reliability/no-invalid-argument-count';
import { noInvalidBooleanAttributeValue } from './rules/reliability/no-invalid-boolean-attribute-value';
import { noInvalidDomToken } from './rules/reliability/no-invalid-dom-token';
import { noInvalidFetchOptions } from './rules/reliability/no-invalid-fetch-options';
import { noInvalidFileInputAccept } from './rules/reliability/no-invalid-file-input-accept';
import { noInvalidIntlOptions } from './rules/reliability/no-invalid-intl-options';
import { noInvalidPropertyDescriptor } from './rules/reliability/no-invalid-property-descriptor';
import { noInvalidResponseOptions } from './rules/reliability/no-invalid-response-options';
import { noInvalidStyleSetProperty } from './rules/reliability/no-invalid-style-set-property';
import { noInvalidTemporalArithmetic } from './rules/reliability/no-invalid-temporal-arithmetic';
import { noInvalidUrlProtocolComparison } from './rules/reliability/no-invalid-url-protocol-comparison';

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
  'require-then-return': requireThenReturn,
  'no-nested-then': noNestedThen,
  'no-callback-in-promise': noCallbackInPromise,
  'no-promise-in-callback': noPromiseInCallback,
  'no-finally-callback-return': noFinallyCallbackReturn,
  'prefer-await-to-callbacks': preferAwaitToCallbacks,
  'prefer-await-to-then': preferAwaitToThen,
  'no-new-promise': noNewPromise,
  'no-new-promise-static': noNewPromiseStatic,
  'promise-executor-param-names': promiseExecutorParamNames,
  'no-nonstandard-promise-method': noNonstandardPromiseMethod,
  'valid-promise-method-args': validPromiseMethodArgs,
  'prefer-catch': preferCatch,
  'no-future-reserved-word': noFutureReservedWord,
  'consistent-new-call': consistentNewCall,
  'no-duplicate-type-constituent': noDuplicateTypeConstituent,
  'no-float-equality': noFloatEquality,
  'no-hardcoded-ip-address': noHardcodedIpAddress,
  'no-node-modules-path-import': noNodeModulesPathImport,
  'no-redundant-truthiness-check': noRedundantTruthinessCheck,
  'no-redundant-type-alias': noRedundantTypeAlias,
  'no-stateful-global-regex': noStatefulGlobalRegex,
  'require-join-separator': requireJoinSeparator,
  'no-confusing-array-splice': noConfusingArraySplice,
  'no-confusing-array-with': noConfusingArrayWith,
  'no-accessor-recursion': noAccessorRecursion,
  'no-array-concat-in-loop': noArrayConcatInLoop,
  'no-ignored-array-this-argument': noIgnoredArrayThisArgument,
  'no-array-callback-extra-params': noArrayCallbackExtraParams,
  'no-shared-array-mutation': noSharedArrayMutation,
  'no-combinable-comparison': noCombinableComparison,
  'require-to-fixed-digits': requireToFixedDigits,
  'no-unclosed-spawn-log-fd': noUnclosedSpawnLogFd,
  'no-array-sort-for-min-max': noArraySortForMinMax,
  'no-array-splice': noArraySplice,
  'no-async-iterator-callback': noAsyncIteratorCallback,
  'no-blob-to-file': noBlobToFile,
  'no-break-in-nested-loop': noBreakInNestedLoop,
  'no-canvas-to-image': noCanvasToImage,
  'no-collection-bracket-access': noCollectionBracketAccess,
  'no-computed-property-existence-check': noComputedPropertyExistenceCheck,
  'no-conflicting-constraints': noConflictingConstraints,
  'no-declarations-before-early-exit': noDeclarationsBeforeEarlyExit,
  'no-error-property-assignment': noErrorPropertyAssignment,
  'no-exports-in-scripts': noExportsInScripts,
  'no-for-loop': noForLoop,
  'no-global-object-property-assignment': noGlobalObjectPropertyAssignment,
  'no-immediate-mutation': noImmediateMutation,
  'no-incomplete-accessor-override': noIncompleteAccessorOverride,
  'no-incorrect-query-selector': noIncorrectQuerySelector,
  'no-incorrect-template-string-interpolation':
    noIncorrectTemplateStringInterpolation,
  'no-invalid-argument-count': noInvalidArgumentCount,
  'no-invalid-boolean-attribute-value': noInvalidBooleanAttributeValue,
  'no-invalid-dom-token': noInvalidDomToken,
  'no-invalid-fetch-options': noInvalidFetchOptions,
  'no-invalid-file-input-accept': noInvalidFileInputAccept,
  'no-invalid-intl-options': noInvalidIntlOptions,
  'no-invalid-property-descriptor': noInvalidPropertyDescriptor,
  'no-invalid-response-options': noInvalidResponseOptions,
  'no-invalid-style-set-property': noInvalidStyleSetProperty,
  'no-invalid-temporal-arithmetic': noInvalidTemporalArithmetic,
  'no-invalid-url-protocol-comparison': noInvalidUrlProtocolComparison,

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
  'reliability/require-then-return': requireThenReturn,
  'reliability/no-nested-then': noNestedThen,
  'reliability/no-callback-in-promise': noCallbackInPromise,
  'reliability/no-promise-in-callback': noPromiseInCallback,
  'reliability/no-finally-callback-return': noFinallyCallbackReturn,
  'reliability/prefer-await-to-callbacks': preferAwaitToCallbacks,
  'reliability/prefer-await-to-then': preferAwaitToThen,
  'reliability/no-new-promise': noNewPromise,
  'reliability/no-new-promise-static': noNewPromiseStatic,
  'reliability/promise-executor-param-names': promiseExecutorParamNames,
  'reliability/no-nonstandard-promise-method': noNonstandardPromiseMethod,
  'reliability/valid-promise-method-args': validPromiseMethodArgs,
  'reliability/prefer-catch': preferCatch,
  'reliability/no-future-reserved-word': noFutureReservedWord,
  'reliability/consistent-new-call': consistentNewCall,
  'reliability/no-duplicate-type-constituent': noDuplicateTypeConstituent,
  'reliability/no-float-equality': noFloatEquality,
  'reliability/no-hardcoded-ip-address': noHardcodedIpAddress,
  'reliability/no-node-modules-path-import': noNodeModulesPathImport,
  'reliability/no-redundant-truthiness-check': noRedundantTruthinessCheck,
  'reliability/no-redundant-type-alias': noRedundantTypeAlias,
  'reliability/no-stateful-global-regex': noStatefulGlobalRegex,
  'reliability/require-join-separator': requireJoinSeparator,
  'reliability/no-confusing-array-splice': noConfusingArraySplice,
  'reliability/no-confusing-array-with': noConfusingArrayWith,
  'reliability/no-accessor-recursion': noAccessorRecursion,
  'reliability/no-array-concat-in-loop': noArrayConcatInLoop,
  'reliability/no-ignored-array-this-argument': noIgnoredArrayThisArgument,
  'reliability/no-array-callback-extra-params': noArrayCallbackExtraParams,
  'reliability/no-shared-array-mutation': noSharedArrayMutation,
  'reliability/no-combinable-comparison': noCombinableComparison,
  'reliability/require-to-fixed-digits': requireToFixedDigits,
  'reliability/no-unclosed-spawn-log-fd': noUnclosedSpawnLogFd,
  'reliability/no-array-sort-for-min-max': noArraySortForMinMax,
  'reliability/no-array-splice': noArraySplice,
  'reliability/no-async-iterator-callback': noAsyncIteratorCallback,
  'reliability/no-blob-to-file': noBlobToFile,
  'reliability/no-break-in-nested-loop': noBreakInNestedLoop,
  'reliability/no-canvas-to-image': noCanvasToImage,
  'reliability/no-collection-bracket-access': noCollectionBracketAccess,
  'reliability/no-computed-property-existence-check':
    noComputedPropertyExistenceCheck,
  'reliability/no-conflicting-constraints': noConflictingConstraints,
  'reliability/no-declarations-before-early-exit':
    noDeclarationsBeforeEarlyExit,
  'reliability/no-error-property-assignment': noErrorPropertyAssignment,
  'reliability/no-exports-in-scripts': noExportsInScripts,
  'reliability/no-for-loop': noForLoop,
  'reliability/no-global-object-property-assignment':
    noGlobalObjectPropertyAssignment,
  'reliability/no-immediate-mutation': noImmediateMutation,
  'reliability/no-incomplete-accessor-override': noIncompleteAccessorOverride,
  'reliability/no-incorrect-query-selector': noIncorrectQuerySelector,
  'reliability/no-incorrect-template-string-interpolation':
    noIncorrectTemplateStringInterpolation,
  'reliability/no-invalid-argument-count': noInvalidArgumentCount,
  'reliability/no-invalid-boolean-attribute-value':
    noInvalidBooleanAttributeValue,
  'reliability/no-invalid-dom-token': noInvalidDomToken,
  'reliability/no-invalid-fetch-options': noInvalidFetchOptions,
  'reliability/no-invalid-file-input-accept': noInvalidFileInputAccept,
  'reliability/no-invalid-intl-options': noInvalidIntlOptions,
  'reliability/no-invalid-property-descriptor': noInvalidPropertyDescriptor,
  'reliability/no-invalid-response-options': noInvalidResponseOptions,
  'reliability/no-invalid-style-set-property': noInvalidStyleSetProperty,
  'reliability/no-invalid-temporal-arithmetic': noInvalidTemporalArithmetic,
  'reliability/no-invalid-url-protocol-comparison':
    noInvalidUrlProtocolComparison,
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
    version: '5.17.0',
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
      'reliability/no-future-reserved-word': 'error',
      'reliability/consistent-new-call': 'error',
      'reliability/no-duplicate-type-constituent': 'error',
      'reliability/no-float-equality': 'warn',
      'reliability/no-hardcoded-ip-address': 'warn',
      'reliability/no-node-modules-path-import': 'error',
      'reliability/no-redundant-truthiness-check': 'warn',
      'reliability/no-stateful-global-regex': 'warn',
      'reliability/no-async-iterator-callback': 'error',
      'reliability/no-collection-bracket-access': 'error',
      'reliability/no-conflicting-constraints': 'error',
      'reliability/no-error-property-assignment': 'warn',
      'reliability/no-incomplete-accessor-override': 'error',
      'reliability/no-incorrect-query-selector': 'error',
      'reliability/no-incorrect-template-string-interpolation': 'warn',
      'reliability/no-invalid-argument-count': 'error',
      'reliability/no-invalid-boolean-attribute-value': 'error',
      'reliability/no-invalid-dom-token': 'error',
      'reliability/no-invalid-fetch-options': 'error',
      'reliability/no-invalid-file-input-accept': 'error',
      'reliability/no-invalid-intl-options': 'error',
      'reliability/no-invalid-property-descriptor': 'error',
      'reliability/no-invalid-response-options': 'error',
      'reliability/no-invalid-style-set-property': 'error',
      'reliability/no-invalid-temporal-arithmetic': 'error',
      'reliability/no-invalid-url-protocol-comparison': 'error',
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
      'reliability/require-then-return': 'warn',
      'reliability/no-nested-then': 'warn',
      'reliability/no-callback-in-promise': 'warn',
      'reliability/no-promise-in-callback': 'warn',
      'reliability/no-finally-callback-return': 'warn',
      'reliability/no-new-promise-static': 'error',
      'reliability/promise-executor-param-names': 'warn',
      'reliability/valid-promise-method-args': 'warn',
      'reliability/require-join-separator': 'warn',
      'reliability/no-confusing-array-splice': 'warn',
      'reliability/no-confusing-array-with': 'warn',
      'reliability/no-accessor-recursion': 'warn',
      'reliability/no-array-concat-in-loop': 'warn',
      'reliability/no-ignored-array-this-argument': 'warn',
      'reliability/no-array-callback-extra-params': 'warn',
      'reliability/no-shared-array-mutation': 'warn',
      'reliability/no-combinable-comparison': 'warn',
      'reliability/require-to-fixed-digits': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,
} satisfies Record<string, TSESLint.FlatConfig.Config>;

export default plugin;
