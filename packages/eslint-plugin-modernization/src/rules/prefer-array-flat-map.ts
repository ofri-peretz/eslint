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
  propertyName,
} from '@interlace/eslint-devkit';
import { mayBeArray, methodCall } from '../utils/array-calls';

type MessageIds = 'preferFlatMap';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-flat-map.md';

export const preferArrayFlatMap = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-flat-map',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description: 'Prefer `.flatMap(…)` over `.map(…).flat()`.',
    },
    messages: {
      preferFlatMap: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'map then flat',
        description:
          '`.map(fn).flat()` builds an intermediate array that `.flatMap(fn)` does not',
        severity: 'LOW',
        fix: 'Use `.flatMap(fn)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isReactChildren = (node: TSESTree.Node): boolean =>
      (node.type === 'Identifier' && node.name === 'Children') ||
      (node.type === 'MemberExpression' && propertyName(node) === 'Children');

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const flat = methodCall(node, ['flat']);
        if (!flat || flat.args.length > 1) return;
        const [depth] = flat.args;
        if (depth && (depth.type !== 'Literal' || depth.value !== 1)) return;
        const map = methodCall(flat.object, ['map']);
        if (
          !map ||
          map.args.length === 0 ||
          map.args.some((a) => a.type === 'SpreadElement') ||
          isReactChildren(map.object) ||
          !mayBeArray(context, map.object)
        )
          return;
        const fixable =
          !map.member.computed &&
          context.sourceCode.getCommentsInside(node).length === 0;
        context.report({
          node,
          messageId: 'preferFlatMap',
          fix: fixable
            ? (fixer) => [
                fixer.replaceText(map.member.property, 'flatMap'),
                fixer.removeRange([map.call.range[1], node.range[1]]),
              ]
            : null,
        });
      },
    };
  },
});
