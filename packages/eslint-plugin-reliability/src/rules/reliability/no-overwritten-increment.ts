/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-overwritten-increment
 * `i = i++` (or `i = i--`) assigns the old value back: the postfix operator
 * returns `i` before the step, then the assignment overwrites the step. The
 * counter never moves, which turns a loop into an infinite one.
 *
 * Reported: an `=` assignment whose right side is a postfix `++`/`--` on the
 * same identifier or the same member path (`a.b`, `a["b"]`) as the left side.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessIncrement' | 'writeIncrement';
type RuleOptions = [];

/** `a`, `a.b`, `this['a'].b` as a dotted path; undefined for a dynamic key. */
function path(node: TSESTree.Node): string | undefined {
  if (node.type === AST_NODE_TYPES.Identifier) return node.name;
  if (node.type === AST_NODE_TYPES.ThisExpression) return 'this';
  if (node.type === AST_NODE_TYPES.MemberExpression) {
    const key = propertyName(node);
    const obj = key === null ? undefined : path(node.object);
    return obj === undefined ? undefined : `${obj}.${key}`;
  }
  return undefined;
}

export const noOverwrittenIncrement = createRule<RuleOptions, MessageIds>({
  name: 'no-overwritten-increment',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
      nativeEquivalent: 'sonarjs/no-useless-increment',
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-overwritten-increment.md',
      description:
        'Disallow `x = x++`, which assigns the old value back and discards the step',
    },
    hasSuggestions: true,
    messages: {
      uselessIncrement: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless increment',
        description:
          '`{{name}} = {{name}}{{op}}` stores the old value; {{name}} never changes',
        severity: 'HIGH',
        fix: 'Write `{{name}}{{op}}` on its own',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-overwritten-increment.md',
      }),
      writeIncrement: 'Keep only the increment',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    // ponytail: assignment form only. sonarjs also flags `return i++` on a
    // local; that needs scope analysis to rule out closures, add it if asked.
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        const right = node.right;
        if (
          node.operator !== '=' ||
          right.type !== AST_NODE_TYPES.UpdateExpression ||
          right.prefix
        ) {
          return;
        }
        const name = path(node.left);
        if (name === undefined || name !== path(right.argument)) return;
        const sourceCode = context.sourceCode;
        context.report({
          node,
          messageId: 'uselessIncrement',
          data: { name, op: right.operator },
          suggest: [
            {
              messageId: 'writeIncrement',
              fix: (fixer) =>
                fixer.replaceText(node, sourceCode.getText(right)),
            },
          ],
        });
      },
    };
  },
});
