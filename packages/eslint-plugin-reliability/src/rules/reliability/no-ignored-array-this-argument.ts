/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-ignored-array-this-argument
 * `list.map((x) => this.scale(x), this)`: an arrow function has no `this` of
 * its own, so the `thisArg` is dropped without a word and the reader believes
 * it matters. Reported: the `thisArg` of `every` / `filter` / `find` /
 * `findIndex` / `findLast` / `findLastIndex` / `flatMap` / `forEach` / `map` /
 * `some` on an array the file or the type checker proves, and of
 * `Array.from` / `Array.fromAsync`, when the callback is an arrow function.
 * A `function` callback can read `thisArg`, so it is left alone.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  followConst,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import { isArrayStaticCall, isProvenArray } from '../../lib/array-type';

type MessageIds = 'ignoredThisArgument';
type RuleOptions = [];

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-ignored-array-this-argument.md';

// @vocabulary the ECMAScript Array methods whose last parameter is `thisArg`
const THIS_ARG_METHODS = new Set([
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'flatMap',
  'forEach',
  'map',
  'some',
]);
// @vocabulary the ECMAScript Array statics whose third parameter is `thisArg`
const THIS_ARG_STATICS = new Set(['from', 'fromAsync']);

export const noIgnoredArrayThisArgument = createRule<RuleOptions, MessageIds>({
  name: 'no-ignored-array-this-argument',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow passing a `thisArg` to an array method together with an arrow function, which ignores it',
    },
    messages: {
      ignoredThisArgument: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Ignored thisArg',
        description:
          'An arrow function has no `this` of its own, so the `thisArg` passed to `{{method}}` is ignored',
        severity: 'MEDIUM',
        fix: 'Remove the argument; the arrow already sees the enclosing `this`',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isArrow = (n: TSESTree.Node): boolean =>
      followConst(n, context.sourceCode).type ===
      AST_NODE_TYPES.ArrowFunctionExpression;

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional
        )
          return;
        const method = propertyName(callee);
        if (method === null) return;

        const isStatic = isArrayStaticCall(
          node,
          THIS_ARG_STATICS,
          context.sourceCode,
        );
        const [first, second, third] = node.arguments;
        if (isStatic) {
          if (node.arguments.length !== 3 || !isArrow(second)) return;
          return context.report({
            node: third,
            messageId: 'ignoredThisArgument',
            data: { method: `Array.${method}` },
          });
        }
        if (
          !THIS_ARG_METHODS.has(method) ||
          node.arguments.length !== 2 ||
          !isArrow(first) ||
          !isProvenArray(callee.object, context)
        )
          return;
        context.report({
          node: second,
          messageId: 'ignoredThisArgument',
          data: { method },
        });
      },
    };
  },
});
