/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-duplicate-branch-body
 * Two branches of one if/else chain or switch with the same body. Either the
 * conditions should be merged (`if (a || b)`, stacked `case` labels) or one
 * body was copied and never changed.
 *
 * Not reported:
 * - bodies of a single statement (`return null;`, `x = 0;`): repeating one
 *   line per condition is often clearer than merging conditions;
 * - an `else if` body equal to a branch that is not directly above it: the
 *   conditions between them may guard it (`!d` before `s.key > d.key`), so
 *   merging would reorder them;
 * - chains and switches where every branch is the same, which
 *   `no-all-identical-branches` reports once.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'duplicateBranch';
type RuleOptions = [];

interface Branch {
  node: TSESTree.Node;
  statements: TSESTree.Statement[];
  /** An `else if` / `if` branch whose condition only runs after earlier ones failed. */
  guarded?: boolean;
}

export const noDuplicateBranchBody = createRule<RuleOptions, MessageIds>({
  name: 'no-duplicate-branch-body',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-duplicate-branch-body.md',
      description:
        'Disallow two branches of one if/else chain or switch with the same body',
    },
    messages: {
      duplicateBranch: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Duplicate branch body',
        description:
          'This {{kind}} has the same body as the one on line {{line}}',
        severity: 'MEDIUM',
        fix: 'Merge the two conditions, or change the body that was meant to differ',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-duplicate-branch-body.md',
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
    const inner = (s: TSESTree.Statement) =>
      s.type === AST_NODE_TYPES.BlockStatement ? s.body : [s];

    function check(branches: Branch[], kind: string, complete: boolean) {
      const keys = branches.map((b) => text(b.statements));
      if (complete && keys.length > 1 && keys.every((k) => k === keys[0])) {
        return; // no-all-identical-branches
      }
      const first = new Map<string, Branch>();
      branches.forEach((branch, i) => {
        if (branch.statements.length < 2) return;
        const earlier = first.get(keys[i]);
        if (earlier && branch.guarded && keys[i - 1] !== keys[i]) {
          return; // merging would move the condition past the ones between
        }
        if (earlier) {
          context.report({
            node: branch.node,
            messageId: 'duplicateBranch',
            data: { kind, line: earlier.node.loc.start.line },
          });
        } else {
          first.set(keys[i], branch);
        }
      });
    }

    return {
      IfStatement(node: TSESTree.IfStatement) {
        if (
          node.parent.type === AST_NODE_TYPES.IfStatement &&
          node.parent.alternate === node
        ) {
          return; // checked from the head of the chain
        }
        const branches: Branch[] = [];
        let current: TSESTree.Statement | null = node;
        while (current?.type === AST_NODE_TYPES.IfStatement) {
          branches.push({
            node: current.consequent,
            statements: inner(current.consequent),
            guarded: branches.length > 0,
          });
          current = current.alternate;
        }
        if (current)
          branches.push({ node: current, statements: inner(current) });
        check(branches, 'branch', current !== null);
      },
      SwitchStatement(node: TSESTree.SwitchStatement) {
        const branches: Branch[] = node.cases
          .filter((c) => c.consequent.length > 0)
          .map((c) => {
            let stmts =
              c.consequent.length === 1 &&
              c.consequent[0].type === AST_NODE_TYPES.BlockStatement
                ? c.consequent[0].body
                : c.consequent;
            const last = stmts.at(-1);
            if (last?.type === AST_NODE_TYPES.BreakStatement && !last.label) {
              stmts = stmts.slice(0, -1);
            }
            return { node: c, statements: stmts };
          });
        check(
          branches,
          'case',
          node.cases.some((c) => c.test === null),
        );
      },
    };
  },
});
