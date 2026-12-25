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
import { isProvenArray, methodCall } from '../utils/array-calls';

type MessageIds = 'preferIterable';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-iterable-methods.md';

export const preferArrayIterableMethods = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-iterable-methods',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer iterating an array directly, or through `.keys()`, over `.entries()` when one binding is unused.',
    },
    messages: {
      preferIterable: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'entries() with one unused binding',
        description:
          '`for (const [i, v] of arr.entries())` that never reads one of the two bindings should iterate `arr` or `arr.keys()`',
        severity: 'LOW',
        fix: 'Iterate `arr` directly, or `arr.keys()`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ForOfStatement(node: TSESTree.ForOfStatement) {
        if (node.await || node.left.type !== 'VariableDeclaration') return;
        const [declarator] = node.left.declarations;
        if (
          node.left.declarations.length !== 1 ||
          declarator.id.type !== 'ArrayPattern'
        )
          return;
        const entries = methodCall(node.right, ['entries']);
        if (!entries || entries.args.length > 0) return;
        if (!isProvenArray(context, entries.object)) return;
        const [indexEl, valueEl, ...extra] = declarator.id.elements;
        if (extra.length > 0) return;
        const plain = (el: TSESTree.Node | null | undefined) =>
          el === null || el === undefined || el.type === 'Identifier';
        if (!plain(indexEl) || !plain(valueEl)) return;

        const used = (el: TSESTree.Node | null | undefined): boolean => {
          if (!el) return false;
          const variable = context.sourceCode
            .getDeclaredVariables(declarator)
            .find((v) => v.name === (el as TSESTree.Identifier).name);
          return (variable?.references ?? []).some((r) => !r.init);
        };
        const indexUsed = used(indexEl);
        const valueUsed = used(valueEl);
        if (indexUsed === valueUsed) return;

        const hasComments =
          context.sourceCode.getCommentsInside(node.left).length > 0 ||
          context.sourceCode.getCommentsInside(node.right).length > 0;
        const kept = indexUsed ? indexEl : valueEl;
        context.report({
          node: node.right,
          messageId: 'preferIterable',
          fix: hasComments
            ? null
            : (fixer) => [
                fixer.replaceText(
                  declarator.id,
                  kept?.type === 'Identifier' ? kept.name : '',
                ),
                fixer.replaceText(
                  node.right,
                  indexUsed
                    ? `${context.sourceCode.getText(entries.object)}.keys()`
                    : context.sourceCode.getText(entries.object),
                ),
              ],
        });
      },
    };
  },
});
