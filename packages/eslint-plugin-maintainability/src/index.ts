/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint } from '@interlace/eslint-devkit';
import { withCanonicalDocsUrls } from '@interlace/eslint-devkit';

// Maintainability rules
import { noRedundantComparison } from './rules/maintainability/no-redundant-comparison';
import { noRepeatedCallWrappers } from './rules/maintainability/no-repeated-call-wrappers';
import { noUnnecessaryArrayFlatDepth } from './rules/maintainability/no-unnecessary-array-flat-depth';
import { noUnnecessaryArrayFlatMap } from './rules/maintainability/no-unnecessary-array-flat-map';
import { noUnnecessaryArraySpliceCount } from './rules/maintainability/no-unnecessary-array-splice-count';
import { noUnnecessaryAwait } from './rules/maintainability/no-unnecessary-await';
import { noUnnecessaryBooleanComparison } from './rules/maintainability/no-unnecessary-boolean-comparison';
import { noUnnecessaryDefaultArguments } from './rules/maintainability/no-unnecessary-default-arguments';
import { noUnnecessaryFetchOptions } from './rules/maintainability/no-unnecessary-fetch-options';
import { noUnnecessaryGlobalThis } from './rules/maintainability/no-unnecessary-global-this';
import { noUnnecessaryNestedTernary } from './rules/maintainability/no-unnecessary-nested-ternary';
import { noUnnecessaryParameters } from './rules/maintainability/no-unnecessary-parameters';
import { noUnnecessaryPolyfills } from './rules/maintainability/no-unnecessary-polyfills';
import { noUnnecessarySliceEnd } from './rules/maintainability/no-unnecessary-slice-end';
import { noUnnecessarySplice } from './rules/maintainability/no-unnecessary-splice';
import { noUnnecessaryStringTrim } from './rules/maintainability/no-unnecessary-string-trim';
import { noUnusedBuiltinMethodReturn } from './rules/maintainability/no-unused-builtin-method-return';
import { noUnusedIteratorHelper } from './rules/maintainability/no-unused-iterator-helper';
import { noUnusedProperties } from './rules/maintainability/no-unused-properties';
import { noUselessBooleanCast } from './rules/maintainability/no-useless-boolean-cast';
import { noUselessCoercion } from './rules/maintainability/no-useless-coercion';
import { noUselessCollectionArgument } from './rules/maintainability/no-useless-collection-argument';
import { noUselessCompoundAssignment } from './rules/maintainability/no-useless-compound-assignment';
import { noUselessDeleteCheck } from './rules/maintainability/no-useless-delete-check';
import { noUselessErrorCaptureStackTrace } from './rules/maintainability/no-useless-error-capture-stack-trace';
import { noUselessFallbackInSpread } from './rules/maintainability/no-useless-fallback-in-spread';
import { noUselessIteratorToArray } from './rules/maintainability/no-useless-iterator-to-array';
import { noUselessLengthCheck } from './rules/maintainability/no-useless-length-check';
import { noUselessLogicalOperand } from './rules/maintainability/no-useless-logical-operand';
import { noUselessRecursion } from './rules/maintainability/no-useless-recursion';
import { functionReturnType } from './rules/maintainability/function-return-type';
import { noRedundantOptional } from './rules/maintainability/no-redundant-optional';
import { noReturnTypeAny } from './rules/maintainability/no-return-type-any';
import { noSelectorParameter } from './rules/maintainability/no-selector-parameter';
import { noSmallSwitch } from './rules/maintainability/no-small-switch';
import { noUselessConcat } from './rules/maintainability/no-useless-concat';
import { noUselessElse } from './rules/maintainability/no-useless-else';
import { noUselessIntersection } from './rules/maintainability/no-useless-intersection';
import { noUselessOverride } from './rules/maintainability/no-useless-override';
import { unusedImport } from './rules/maintainability/unused-import';
import { noUselessSwitchCase } from './rules/maintainability/no-useless-switch-case';
import { maxLines } from './rules/maintainability/max-lines';
import { maxLinesPerFunction } from './rules/maintainability/max-lines-per-function';
import { noUnusedFunctionArgument } from './rules/maintainability/no-unused-function-argument';
import { noUselessSpread } from './rules/maintainability/no-useless-spread';
import { noUselessTemplateLiterals } from './rules/maintainability/no-useless-template-literals';
import { noUselessSetConstruction } from './rules/maintainability/no-useless-set-construction';
import { noUnusedVars } from './rules/maintainability/no-unused-vars';
import { noDeadStore } from './rules/maintainability/no-dead-store';
import { cognitiveComplexity } from './rules/maintainability/cognitive-complexity';
import { nestedComplexityHotspots } from './rules/maintainability/nested-complexity-hotspots';
import { identicalFunctions } from './rules/maintainability/identical-functions';
import { maxParameters } from './rules/maintainability/max-parameters';
import { noLonelyIf } from './rules/maintainability/no-lonely-if';
import { noNestedTernary } from './rules/maintainability/no-nested-ternary';
import { consistentFunctionScoping } from './rules/maintainability/consistent-function-scoping';
import { noUnreadableIife } from './rules/maintainability/no-unreadable-iife';
import { noRedundantPromiseWrap } from './rules/maintainability/no-redundant-promise-wrap';
import { preferMergedIf } from './rules/maintainability/prefer-merged-if';
import { preferDirectBooleanReturn } from './rules/maintainability/prefer-direct-boolean-return';
import { noRedundantJump } from './rules/maintainability/no-redundant-jump';
import { noNegatedComparison } from './rules/maintainability/no-negated-comparison';
import { noSameLineIf } from './rules/maintainability/no-same-line-if';
import { expressionComplexity } from './rules/maintainability/expression-complexity';
import { maxSwitchCases } from './rules/maintainability/max-switch-cases';
import { noDuplicateString } from './rules/maintainability/no-duplicate-string';
import { noNestedAssignment } from './rules/maintainability/no-nested-assignment';
import { noNestedFunctions } from './rules/maintainability/no-nested-functions';
import { noNestedSwitch } from './rules/maintainability/no-nested-switch';
import { noNestedTemplateLiterals } from './rules/maintainability/no-nested-template-literals';
import { noRedundantBoolean } from './rules/maintainability/no-redundant-boolean';
import { noMisleadingUnbracedBody } from './rules/maintainability/no-misleading-unbraced-body';
import { noSameValueReturns } from './rules/maintainability/no-same-value-returns';

