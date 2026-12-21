/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-await
 * `await` on a value that can never be a promise (a literal, an array, an
 * arithmetic result, a function) only adds a microtask hop. Report-only: the
 * suspension itself can be observable, so the rule never rewrites the code.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryAwait';
type RuleOptions = [];

const NEVER_PROMISE = new Set<string>([
  AST_NODE_TYPES.ArrayExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.AwaitExpression,
  AST_NODE_TYPES.BinaryExpression,
  AST_NODE_TYPES.ClassExpression,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.JSXElement,
  AST_NODE_TYPES.JSXFragment,
  AST_NODE_TYPES.Literal,
  AST_NODE_TYPES.TemplateLiteral,
  AST_NODE_TYPES.UnaryExpression,
  AST_NODE_TYPES.UpdateExpression,
]);

// Type-only wrappers do not change the runtime value.
const TS_WRAPPERS = new Set<string>([
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSNonNullExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
]);

function unwrap(node: TSESTree.Expression): TSESTree.Expression {
  let current = node;
  while (TS_WRAPPERS.has(current.type)) {
    current = (current as TSESTree.TSAsExpression).expression;
  }
  return current;
}

/** `(a, 1)` evaluates to its last operand. */
function isNeverPromise(node: TSESTree.Expression): boolean {
  if (NEVER_PROMISE.has(node.type)) return true;
  if (node.type === AST_NODE_TYPES.SequenceExpression)
    return isNeverPromise(node.expressions.at(-1) as TSESTree.Expression);
  return false;
}

export const noUnnecessaryAwait = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-await',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-await.md',
      description: 'Disallow awaiting values that can never be a promise',
    },
    messages: {
      unnecessaryAwait: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary await',
        description: '`await` on a value that is never a promise',
        severity: 'LOW',
        fix: 'Remove the `await`, or await the promise you meant',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-await.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      AwaitExpression(node: TSESTree.AwaitExpression) {
        if (isNeverPromise(unwrap(node.argument)))
          context.report({ node, messageId: 'unnecessaryAwait' });
      },
    };
  },
});
