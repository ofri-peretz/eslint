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
  hasSideEffects,
  inlineFunction,
  mayBeArray,
  mentions,
  methodCall,
  returnedExpression,
} from '../utils/array-calls';

type MessageIds = 'preferIndexOf';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-index-of.md';

export const preferArrayIndexOf = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-index-of',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `.indexOf()` over `.findIndex()` with a strict-equality callback.',
    },
    messages: {
      preferIndexOf: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'findIndex with a strict-equality callback',
        description: '`.findIndex(x => x === v)` is `.indexOf(v)`',
        severity: 'LOW',
        fix: 'Use `.indexOf(v)` / `.lastIndexOf(v)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isUndefinedLike = (n: TSESTree.Node): boolean =>
      (n.type === 'Identifier' && n.name === 'undefined') ||
      (n.type === 'UnaryExpression' && n.operator === 'void');

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const m = methodCall(node, ['findIndex', 'findLastIndex']);
        if (!m || m.args.length !== 1) return;
        const fn = inlineFunction(m.args[0]);
        const [param] = fn?.params ?? [];
        if (!fn || fn.params.length !== 1 || param.type !== 'Identifier')
          return;
        const ret = returnedExpression(fn);
        if (ret?.type !== 'BinaryExpression' || ret.operator !== '===') return;
        const isParam = (n: TSESTree.Node) =>
          n.type === 'Identifier' && n.name === param.name;
        let value: TSESTree.Node;
        if (isParam(ret.left) && !isParam(ret.right)) value = ret.right;
        else if (isParam(ret.right) && !isParam(ret.left)) value = ret.left;
        else return;
        if (mentions(value, param.name) || isUndefinedLike(value)) return;
        if (!mayBeArray(context, m.object)) return;

        const method = m.name === 'findIndex' ? 'indexOf' : 'lastIndexOf';
        const fixable =
          !m.member.computed &&
          !hasSideEffects(value) &&
          value.type !== 'SequenceExpression' &&
          context.sourceCode.getCommentsInside(node).length === 0;
        context.report({
          node,
          messageId: 'preferIndexOf',
          fix: fixable
            ? (fixer) => [
                fixer.replaceText(m.member.property, method),
                fixer.replaceText(m.args[0], context.sourceCode.getText(value)),
              ]
            : null,
        });
      },
    };
  },
});