// Error-handling rules (wired 2026-05-09 — implementations + docs both
// existed but the plugin index didn't register them; users following the
// docs couldn't enable them. They are also exported by `eslint-plugin-
// reliability` under the same names — the dual export is intentional
// because the rules apply to both maintainability and reliability concerns).
import { errorMessage } from './rules/error-handling/error-message';
import { noMissingErrorContext } from './rules/error-handling/no-missing-error-context';
import { noSilentErrors } from './rules/error-handling/no-silent-errors';
import { noUnhandledPromise } from './rules/error-handling/no-unhandled-promise';
import { maxNestedCalls } from './rules/maintainability/max-nested-calls';
import { noIntermediateArrayInForOf } from './rules/maintainability/no-intermediate-array-in-for-of';
import { noRedundantAssignment } from './rules/maintainability/no-redundant-assignment';
import { noOuterScopeInIsolatedFunction } from './rules/maintainability/no-outer-scope-in-isolated-function';

export const rules = {
  'cognitive-complexity': cognitiveComplexity,
  'nested-complexity-hotspots': nestedComplexityHotspots,
  'identical-functions': identicalFunctions,
  'max-parameters': maxParameters,
  'no-lonely-if': noLonelyIf,
  'no-nested-ternary': noNestedTernary,
  'consistent-function-scoping': consistentFunctionScoping,
  'no-unreadable-iife': noUnreadableIife,
  'no-redundant-promise-wrap': noRedundantPromiseWrap,
  'prefer-merged-if': preferMergedIf,
  'prefer-direct-boolean-return': preferDirectBooleanReturn,
  'no-redundant-jump': noRedundantJump,
  'no-negated-comparison': noNegatedComparison,
  'no-same-line-if': noSameLineIf,
  'expression-complexity': expressionComplexity,
  'max-switch-cases': maxSwitchCases,
  'no-duplicate-string': noDuplicateString,
  'no-nested-assignment': noNestedAssignment,
  'no-nested-functions': noNestedFunctions,
  'no-nested-switch': noNestedSwitch,
  'no-nested-template-literals': noNestedTemplateLiterals,
  'no-redundant-boolean': noRedundantBoolean,
  'no-misleading-unbraced-body': noMisleadingUnbracedBody,
  'no-same-value-returns': noSameValueReturns,
  'no-redundant-comparison': noRedundantComparison,
  'no-repeated-call-wrappers': noRepeatedCallWrappers,
  'no-unnecessary-array-flat-depth': noUnnecessaryArrayFlatDepth,
  'no-unnecessary-array-flat-map': noUnnecessaryArrayFlatMap,
  'no-unnecessary-array-splice-count': noUnnecessaryArraySpliceCount,
  'no-unnecessary-await': noUnnecessaryAwait,
  'no-unnecessary-boolean-comparison': noUnnecessaryBooleanComparison,
  'no-unnecessary-default-arguments': noUnnecessaryDefaultArguments,
  'no-unnecessary-fetch-options': noUnnecessaryFetchOptions,
  'no-unnecessary-global-this': noUnnecessaryGlobalThis,
  'no-unnecessary-nested-ternary': noUnnecessaryNestedTernary,
  'no-unnecessary-parameters': noUnnecessaryParameters,
  'no-unnecessary-polyfills': noUnnecessaryPolyfills,
  'no-unnecessary-slice-end': noUnnecessarySliceEnd,
  'no-unnecessary-splice': noUnnecessarySplice,
  'no-unnecessary-string-trim': noUnnecessaryStringTrim,
  'no-unused-builtin-method-return': noUnusedBuiltinMethodReturn,
  'no-unused-iterator-helper': noUnusedIteratorHelper,
  'no-unused-properties': noUnusedProperties,
  'no-useless-boolean-cast': noUselessBooleanCast,
  'no-useless-coercion': noUselessCoercion,
  'no-useless-collection-argument': noUselessCollectionArgument,
  'no-useless-compound-assignment': noUselessCompoundAssignment,
  'no-useless-delete-check': noUselessDeleteCheck,
  'no-useless-error-capture-stack-trace': noUselessErrorCaptureStackTrace,
  'no-useless-fallback-in-spread': noUselessFallbackInSpread,
  'no-useless-iterator-to-array': noUselessIteratorToArray,
  'no-useless-length-check': noUselessLengthCheck,
  'no-useless-logical-operand': noUselessLogicalOperand,
  'no-useless-recursion': noUselessRecursion,
  'function-return-type': functionReturnType,
  'no-redundant-optional': noRedundantOptional,
  'no-return-type-any': noReturnTypeAny,
  'no-selector-parameter': noSelectorParameter,
  'no-small-switch': noSmallSwitch,
  'no-useless-concat': noUselessConcat,
  'no-useless-else': noUselessElse,
  'no-useless-intersection': noUselessIntersection,
  'no-useless-override': noUselessOverride,
  'unused-import': unusedImport,
  'no-useless-switch-case': noUselessSwitchCase,
  'max-lines': maxLines,
  'max-lines-per-function': maxLinesPerFunction,
  'no-unused-function-argument': noUnusedFunctionArgument,
  'no-useless-spread': noUselessSpread,
  'no-useless-template-literals': noUselessTemplateLiterals,
  'no-useless-set-construction': noUselessSetConstruction,
  'no-unused-vars': noUnusedVars,
  'no-dead-store': noDeadStore,
  'error-message': errorMessage,
  'no-missing-error-context': noMissingErrorContext,
  'no-silent-errors': noSilentErrors,
  'no-unhandled-promise': noUnhandledPromise,
  'max-nested-calls': maxNestedCalls,
  'no-intermediate-array-in-for-of': noIntermediateArrayInForOf,
  'no-redundant-assignment': noRedundantAssignment,
  'no-outer-scope-in-isolated-function': noOuterScopeInIsolatedFunction,

  // Categorized names
  'maintainability/cognitive-complexity': cognitiveComplexity,
  'maintainability/nested-complexity-hotspots': nestedComplexityHotspots,
  'maintainability/identical-functions': identicalFunctions,
  'maintainability/max-parameters': maxParameters,
  'maintainability/no-lonely-if': noLonelyIf,
  'maintainability/no-nested-ternary': noNestedTernary,
  'maintainability/consistent-function-scoping': consistentFunctionScoping,
  'maintainability/no-unreadable-iife': noUnreadableIife,
  'maintainability/no-redundant-promise-wrap': noRedundantPromiseWrap,
  'maintainability/prefer-merged-if': preferMergedIf,
  'maintainability/prefer-direct-boolean-return': preferDirectBooleanReturn,
  'maintainability/no-redundant-jump': noRedundantJump,
  'maintainability/max-nested-calls': maxNestedCalls,
  'maintainability/no-intermediate-array-in-for-of': noIntermediateArrayInForOf,
  'maintainability/no-redundant-assignment': noRedundantAssignment,
  'maintainability/no-outer-scope-in-isolated-function':
    noOuterScopeInIsolatedFunction,
  'maintainability/no-negated-comparison': noNegatedComparison,
  'maintainability/no-same-line-if': noSameLineIf,
  'maintainability/expression-complexity': expressionComplexity,
  'maintainability/max-switch-cases': maxSwitchCases,
  'maintainability/no-duplicate-string': noDuplicateString,
  'maintainability/no-nested-assignment': noNestedAssignment,
  'maintainability/no-nested-functions': noNestedFunctions,
  'maintainability/no-nested-switch': noNestedSwitch,
  'maintainability/no-nested-template-literals': noNestedTemplateLiterals,
  'maintainability/no-redundant-boolean': noRedundantBoolean,
  'maintainability/no-misleading-unbraced-body': noMisleadingUnbracedBody,
  'maintainability/no-same-value-returns': noSameValueReturns,
  'maintainability/no-redundant-comparison': noRedundantComparison,
  'maintainability/no-repeated-call-wrappers': noRepeatedCallWrappers,
  'maintainability/no-unnecessary-array-flat-depth':
    noUnnecessaryArrayFlatDepth,
  'maintainability/no-unnecessary-array-flat-map': noUnnecessaryArrayFlatMap,
  'maintainability/no-unnecessary-array-splice-count':
    noUnnecessaryArraySpliceCount,
  'maintainability/no-unnecessary-await': noUnnecessaryAwait,
  'maintainability/no-unnecessary-boolean-comparison':
    noUnnecessaryBooleanComparison,
  'maintainability/no-unnecessary-default-arguments':
    noUnnecessaryDefaultArguments,
  'maintainability/no-unnecessary-fetch-options': noUnnecessaryFetchOptions,
  'maintainability/no-unnecessary-global-this': noUnnecessaryGlobalThis,
  'maintainability/no-unnecessary-nested-ternary': noUnnecessaryNestedTernary,
  'maintainability/no-unnecessary-parameters': noUnnecessaryParameters,
  'maintainability/no-unnecessary-polyfills': noUnnecessaryPolyfills,
  'maintainability/no-unnecessary-slice-end': noUnnecessarySliceEnd,
  'maintainability/no-unnecessary-splice': noUnnecessarySplice,
  'maintainability/no-unnecessary-string-trim': noUnnecessaryStringTrim,
  'maintainability/no-unused-builtin-method-return':
    noUnusedBuiltinMethodReturn,
  'maintainability/no-unused-iterator-helper': noUnusedIteratorHelper,
  'maintainability/no-unused-properties': noUnusedProperties,
  'maintainability/no-useless-boolean-cast': noUselessBooleanCast,
  'maintainability/no-useless-coercion': noUselessCoercion,
  'maintainability/no-useless-collection-argument': noUselessCollectionArgument,
  'maintainability/no-useless-compound-assignment': noUselessCompoundAssignment,
  'maintainability/no-useless-delete-check': noUselessDeleteCheck,
  'maintainability/no-useless-error-capture-stack-trace':
    noUselessErrorCaptureStackTrace,
  'maintainability/no-useless-fallback-in-spread': noUselessFallbackInSpread,
  'maintainability/no-useless-iterator-to-array': noUselessIteratorToArray,
  'maintainability/no-useless-length-check': noUselessLengthCheck,
  'maintainability/no-useless-logical-operand': noUselessLogicalOperand,
  'maintainability/no-useless-recursion': noUselessRecursion,
  'maintainability/function-return-type': functionReturnType,
  'maintainability/no-redundant-optional': noRedundantOptional,
  'maintainability/no-return-type-any': noReturnTypeAny,
  'maintainability/no-selector-parameter': noSelectorParameter,
  'maintainability/no-small-switch': noSmallSwitch,
  'maintainability/no-useless-concat': noUselessConcat,
  'maintainability/no-useless-else': noUselessElse,
  'maintainability/no-useless-intersection': noUselessIntersection,
  'maintainability/no-useless-override': noUselessOverride,
  'maintainability/unused-import': unusedImport,
  'maintainability/no-useless-switch-case': noUselessSwitchCase,
  'maintainability/max-lines': maxLines,
  'maintainability/max-lines-per-function': maxLinesPerFunction,
  'maintainability/no-unused-function-argument': noUnusedFunctionArgument,
  'maintainability/no-useless-spread': noUselessSpread,
  'maintainability/no-useless-template-literals': noUselessTemplateLiterals,
  'maintainability/no-useless-set-construction': noUselessSetConstruction,
  'maintainability/no-unused-vars': noUnusedVars,
  'maintainability/no-dead-store': noDeadStore,
  'maintainability/error-message': errorMessage,
  'maintainability/no-missing-error-context': noMissingErrorContext,
  'maintainability/no-silent-errors': noSilentErrors,
  'maintainability/no-unhandled-promise': noUnhandledPromise,
} satisfies Record<string, TSESLint.RuleModule<string, readonly unknown[]>>;

