/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-fetch-options
 * `fetch(url, { method: 'GET' })` passes the value `fetch` uses anyway, and
 * `fetch(url, {})` passes nothing. Only a literal URL (string, template, or
 * `new URL(...)`) is checked: a variable could hold a Request, whose own
 * options would be overridden by these, so removing one could change it.
 * Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'emptyOptions' | 'defaultOption';
type RuleOptions = [];

/** The `RequestInit` defaults that match a plain URL request. */
const DEFAULTS = new Map<string, unknown>([
  ['cache', 'default'],
  ['credentials', 'same-origin'],
  ['integrity', ''],
  ['keepalive', false],
  ['method', 'GET'],
  ['mode', 'cors'],
  ['redirect', 'follow'],
  ['referrer', 'about:client'],
  ['referrerPolicy', ''],
]);

function findVariable(
  scope: TSESLint.Scope.Scope | null,
  name: string,
): TSESLint.Scope.Variable | undefined {
  for (let s = scope; s; s = s.upper) {
    const variable = s.set.get(name);
    if (variable) return variable;
  }
  return undefined;
}

function isGlobalFetch(scope: TSESLint.Scope.Scope | null): boolean {
  const variable = findVariable(scope, 'fetch');
  return (
    variable === undefined ||
    (variable.scope.type === 'global' && variable.defs.length === 0)
  );
}

/** A URL that is certainly a string, never a Request object. */
function isLiteralUrl(node: TSESTree.CallExpressionArgument): boolean {
  if (node.type === AST_NODE_TYPES.Literal)
    return typeof node.value === 'string';
  if (node.type === AST_NODE_TYPES.TemplateLiteral) return true;
  return (
    node.type === AST_NODE_TYPES.NewExpression &&
    node.callee.type === AST_NODE_TYPES.Identifier &&
    node.callee.name === 'URL'
  );
}

function keyName(property: TSESTree.Property): string | undefined {
  if (property.computed) return undefined;
  if (property.key.type === AST_NODE_TYPES.Identifier) return property.key.name;
  return property.key.type === AST_NODE_TYPES.Literal &&
    typeof property.key.value === 'string'
    ? property.key.value
    : undefined;
}

function isDefault(name: string, value: TSESTree.Expression): boolean {
  return (
    value.type === AST_NODE_TYPES.Literal &&
    DEFAULTS.has(name) &&
    DEFAULTS.get(name) === value.value
  );
}

export const noUnnecessaryFetchOptions = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-fetch-options',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-fetch-options.md',
      description: 'Disallow fetch options that repeat their default values',
    },
    messages: {
      emptyOptions: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Empty fetch options',
        description: 'The options object is empty',
        severity: 'LOW',
        fix: 'Remove the empty options argument',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-fetch-options.md',
      }),
      defaultOption: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Default fetch option',
        description: 'Option "{{property}}" repeats its default value',
        severity: 'LOW',
        fix: 'Remove the option, the default already applies',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-fetch-options.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== 'fetch' ||
          node.arguments.length !== 2 ||
          !isGlobalFetch(context.sourceCode.getScope(node))
        )
          return;
        const [url, options] = node.arguments;
        if (
          !isLiteralUrl(url) ||
          options.type !== AST_NODE_TYPES.ObjectExpression
        )
          return;

        if (options.properties.length === 0) {
          context.report({ node: options, messageId: 'emptyOptions' });
          return;
        }
        // A spread may carry any option, so the object is left alone.
        if (options.properties.some((p) => p.type !== AST_NODE_TYPES.Property))
          return;

        const properties = options.properties as TSESTree.Property[];
        const names = properties.map(keyName);
        properties.forEach((property, i) => {
          const name = names[i];
          if (
            name === undefined ||
            names.filter((other) => other === name).length > 1 ||
            !isDefault(name, property.value as TSESTree.Expression)
          )
            return;
          context.report({
            node: property,
            messageId: 'defaultOption',
            data: { property: name },
          });
        });
      },
    };
  },
});
