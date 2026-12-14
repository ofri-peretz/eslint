/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-confusing-array-splice
 * `arr.splice(-1, 0, v)` inserts before the last element, not at the end, the
 * classic off-by-one of "append with splice". `arr.splice(i, 1, v)` is a
 * single-element replacement spelled as a removal plus an insertion. Reported:
 * a three-argument `.splice()` / `.toSpliced()` whose start is `-1` with a
 * delete count of `0`, or whose delete count is `1`. A receiver the source
 * proves is not an array is skipped.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import { knownNotArray } from '../../lib/array-receiver';

type MessageIds = 'insertAtNegativeOne' | 'replaceOneElement';
type RuleOptions = [];

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-confusing-array-splice.md';

/** The number a literal or `-literal` spells, else `undefined`. */
function staticNumber(arg: TSESTree.Node): number | undefined {
  const n = unwrapTypeSyntax(arg);
  if (n.type === AST_NODE_TYPES.Literal)
    // spelling: a numeric splice argument
    return typeof n.value === 'number' ? n.value : undefined;
  if (n.type === AST_NODE_TYPES.UnaryExpression && n.operator === '-') {
    const inner = staticNumber(n.argument);
    return inner === undefined ? undefined : -inner;
  }
  return undefined;
}

export const noConfusingArraySplice = createRule<RuleOptions, MessageIds>({
  name: 'no-confusing-array-splice',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow `splice(-1, 0, v)`, which inserts before the last element, and one-element `splice` replacements',
    },
    messages: {
      insertAtNegativeOne: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: '{{method}}() at -1',
        description:
          '`{{method}}(-1, 0, v)` inserts before the last element, not at the end',
        severity: 'MEDIUM',
        fix: 'Use `.push(v)` to append, or pass the index explicitly, `x.length - 1`',
        documentationLink: DOC,
      }),
      replaceOneElement: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: '{{method}}() replacing one element',
        description:
          '`{{method}}(i, 1, v)` replaces one element through a removal plus an insertion',
        severity: 'LOW',
        fix: 'Assign it directly, `x[i] = v`, or use `x.with(i, v)` for a copy',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          node.arguments.length !== 3 ||
          node.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement) ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional
        )
          return;
        const method = propertyName(callee);
        if (method !== 'splice' && method !== 'toSpliced') return;
        if (knownNotArray(callee.object, context.sourceCode)) return;
        const [start, deleteCount] = node.arguments as TSESTree.Expression[];
        const count = staticNumber(deleteCount!);
        const messageId =
          count === 1
            ? 'replaceOneElement'
            : count === 0 && staticNumber(start!) === -1
              ? 'insertAtNegativeOne'
              : undefined;
        if (messageId)
          context.report({
            node: callee.property,
            messageId,
            data: { method },
          });
      },
    };
  },
});
