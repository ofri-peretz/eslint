/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: expression-complexity
 * More than max (default 3) &&, || and ?: operators in one expression.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'tooComplex';
type RuleOptions = [{ max?: number }?];

// Call arguments, object and JSX contents, functions and declarators start a new count.
const BOUNDARIES = new Set<string>([
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.ObjectExpression,
  AST_NODE_TYPES.JSXElement,
  AST_NODE_TYPES.JSXFragment,
  AST_NODE_TYPES.VariableDeclarator,
  AST_NODE_TYPES.CallExpression,
  AST_NODE_TYPES.NewExpression,
]);

type Scope = { count: number; first: TSESTree.Node | null };

export const expressionComplexity = createRule<RuleOptions, MessageIds>({
  name: 'expression-complexity',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/expression-complexity.md',
      description:
        'Limit the number of conditional operators in one expression',
    },
    messages: {
      tooComplex: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'expression too complex',
        description:
          'This expression chains more conditional operators than the limit',
        severity: 'MEDIUM',
        fix: 'Name the sub-conditions in variables or helper functions',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/expression-complexity.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ max: 3 }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const scopes: Scope[] = [];
    const isStatement = (node: TSESTree.Node) =>
      node.type.endsWith('Statement') || node.type.endsWith('Declaration');
    const open = (node: TSESTree.Node) => {
      if (BOUNDARIES.has(node.type) || isStatement(node))
        scopes.push({ count: 0, first: null });
    };
    const close = (node: TSESTree.Node) => {
      if (!BOUNDARIES.has(node.type) && !isStatement(node)) return;
      const scope = scopes.pop() as Scope;
      if (scope.first && scope.count > (context.options[0]?.max ?? 3))
        context.report({ node: scope.first, messageId: 'tooComplex' });
    };
    const count = (node: TSESTree.Node) => {
      const scope = scopes.at(-1) as Scope; // every expression sits inside a statement
      scope.count++;
      scope.first ??= node;
    };
    return {
      '*': open,
      '*:exit': close,
      ConditionalExpression: count,
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (node.operator !== '??') count(node);
      },
    };
  },
});
