/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { mayBeArray, methodCall } from '../utils/array-calls';

type MessageIds = 'preferSlice';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-slice.md';
import { propertyName } from '@interlace/eslint-devkit';

export const preferArraySlice = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-slice',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer `.slice()` over `.splice()` when only reading from the returned array.',
    },
    messages: {
      preferSlice: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'splice used to read',
        description:
          '`arr.splice(n)[i]` removes the tail from `arr` as a side effect of reading from it',
        severity: 'MEDIUM',
        fix: 'Use `arr.slice(n)[i]` (or `.at(i)`) when you only read',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isWriteTarget = (member: TSESTree.MemberExpression): boolean => {
      const p = member.parent;
      return (
        (p.type === 'AssignmentExpression' && p.left === member) ||
        (p.type === 'UpdateExpression' && p.argument === member) ||
        (p.type === 'UnaryExpression' && p.operator === 'delete') ||
        ((p.type === 'ForInStatement' || p.type === 'ForOfStatement') &&
          p.left === member) ||
        p.type === 'ArrayPattern' ||
        (p.type === 'Property' && p.parent.type === 'ObjectPattern')
      );
    };

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const splice = methodCall(node, ['splice']);
        if (
          !splice ||
          splice.args.length !== 1 ||
          splice.args[0].type === 'SpreadElement'
        )
          return;
        if (!mayBeArray(context, splice.object)) return;
        const parent = node.parent;
        // arr.splice(n)[i]
        if (
          parent.type === 'MemberExpression' &&
          parent.object === node &&
          parent.computed &&
          !parent.optional &&
          !isWriteTarget(parent)
        )
          return context.report({
            node: splice.member.property,
            messageId: 'preferSlice',
          });
        // arr.splice(n).at(i)
        if (
          parent.type === 'MemberExpression' &&
          parent.object === node &&
          !parent.computed &&
          !parent.optional &&
          propertyName(parent) === 'at' &&
          parent.parent.type === 'CallExpression' &&
          parent.parent.callee === parent &&
          !parent.parent.optional &&
          parent.parent.arguments.length === 1
        )
          context.report({
            node: splice.member.property,
            messageId: 'preferSlice',
          });
      },
    };
  },
});
