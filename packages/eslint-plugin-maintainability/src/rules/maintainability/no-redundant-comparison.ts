/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-comparison
 * In an `&&` chain of `===` tests, a comparison already implied by an equality
 * link (`x === y`) and an earlier comparison of the same value.
 */
import type { TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import type { TSESLint } from '@interlace/eslint-devkit';

type MessageIds = 'redundantComparison';
type RuleOptions = [];

type Link = readonly [string, string];
type Comparison = {
  name: string;
  key: string;
  node: TSESTree.BinaryExpression;
};

/** The operands of an `&&` chain, flattened left to right. */
function andOperands(node: TSESTree.Expression): TSESTree.Expression[] {
  return node.type === AST_NODE_TYPES.LogicalExpression &&
    node.operator === '&&'
    ? [...andOperands(node.left), ...andOperands(node.right)]
    : [node];
}

/** `name === literal`, either way round. */
function toComparison(op: TSESTree.BinaryExpression): Comparison | undefined {
  const { left, right } = op;
  if (
    left.type === AST_NODE_TYPES.Identifier &&
    right.type === AST_NODE_TYPES.Literal
  )
    return { name: left.name, key: right.raw, node: op };
  if (
    right.type === AST_NODE_TYPES.Identifier &&
    left.type === AST_NODE_TYPES.Literal
  )
    return { name: right.name, key: left.raw, node: op };
  return undefined;
}

/** Every name equal to `name` through a chain of equality links. */
function classOf(name: string, links: readonly Link[]): Set<string> {
  const cls = new Set([name]);
  for (let grew = true; grew;) {
    grew = false;
    for (const [a, b] of links) {
      if (cls.has(a) !== cls.has(b)) {
        cls.add(a);
        cls.add(b);
        grew = true;
      }
    }
  }
  return cls;
}

const isAndOperand = (node: TSESTree.LogicalExpression): boolean =>
  node.parent.type === AST_NODE_TYPES.LogicalExpression &&
  node.parent.operator === '&&';

export const noRedundantComparison = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-comparison',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-comparison.md',
      description:
        'Disallow comparisons already implied by an equality in the same && chain',
    },
    messages: {
      redundantComparison: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Redundant comparison',
        description:
          'An equality in this && chain already implies this comparison',
        severity: 'LOW',
        fix: 'Remove the comparison: it cannot change the result',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-comparison.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (node.operator !== '&&' || isAndOperand(node)) return;
        const links: Link[] = [];
        const comparisons: Comparison[] = [];
        for (const operand of andOperands(node)) {
          // Any other operator or operand may call code that changes a name.
          if (
            operand.type !== AST_NODE_TYPES.BinaryExpression ||
            operand.operator !== '==='
          )
            return;
          const { left, right } = operand;
          if (
            left.type === AST_NODE_TYPES.Identifier &&
            right.type === AST_NODE_TYPES.Identifier
          ) {
            if (left.name !== right.name) links.push([left.name, right.name]);
            continue;
          }
          const comparison = toComparison(operand);
          if (!comparison) return;
          comparisons.push(comparison);
        }
        if (links.length === 0) return;
        comparisons.forEach((c, i) => {
          const cls = classOf(c.name, links);
          if (
            comparisons
              .slice(0, i)
              .some((earlier) => earlier.key === c.key && cls.has(earlier.name))
          )
            context.report({
              node: c.node,
              messageId: 'redundantComparison',
            });
        });
      },
    };
  },
});
