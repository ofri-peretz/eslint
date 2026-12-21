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
    version: '4.1.1',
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
  'modernization/prefer-type-guard': 'warn',
  'modernization/prefer-abort-signal-any': 'warn',
  'modernization/prefer-abort-signal-timeout': 'warn',
  'modernization/prefer-add-event-listener': 'warn',
  'modernization/prefer-add-event-listener-options': 'warn',
  'modernization/prefer-aggregate-error': 'warn',
  'modernization/prefer-array-find': 'warn',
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
