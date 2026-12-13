/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-same-line-if
 * An `if` that starts on the line where the previous multi-line `if` closes:
 * `if (a) {\n} if (b) {\n}` reads as one statement and hides a missing `else`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'sameLineIf';
type RuleOptions = [];

/** True when the last statement of `statement` leaves the enclosing block. */
const exits = (statement: TSESTree.Statement): boolean => {
  const last =
    statement.type === AST_NODE_TYPES.BlockStatement
      ? statement.body.at(-1)
      : statement;
  return (
    !!last &&
    (last.type === AST_NODE_TYPES.ReturnStatement ||
      last.type === AST_NODE_TYPES.ThrowStatement ||
      last.type === AST_NODE_TYPES.BreakStatement ||
      last.type === AST_NODE_TYPES.ContinueStatement)
  );
};

export const noSameLineIf = createRule<RuleOptions, MessageIds>({
  name: 'no-same-line-if',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-same-line-if.md',
      description:
        'Disallow an if on the line where the previous multi-line if ends',
    },
    messages: {
      sameLineIf: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'if on the closing line of another if',
        description:
          'This if starts on the line where the previous if ends, so it reads as an else if (or as part of that statement)',
        severity: 'MEDIUM',
        fix: 'Add the missing else, or move this if to its own line',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-same-line-if.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (statements: TSESTree.Node[]) => {
      for (let i = 1; i < statements.length; i++) {
        const prev = statements[i - 1];
        const next = statements[i];
        if (
          prev.type === AST_NODE_TYPES.IfStatement &&
          next.type === AST_NODE_TYPES.IfStatement &&
          prev.loc.start.line !== prev.loc.end.line &&
          // `if (a) { return } if (b) {}` is the no-else-return autofix: the
          // second if only runs when the first did not, so nothing is hidden.
          !(prev.alternate === null && exits(prev.consequent)) &&
          next.loc.start.line === prev.loc.end.line
        )
          context.report({ node: next, messageId: 'sameLineIf' });
      }
    };
    return {
      Program: (node: TSESTree.Program) => check(node.body),
      BlockStatement: (node: TSESTree.BlockStatement) => check(node.body),
      StaticBlock: (node: TSESTree.StaticBlock) => check(node.body),
      TSModuleBlock: (node: TSESTree.TSModuleBlock) => check(node.body),
      SwitchCase: (node: TSESTree.SwitchCase) => check(node.consequent),
    };
  },
});
