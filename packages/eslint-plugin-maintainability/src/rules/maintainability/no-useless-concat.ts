/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-concat
 * `'a' + 'b'` on one line is one string. A split across lines is left, as is a
 * join that would create a `${` placeholder.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  MessageIcons,
  createRule,
  formatLLMMessage,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessConcat';
type RuleOptions = [];

export const noUselessConcat = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-concat',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-concat.md',
      description: 'Disallow concatenating two string literals on one line',
    },
    messages: {
      uselessConcat: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless concatenation',
        description: 'Two adjacent literals are concatenated',
        severity: 'LOW',
        fix: 'Write one literal',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-concat.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isStringish = (node: TSESTree.Node): boolean =>
      node.type === AST_NODE_TYPES.TemplateLiteral ||
      staticString(node) !== null;
    /** The text of a literal; `undefined` for a template with expressions. */
    const value = (node: TSESTree.Node): string | undefined => {
      if (node.type === AST_NODE_TYPES.Literal) return String(node.value);
      const template = node as TSESTree.TemplateLiteral;
      // Only a tagged template can have no cooked text.
      return template.expressions.length === 0
        ? (template.quasis[0].value.cooked as string)
        : undefined;
    };
    /** Would the joined literal hold a `${…}` that was not there before? */
    function makesPlaceholder(
      left: TSESTree.Node,
      right: TSESTree.Node,
    ): boolean {
      const before = value(left);
      const after = value(right);
      // `no-template-curly-in-string` would flag the joined literal.
      if (before !== undefined && after !== undefined)
        return /\$\{[^}]+\}/.test(before + after);
      return (
        context.sourceCode.getText(left).slice(1, -1).endsWith('$') &&
        context.sourceCode.getText(right).slice(1, -1).startsWith('{')
      );
    }

    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (node.operator !== '+' || !isStringish(node.right)) return;
        const left =
          node.left.type === AST_NODE_TYPES.BinaryExpression &&
          node.left.operator === '+'
            ? node.left.right
            : node.left;
        if (
          !isStringish(left) ||
          left.loc.end.line !== node.right.loc.start.line ||
          makesPlaceholder(left, node.right)
        )
          return;
        context.report({
          node: context.sourceCode.getTokenBefore(
            node.right,
            (token) => token.value === '+',
          )!,
          messageId: 'uselessConcat',
        });
      },
    };
  },
});
