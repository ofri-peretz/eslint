/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-break-in-nested-loop
 * An unlabeled `break` (optionally `continue`) in a loop or switch that is
 * itself inside a loop leaves only the inner one, which is easy to misread.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  isFunctionNode,
} from '@interlace/eslint-devkit';
import { message } from '../../lib/static-values';

type MessageIds = 'nestedJump' | 'switchContinue';
type RuleOptions = [{ checkContinue?: boolean }?];

// @vocabulary ESTree loop statements
const LOOPS: ReadonlySet<string> = new Set([
  AST_NODE_TYPES.ForStatement,
  AST_NODE_TYPES.ForInStatement,
  AST_NODE_TYPES.ForOfStatement,
  AST_NODE_TYPES.WhileStatement,
  AST_NODE_TYPES.DoWhileStatement,
]);

export const noBreakInNestedLoop = createRule<RuleOptions, MessageIds>({
  name: 'no-break-in-nested-loop',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-break-in-nested-loop.md',
      description:
        'Disallow unlabeled `break` in nested loops and in switches inside loops',
    },
    messages: {
      nestedJump: message(
        'no-break-in-nested-loop',
        'Jump in nested loop',
        'This `{{keyword}}` leaves only the innermost loop or switch',
        'Move the inner block into a function, or label the target',
      ),
      switchContinue: message(
        'no-break-in-nested-loop',
        'continue inside switch',
        '`continue` in a `switch` continues the surrounding loop, not the next case',
        'Label the loop if that is intended',
      ),
    },
    schema: [
      {
        type: 'object',
        additionalProperties: false,
        properties: { checkContinue: { type: 'boolean' } },
      },
    ],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(
      node: TSESTree.BreakStatement | TSESTree.ContinueStatement,
    ): void {
      if (node.label) return;
      const isContinue = node.type === AST_NODE_TYPES.ContinueStatement;
      let innermost: TSESTree.Node | undefined;
      for (
        let current: TSESTree.Node | undefined = node.parent;
        current && !isFunctionNode(current);
        current = current.parent
      ) {
        const loop = LOOPS.has(current.type);
        if (!loop && current.type !== AST_NODE_TYPES.SwitchStatement) continue;
        if (innermost && loop) {
          context.report({
            node,
            messageId:
              isContinue && innermost.type === AST_NODE_TYPES.SwitchStatement
                ? 'switchContinue'
                : 'nestedJump',
            data: { keyword: isContinue ? 'continue' : 'break' },
          });
          return;
        }
        innermost ??= current;
      }
    }

    return {
      BreakStatement: check,
      ContinueStatement(node: TSESTree.ContinueStatement) {
        if (context.options[0]?.checkContinue) check(node);
      },
    };
  },
});
