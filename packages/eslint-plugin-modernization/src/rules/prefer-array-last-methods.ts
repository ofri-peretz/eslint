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
import { inlineFunction, mayBeArray, methodCall } from '../utils/array-calls';

type MessageIds = 'preferLast';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-last-methods.md';

export const preferArrayLastMethods = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-last-methods',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `.findLast()` and `.reduceRight()` over reversing an array first.',
    },
    messages: {
      preferLast: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'reversing a fresh array to search or reduce from the end',
        description:
          '`.toReversed().find(fn)` and `.reverse().reduce(fn)` copy or mutate to do what `.findLast()` and `.reduceRight()` do in place',
        severity: 'LOW',
        fix: 'Use `.findLast(fn)` or `.reduceRight(fn)` on the original array',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const FRESH = new Set([
      'slice',
      'concat',
      'map',
      'filter',
      'flat',
      'flatMap',
      'toSorted',
      'toSpliced',
      'with',
      'toReversed',
    ]);
    const isFresh = (n: TSESTree.Node): boolean => {
      if (n.type === 'ArrayExpression') return true;
      const call = methodCall(n, ['from', 'of']);
      if (
        call &&
        call.object.type === 'Identifier' &&
        call.object.name === 'Array'
      )
        return true;
      const other = methodCall(n);
      return (
        other !== null &&
        FRESH.has(other.name) &&
        mayBeArray(context, other.object)
      );
    };

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const outer = methodCall(node, ['find', 'reduce']);
        if (!outer || outer.args.length === 0) return;
        const rev = methodCall(outer.object, ['toReversed', 'reverse']);
        if (!rev || rev.args.length > 0) return;
        if (!mayBeArray(context, rev.object)) return;
        if (rev.name === 'reverse' && !isFresh(rev.object)) return;
        if (rev.name === 'toReversed' && !mayBeArray(context, rev.object))
          return;

        let target = 'findLast';
        if (outer.name === 'reduce') {
          const fn = inlineFunction(outer.args[0]);
          // the reducer must not depend on the 4th/3rd argument (array/index) semantics
          if (
            !fn ||
            fn.params.length > 2 ||
            fn.params.some((p) => p.type === 'RestElement')
          )
            return;
          target = 'reduceRight';
        } else if (outer.args.length > 2) return;

        const fixable =
          !outer.member.computed &&
          !rev.member.computed &&
          context.sourceCode.getCommentsInside(node).length === 0;
        context.report({
          node,
          messageId: 'preferLast',
          data: { method: target },
          fix: fixable
            ? (fixer) => [
                fixer.removeRange([rev.object.range[1], rev.call.range[1]]),
                fixer.replaceText(outer.member.property, target),
              ]
            : null,
        });
      },
    };
  },
});
