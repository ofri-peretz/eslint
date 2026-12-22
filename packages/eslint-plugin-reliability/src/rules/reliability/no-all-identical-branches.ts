/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-all-identical-branches
 * Every branch of a conditional does the same thing: an if/else chain whose
 * branches (final `else` included) have the same body, a switch whose cases
 * (`default` included) all run the same code, or `c ? x : x`. The condition
 * decides nothing: either it is dead, or one branch was meant to differ and a
 * copy-paste left it unchanged.
 *
 * Not reported: a chain without a final `else` or a switch without
 * `default` (some values do nothing, so the condition matters), and branches
 * that are all empty. In an if/else chain or a switch, a comment inside any
 * branch counts as the author saying why the branches match (`// same for
 * now`), so the conditional is skipped. Ternaries get no comment exemption.
 * One ternary is skipped: TypeScript overload forwarding (`forwardsOverload`).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'allIdentical';
type RuleOptions = [];

/** `x` in `isString(x)` or `typeof x === 'string'`. */
function narrowedName(test: TSESTree.Expression): TSESTree.Node | undefined {
  if (test.type === AST_NODE_TYPES.CallExpression)
    return test.arguments.length === 1 ? test.arguments[0] : undefined;
  return test.type === AST_NODE_TYPES.BinaryExpression &&
    (test.operator === '===' || test.operator === '==') &&
    test.left.type === AST_NODE_TYPES.UnaryExpression &&
    test.left.operator === 'typeof'
    ? test.left.argument
    : undefined;
}

export const noAllIdenticalBranches = createRule<RuleOptions, MessageIds>({
  name: 'no-all-identical-branches',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-all-identical-branches.md',
      description: 'Disallow conditionals whose branches all do the same thing',
    },
    messages: {
      allIdentical: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'All branches identical',
        description:
          'Every branch of this {{kind}} runs the same code; the condition decides nothing',
        severity: 'HIGH',
        fix: 'Change the branch that was meant to differ, or remove the condition',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-all-identical-branches.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const text = (nodes: TSESTree.Node[]) =>
      nodes
        .flatMap((n) => context.sourceCode.getTokens(n))
        .map((t) => t.value)
        .join(' ');
    const body = (s: TSESTree.Statement) =>
      text(s.type === AST_NODE_TYPES.BlockStatement ? s.body : [s]);
    const caseBody = (c: TSESTree.SwitchCase) => {
      const stmts =
        c.consequent.length === 1 &&
        c.consequent[0].type === AST_NODE_TYPES.BlockStatement
          ? c.consequent[0].body
          : c.consequent;
      const last = stmts.at(-1);
      return text(
        last?.type === AST_NODE_TYPES.BreakStatement && !last.label
          ? stmts.slice(0, -1)
          : stmts,
      );
    };
    const explained = (nodes: TSESTree.Node[]) =>
      nodes.some((n) => context.sourceCode.getCommentsInside(n).length > 0);
    const allSame = (keys: string[]) =>
      keys.length > 1 && keys[0] !== '' && keys.every((k) => k === keys[0]);

    /**
     * `isString(r) ? s.replace(p, r) : s.replace(p, r)`, where `r` is a
     * parameter typed as a union: TypeScript rejects the union against an
     * overloaded signature, so the condition only picks the overload.
     */
    const forwardsOverload = ({
      test,
      consequent,
    }: TSESTree.ConditionalExpression): boolean => {
      const subject = narrowedName(test);
      if (
        subject?.type !== AST_NODE_TYPES.Identifier ||
        consequent.type !== AST_NODE_TYPES.CallExpression ||
        !consequent.arguments.some(
          (a) =>
            a.type === AST_NODE_TYPES.Identifier && a.name === subject.name,
        )
      )
        return false;
      const def = variableOf(subject, context.sourceCode)?.defs[0];
      return (
        def?.type === 'Parameter' &&
        def.name.type === AST_NODE_TYPES.Identifier &&
        def.name.typeAnnotation?.typeAnnotation.type ===
          AST_NODE_TYPES.TSUnionType
      );
    };

    return {
      IfStatement(node: TSESTree.IfStatement) {
        if (
          node.parent.type === AST_NODE_TYPES.IfStatement &&
          node.parent.alternate === node
        ) {
          return; // checked from the head of the chain
        }
        const keys: string[] = [];
        const branches: TSESTree.Node[] = [];
        let current: TSESTree.Statement | null = node;
        while (current?.type === AST_NODE_TYPES.IfStatement) {
          branches.push(current.consequent);
          keys.push(body(current.consequent));
          current = current.alternate;
        }
        if (!current) return; // no final else
        keys.push(body(current));
        branches.push(current);
        if (allSame(keys) && !explained(branches)) {
          context.report({
            node,
            messageId: 'allIdentical',
            data: { kind: 'if/else chain' },
          });
        }
      },
      SwitchStatement(node: TSESTree.SwitchStatement) {
        if (!node.cases.some((c) => c.test === null)) return;
        // An empty case falls through to the next body, so it shares it.
        const keys = node.cases
          .filter((c) => c.consequent.length > 0)
          .map(caseBody);
        if (allSame(keys) && !explained(node.cases)) {
          context.report({
            node,
            messageId: 'allIdentical',
            data: { kind: 'switch' },
          });
        }
      },
      ConditionalExpression(node: TSESTree.ConditionalExpression) {
        if (
          text([node.consequent]) === text([node.alternate]) &&
          !forwardsOverload(node)
        ) {
          context.report({
            node,
            messageId: 'allIdentical',
            data: { kind: 'ternary' },
          });
        }
      },
    };
  },
});
