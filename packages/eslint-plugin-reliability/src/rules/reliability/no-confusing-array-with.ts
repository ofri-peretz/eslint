/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-confusing-array-with
 * `arr.with(arr.length, v)` throws a RangeError: `with` replaces an element and
 * cannot append. `arr.with(-1, v)` replaces the last element, which readers
 * often take for "insert before the end". Reported: a `.with()` whose index is
 * a static negative number, or `.length` of the same receiver. A receiver the
 * source proves is not an array is skipped.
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

type MessageIds = 'negativeIndex' | 'lengthIndex';
type RuleOptions = [];

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-confusing-array-with.md';

/** `-1`, `-2n`: a unary minus on a positive numeric literal. */
function isNegativeLiteral(n: TSESTree.Node): boolean {
  return (
    n.type === AST_NODE_TYPES.UnaryExpression &&
    n.operator === '-' &&
    n.argument.type === AST_NODE_TYPES.Literal &&
    // spelling: a numeric index literal, number or bigint
    (typeof n.argument.value === 'number' ||
      typeof n.argument.value === 'bigint') &&
    Number(n.argument.value) > 0
  );
}

export const noConfusingArrayWith = createRule<RuleOptions, MessageIds>({
  name: 'no-confusing-array-with',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow `Array#with()` at `.length` (a RangeError) or at a negative index',
    },
    messages: {
      lengthIndex: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'with() at .length',
        description:
          '`.with(x.length, v)` throws a RangeError, `with` cannot append past the last element',
        severity: 'HIGH',
        fix: 'Use `[...x, v]` or `x.toSpliced(x.length, 0, v)` to append',
        documentationLink: DOC,
      }),
      negativeIndex: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'with() at a negative index',
        description:
          '`.with(-n, v)` replaces the n-th element from the end, it does not insert',
        severity: 'LOW',
        fix: 'Write the index from the start, `x.with(x.length - n, v)`, so the replacement is plain',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `this["a"].b` and `this.a["b"]` → the same key; else the source text. */
    const text = (n: TSESTree.Node): string => {
      if (n.type === AST_NODE_TYPES.MemberExpression) {
        const name = propertyName(n);
        if (name !== null) return `${text(n.object)}.${name}`;
      }
      return context.sourceCode.getText(n);
    };
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        const [index] = node.arguments;
        if (
          node.optional ||
          !index ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'with' ||
          knownNotArray(callee.object, context.sourceCode)
        )
          return;
        const i = unwrapTypeSyntax(index);
        if (isNegativeLiteral(i))
          return context.report({ node: index, messageId: 'negativeIndex' });
        if (
          i.type === AST_NODE_TYPES.MemberExpression &&
          !i.optional &&
          propertyName(i) === 'length' &&
          text(i.object) === text(callee.object)
        )
          context.report({ node: index, messageId: 'lengthIndex' });
      },
    };
  },
});
