/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: prefer-catch
 * `p.then(onOk, onErr)` does not route an error thrown by `onOk` to `onErr`,
 * so the handler pair reads like try/catch and is not one. `.catch(onErr)`
 * says what it does. Reported: a `.then()` call with two arguments. The fix
 * rewrites `.then(null, fn)` / `.then(undefined, fn)` to `.catch(fn)`; a
 * real first handler is left alone, since splitting it into
 * `.catch(b).then(a)` would run `a` after a recovered error.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferCatch';
type RuleOptions = [];

const isNothing = (n: TSESTree.Node): boolean =>
  (n.type === AST_NODE_TYPES.Literal && n.raw === 'null') ||
  (n.type === AST_NODE_TYPES.Identifier && n.name === 'undefined');

export const preferCatch = createRule<RuleOptions, MessageIds>({
  name: 'prefer-catch',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/prefer-catch.md',
      description:
        'Prefer `.catch()` to the second argument of `.then()` for handling errors',
    },
    messages: {
      preferCatch: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'then(a, b) error handler',
        description:
          'The second `.then()` argument does not catch an error thrown by the first',
        severity: 'LOW',
        fix: 'Chain `.catch(handler)` instead of passing the handler as the second `.then()` argument',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/prefer-catch.md',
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
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'then' ||
          node.arguments.length < 2 ||
          node.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement)
        )
          return;
        const [first] = node.arguments;
        const { sourceCode } = context;
        const comma = sourceCode.getTokenAfter(first!, (t) => t.value === ',')!;
        const handlerStart = sourceCode.getTokenAfter(comma)!;
        const fixable =
          isNothing(first!) &&
          node.arguments.length === 2 &&
          !callee.computed &&
          !node.optional;
        context.report({
          node: callee.property,
          messageId: 'preferCatch',
          fix: fixable
            ? (fixer) =>
                fixer.replaceTextRange(
                  [callee.property.range[0], handlerStart.range[0]],
                  'catch(',
                )
            : null,
        });
      },
    };
  },
});
