/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-generated-jsx-key
 *
 * A `key` built from `Math.random()` or `Date.now()` is new on every render, so
 * React remounts the element each time.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'generatedKey';

export const noGeneratedJsxKey = createRule<[], MessageIds>({
  name: 'no-generated-jsx-key',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-features/docs/rules/no-generated-jsx-key.md',
      description: 'Disallow JSX keys generated during render',
    },
    schema: [],
    messages: {
      generatedKey: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Key Changes Every Render',
        description: 'React remounts the element on each render',
        severity: 'HIGH',
        fix: 'Use a stable id from the data as the key',
        documentationLink:
          'https://react.dev/learn/rendering-lists#rules-of-keys',
      }),
    },
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    function isGenerated(node: TSESTree.Node): boolean {
      if (
        node.type !== AST_NODE_TYPES.CallExpression ||
        node.callee.type !== AST_NODE_TYPES.MemberExpression ||
        node.callee.object.type !== AST_NODE_TYPES.Identifier
      )
        return false;
      const { name } = node.callee.object;
      const method = propertyName(node.callee);
      return (
        ((name === 'Math' && method === 'random') ||
          (name === 'Date' && method === 'now')) &&
        isGlobalReference(node.callee.object, context.sourceCode)
      );
    }

    /** A generated operand anywhere in a `+` chain. */
    function addsGenerated(node: TSESTree.Node): boolean {
      if (node.type === AST_NODE_TYPES.BinaryExpression)
        return addsGenerated(node.left) || addsGenerated(node.right);
      return isGenerated(node);
    }

    /** The node to report for this key expression, or `null`. */
    function offender(node: TSESTree.Node): TSESTree.Node | null {
      if (node.type === AST_NODE_TYPES.TemplateLiteral)
        return node.expressions.some(isGenerated) ? node : null;
      if (addsGenerated(node)) return node;
      if (node.type !== AST_NODE_TYPES.CallExpression) return null;
      const { callee } = node;
      if (
        callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(callee) === 'toString'
      )
        return isGenerated(callee.object) ? node : null;
      const first = node.arguments[0];
      return callee.type === AST_NODE_TYPES.Identifier &&
        callee.name === 'String' &&
        isGlobalReference(callee, context.sourceCode) &&
        first !== undefined &&
        isGenerated(first)
        ? first
        : null;
    }

    return {
      JSXAttribute(node: TSESTree.JSXAttribute) {
        if (
          node.name.name !== 'key' ||
          node.value?.type !== AST_NODE_TYPES.JSXExpressionContainer
        )
          return;
        const found = offender(node.value.expression);
        if (found) context.report({ node: found, messageId: 'generatedKey' });
      },
    };
  },
});
