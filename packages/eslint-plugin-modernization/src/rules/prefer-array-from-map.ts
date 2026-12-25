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
import {
  inlineFunction,
  methodCall,
  usesFunctionContext,
} from '../utils/array-calls';
import { isGlobalReference } from '@interlace/eslint-devkit';

type MessageIds = 'preferFromMap';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-from-map.md';

export const preferArrayFromMap = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-from-map',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer the mapping argument of `Array.from()` over a following `.map()`.',
    },
    messages: {
      preferFromMap: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Array.from then map',
        description:
          '`Array.from(x).map(fn)` builds an intermediate array that `Array.from(x, fn)` does not',
        severity: 'LOW',
        fix: 'Use `Array.from(x, fn)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const map = methodCall(node, ['map']);
        if (!map || map.args.length !== 1) return;
        const from = methodCall(map.object, ['from']);
        if (from?.member.computed) return;
        if (
          !from ||
          from.args.length !== 1 ||
          from.args[0].type === 'SpreadElement' ||
          from.object.type !== 'Identifier' ||
          from.object.name !== 'Array' ||
          !isGlobalReference(from.object, context.sourceCode)
        )
          return;
        const fn = inlineFunction(map.args[0]);
        const simple =
          fn !== null &&
          fn.params.length <= 2 &&
          fn.params.every((p) => p.type !== 'RestElement') &&
          !usesFunctionContext(fn);
        const fixable =
          simple && context.sourceCode.getCommentsInside(node).length === 0;
        context.report({
          node,
          messageId: 'preferFromMap',
          fix: fixable
            ? (fixer) =>
                fixer.replaceTextRange(
                  [from.call.range[1] - 1, node.range[1]],
                  `, ${context.sourceCode.getText(map.args[0])})`,
                )
            : null,
        });
      },
    };
  },
});
