/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { noInstanceofArray } from './rules/no-instanceof-array';
import { preferAt } from './rules/prefer-at';
import { preferEventTarget } from './rules/prefer-event-target';
import { preferTemplateLiteral } from './rules/prefer-template-literal';
import { noGlobalThis } from './rules/no-global-this';
import { preferPromiseShorthand } from './rules/prefer-promise-shorthand';
import { preferWhile } from './rules/prefer-while';
import { preferTypeGuard } from './rules/prefer-type-guard';
import { preferAbortSignalAny } from './rules/prefer-abort-signal-any';
import { preferAbortSignalTimeout } from './rules/prefer-abort-signal-timeout';
import { preferAddEventListener } from './rules/prefer-add-event-listener';
import { preferAddEventListenerOptions } from './rules/prefer-add-event-listener-options';
import { preferAggregateError } from './rules/prefer-aggregate-error';
import { preferArrayFind } from './rules/prefer-array-find';
import { preferAwait } from './rules/prefer-await';
import { preferDirectIteration } from './rules/prefer-direct-iteration';
import { preferDefaultParameters } from './rules/prefer-default-parameters';
import { preferContinue } from './rules/prefer-continue';
import { preferCombinedGuards } from './rules/prefer-combined-guards';
import { preferClasslistToggle } from './rules/prefer-classlist-toggle';
import { preferBooleanReturn } from './rules/prefer-boolean-return';
import { preferBlockStatementOverIife } from './rules/prefer-block-statement-over-iife';
import { preferBlobReadingMethods } from './rules/prefer-blob-reading-methods';
import { preferArraySome } from './rules/prefer-array-some';
import { preferArraySlice } from './rules/prefer-array-slice';
import { preferArrayLastMethods } from './rules/prefer-array-last-methods';
import { preferArrayIterableMethods } from './rules/prefer-array-iterable-methods';
import { preferArrayIndexOf } from './rules/prefer-array-index-of';
import { preferArrayFromRange } from './rules/prefer-array-from-range';
import { preferArrayFromMap } from './rules/prefer-array-from-map';
import { preferArrayFromAsync } from './rules/prefer-array-from-async';
import { preferArrayFlatMap } from './rules/prefer-array-flat-map';
import { preferArrayFlat } from './rules/prefer-array-flat';
import { preferStringTrimStartEnd } from './rules/prefer-string-trim-start-end';
import { preferDateNow } from './rules/prefer-date-now';
import { preferStringSlice } from './rules/prefer-string-slice';
import { throwNewError } from './rules/throw-new-error';
import { preferBigintLiterals } from './rules/prefer-bigint-literals';
import { preferReflectApply } from './rules/prefer-reflect-apply';
import { preferRegexpTest } from './rules/prefer-regexp-test';
import { newForBuiltins } from './rules/new-for-builtins';
import { noNewArray } from './rules/no-new-array';
import { preferMathTrunc } from './rules/prefer-math-trunc';

import { TSESLint, withCanonicalDocsUrls } from '@interlace/eslint-devkit';

/**
 * Collection of all code modernization and ESNext migration ESLint rules
 */
export const rules: Record<
  string,
  TSESLint.RuleModule<string, readonly unknown[]>
> = {
  'no-instanceof-array': noInstanceofArray,
  'prefer-at': preferAt,
  'prefer-event-target': preferEventTarget,
  'prefer-template-literal': preferTemplateLiteral,
  'no-global-this': noGlobalThis,
  'prefer-promise-shorthand': preferPromiseShorthand,
  'prefer-while': preferWhile,
  'prefer-type-guard': preferTypeGuard,
  'prefer-abort-signal-any': preferAbortSignalAny,
  'prefer-abort-signal-timeout': preferAbortSignalTimeout,
  'prefer-add-event-listener': preferAddEventListener,
  'prefer-add-event-listener-options': preferAddEventListenerOptions,
  'prefer-aggregate-error': preferAggregateError,
  'prefer-array-find': preferArrayFind,
  'prefer-await': preferAwait,
  'prefer-direct-iteration': preferDirectIteration,
  'prefer-default-parameters': preferDefaultParameters,
  'prefer-continue': preferContinue,
  'prefer-combined-guards': preferCombinedGuards,
  'prefer-classlist-toggle': preferClasslistToggle,
  'prefer-boolean-return': preferBooleanReturn,
  'prefer-block-statement-over-iife': preferBlockStatementOverIife,
  'prefer-blob-reading-methods': preferBlobReadingMethods,
  'prefer-array-some': preferArraySome,
  'prefer-array-slice': preferArraySlice,
  'prefer-array-last-methods': preferArrayLastMethods,
  'prefer-array-iterable-methods': preferArrayIterableMethods,
  'prefer-array-index-of': preferArrayIndexOf,
  'prefer-array-from-range': preferArrayFromRange,
  'prefer-array-from-map': preferArrayFromMap,
  'prefer-array-from-async': preferArrayFromAsync,
  'prefer-array-flat-map': preferArrayFlatMap,
  'prefer-array-flat': preferArrayFlat,
  'prefer-string-trim-start-end': preferStringTrimStartEnd,
  'prefer-date-now': preferDateNow,
  'prefer-string-slice': preferStringSlice,
  'throw-new-error': throwNewError,
  'prefer-bigint-literals': preferBigintLiterals,
  'prefer-reflect-apply': preferReflectApply,
  'prefer-regexp-test': preferRegexpTest,
  'new-for-builtins': newForBuiltins,
  'no-new-array': noNewArray,
  'prefer-math-trunc': preferMathTrunc,
} satisfies Record<string, TSESLint.RuleModule<string, readonly unknown[]>>;

