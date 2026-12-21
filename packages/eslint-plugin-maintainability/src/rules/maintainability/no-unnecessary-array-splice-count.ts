/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-array-splice-count
 * `splice(start, arr.length)` and `splice(start, Infinity)` remove everything
 * from `start` on, which omitting the count already does.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  propertyName,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryCount';
type RuleOptions = [];

/** Receiver texts compare equal across `a.b` and `a['b']` spellings. */
const same = (x: string, y: string): boolean => {
  const norm = (t: string) =>
    t.replace(/\[(['"])([A-Za-z_$][\w$]*)\1\]/g, '.$2');
  return norm(x) === norm(y);
};

/** The description of a count that means "to the end", or `undefined`. */
function toEndDescription(
  count: TSESTree.Node,
  receiver: TSESTree.Node,
  text: (node: TSESTree.Node) => string,
): string | undefined {
  if (count.type === AST_NODE_TYPES.Identifier && count.name === 'Infinity')
    return 'Infinity';
  if (
    count.type === AST_NODE_TYPES.MemberExpression &&
    count.object.type === AST_NODE_TYPES.Identifier &&
    count.object.name === 'Number' &&
    propertyName(count) === 'POSITIVE_INFINITY'
  )
    return 'Number.POSITIVE_INFINITY';
  // `arr.length` or `arr?.length`, read from the same array the method runs on.
  const chained = count.type === AST_NODE_TYPES.ChainExpression;
  const member = chained ? count.expression : count;
  if (
    member.type === AST_NODE_TYPES.MemberExpression &&
    propertyName(member) === 'length' &&
    same(text(member.object), text(receiver))
  )
    return `${text(receiver)}${chained ? '?.' : '.'}length`;
  return undefined;
}

export const noUnnecessaryArraySpliceCount = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-unnecessary-array-splice-count',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-array-splice-count.md',
      description:
        'Disallow .length or Infinity as the count argument of splice() and toSpliced()',
    },
    messages: {
      unnecessaryCount: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary splice count',
        description:
          'Passing "{{description}}" as the "{{argumentName}}" argument is unnecessary',
        severity: 'LOW',
        fix: 'Remove the argument: omitting it already removes everything from the start index on',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-array-splice-count.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          node.optional ||
          node.arguments.length !== 2 ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional
        )
          return;
        const method = propertyName(callee);
        if (method !== 'splice' && method !== 'toSpliced') return;
        const [, count] = node.arguments;
        const { sourceCode } = context;
        const description = toEndDescription(count, callee.object, (n) =>
          sourceCode.getText(n),
        );
        if (!description) return;
        context.report({
          node: count,
          messageId: 'unnecessaryCount',
          data: {
            description,
            argumentName: method === 'splice' ? 'deleteCount' : 'skipCount',
          },
        });
      },
    };
  },
});