/**
 * Stamp canonical documentation URLs onto every rule above.
 *
 * Applied as a statement rather than by wrapping the object literal: the docs
 * stats generator locates the rule map with `export const rules ... = {`, and a
 * wrapping call makes that regex miss and silently report zero rules. The helper
 * mutates in place and returns the same object, so this is equivalent.
 */
withCanonicalDocsUrls('plugin-maintainability', rules);

export const plugin = {
  meta: {
    // Unscoped, matching package.json `name` and every other plugin in the
    // ecosystem (`eslint-plugin-*`). These packages are published WITHOUT the
    // `@interlace` scope; a scoped name here drifts from how consumers install
    // and reference the plugin. Locked in index.test.ts.
    name: 'eslint-plugin-maintainability',
    version: '4.8.0',
  },
  rules,
} satisfies TSESLint.FlatConfig.Plugin;

export const configs = {
  recommended: {
    plugins: {
      maintainability: plugin,
    },
    rules: {
      'maintainability/cognitive-complexity': 'warn',
      'maintainability/identical-functions': 'warn',
      'maintainability/max-parameters': 'warn',
      'maintainability/no-redundant-promise-wrap': 'warn',
      'maintainability/prefer-merged-if': 'warn',
      'maintainability/prefer-direct-boolean-return': 'warn',
      'maintainability/no-redundant-jump': 'warn',
      'maintainability/max-nested-calls': 'warn',
      'maintainability/no-intermediate-array-in-for-of': 'warn',
      'maintainability/no-redundant-assignment': 'warn',
      'maintainability/no-outer-scope-in-isolated-function': 'error',
      'maintainability/no-negated-comparison': 'warn',
      'maintainability/no-same-line-if': 'warn',
      'maintainability/expression-complexity': 'warn',
      'maintainability/max-switch-cases': 'warn',
      'maintainability/no-duplicate-string': 'warn',
      'maintainability/no-nested-assignment': 'warn',
      'maintainability/no-nested-functions': 'warn',
      'maintainability/no-nested-switch': 'warn',
      'maintainability/no-nested-template-literals': 'warn',
      'maintainability/no-redundant-boolean': 'warn',
      'maintainability/no-misleading-unbraced-body': 'warn',
      'maintainability/no-same-value-returns': 'warn',
      'maintainability/no-redundant-comparison': 'warn',
      'maintainability/no-repeated-call-wrappers': 'warn',
      'maintainability/no-unnecessary-array-flat-depth': 'warn',
      'maintainability/no-unnecessary-array-flat-map': 'warn',
      'maintainability/no-unnecessary-array-splice-count': 'warn',
      'maintainability/no-unnecessary-await': 'warn',
      'maintainability/no-unnecessary-boolean-comparison': 'warn',
      'maintainability/no-unnecessary-default-arguments': 'warn',
      'maintainability/no-unnecessary-fetch-options': 'warn',
      'maintainability/no-unnecessary-global-this': 'warn',
      'maintainability/no-unnecessary-nested-ternary': 'warn',
      'maintainability/no-unnecessary-parameters': 'warn',
      'maintainability/no-unnecessary-polyfills': 'warn',
      'maintainability/no-unnecessary-slice-end': 'warn',
      'maintainability/no-unnecessary-splice': 'warn',
      'maintainability/no-unnecessary-string-trim': 'warn',
      'maintainability/no-unused-builtin-method-return': 'warn',
      'maintainability/no-unused-iterator-helper': 'warn',
      'maintainability/no-unused-properties': 'warn',
      'maintainability/no-useless-boolean-cast': 'warn',
      'maintainability/no-useless-coercion': 'warn',
      'maintainability/no-useless-collection-argument': 'warn',
      'maintainability/no-useless-compound-assignment': 'warn',
      'maintainability/no-useless-delete-check': 'warn',
      'maintainability/no-useless-error-capture-stack-trace': 'warn',
      'maintainability/no-useless-fallback-in-spread': 'warn',
      'maintainability/no-useless-iterator-to-array': 'warn',
      'maintainability/no-useless-length-check': 'warn',
      'maintainability/no-useless-logical-operand': 'warn',
      'maintainability/no-useless-recursion': 'warn',
      'maintainability/function-return-type': 'warn',
      'maintainability/no-redundant-optional': 'warn',
      'maintainability/no-return-type-any': 'warn',
      'maintainability/no-selector-parameter': 'warn',
      'maintainability/no-small-switch': 'warn',
      'maintainability/no-useless-concat': 'warn',
      'maintainability/no-useless-else': 'warn',
      'maintainability/no-useless-intersection': 'warn',
      'maintainability/no-useless-override': 'warn',
      'maintainability/unused-import': 'warn',
      'maintainability/no-useless-switch-case': 'warn',
      'maintainability/max-lines': 'warn',
      'maintainability/max-lines-per-function': 'warn',
      'maintainability/no-unused-function-argument': 'warn',
      'maintainability/no-useless-spread': 'warn',
      'maintainability/no-useless-template-literals': 'warn',
      'maintainability/no-useless-set-construction': 'warn',
      'maintainability/no-unused-vars': 'warn',
      'maintainability/no-dead-store': 'warn',
    },
  } satisfies TSESLint.FlatConfig.Config,
} satisfies Record<string, TSESLint.FlatConfig.Config>;

export default plugin;