/**
 * Stamp canonical documentation URLs onto every rule above.
 *
 * Applied as a statement rather than by wrapping the object literal: the docs
 * stats generator locates the rule map with `export const rules ... = {`, and a
 * wrapping call makes that regex miss and silently report zero rules. The helper
 * mutates in place and returns the same object, so this is equivalent.
 */
withCanonicalDocsUrls('plugin-modernization', rules);

/**
 * ESLint Plugin object
 */
export const plugin: TSESLint.FlatConfig.Plugin = {
  meta: {
    name: 'eslint-plugin-modernization',
    version: '4.5.0',
  },
  rules,
} satisfies TSESLint.FlatConfig.Plugin;

/**
 * Preset configurations for modernization rules
 */
const recommendedRules: Record<string, TSESLint.FlatConfig.RuleEntry> = {
  'modernization/no-instanceof-array': 'error',
  'modernization/prefer-at': 'warn',
  'modernization/prefer-event-target': 'warn',
  'modernization/prefer-template-literal': 'warn',
  'modernization/no-global-this': 'warn',
  'modernization/prefer-promise-shorthand': 'warn',
  'modernization/prefer-while': 'warn',
  'modernization/prefer-regexp-test': 'warn',
  'modernization/prefer-type-guard': 'warn',
  'modernization/prefer-abort-signal-any': 'warn',
  'modernization/prefer-abort-signal-timeout': 'warn',
  'modernization/prefer-add-event-listener': 'warn',
  'modernization/prefer-add-event-listener-options': 'warn',
  'modernization/prefer-aggregate-error': 'warn',
  'modernization/prefer-array-find': 'warn',
  'modernization/prefer-await': 'warn',
  'modernization/prefer-direct-iteration': 'warn',
  'modernization/prefer-default-parameters': 'warn',
  'modernization/prefer-continue': 'warn',
  'modernization/prefer-combined-guards': 'warn',
  'modernization/prefer-classlist-toggle': 'warn',
  'modernization/prefer-boolean-return': 'warn',
  'modernization/prefer-block-statement-over-iife': 'warn',
  'modernization/prefer-blob-reading-methods': 'warn',
  'modernization/prefer-array-some': 'warn',
  'modernization/prefer-array-slice': 'warn',
  'modernization/prefer-array-last-methods': 'warn',
  'modernization/prefer-array-iterable-methods': 'warn',
  'modernization/prefer-array-index-of': 'warn',
  'modernization/prefer-array-from-range': 'warn',
  'modernization/prefer-array-from-map': 'warn',
  'modernization/prefer-array-from-async': 'warn',
  'modernization/prefer-array-flat-map': 'warn',
  'modernization/prefer-array-flat': 'warn',
  'modernization/prefer-string-trim-start-end': 'warn',
  'modernization/prefer-date-now': 'warn',
  'modernization/prefer-string-slice': 'warn',
  'modernization/throw-new-error': 'warn',
  'modernization/prefer-bigint-literals': 'warn',
  'modernization/prefer-reflect-apply': 'warn',
  'modernization/new-for-builtins': 'warn',
  'modernization/no-new-array': 'warn',
  'modernization/prefer-math-trunc': 'warn',
};

export const configs: Record<string, TSESLint.FlatConfig.Config> = {
  recommended: {
    plugins: {
      modernization: plugin,
    },
    rules: recommendedRules,
  } satisfies TSESLint.FlatConfig.Config,

  strict: {
    plugins: {
      modernization: plugin,
    },
    rules: Object.fromEntries(
      Object.keys(rules).map((ruleName) => [
        `modernization/${ruleName}`,
        'error',
      ]),
    ),
  } satisfies TSESLint.FlatConfig.Config,
};

export default plugin;
