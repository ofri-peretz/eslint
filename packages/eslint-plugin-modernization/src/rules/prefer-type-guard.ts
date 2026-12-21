/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferTypeGuard';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-type-guard.md';

const TYPEOF_RESULTS = new Set<unknown>([
  'string',
  'number',
  'boolean',
  'bigint',
  'symbol',
  'undefined',
  'function',
  'object',
]);

type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

export const preferTypeGuard = createRule<RuleOptions, MessageIds>({
  name: 'prefer-type-guard',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer a type predicate (`x is T`) over `boolean` for a function that only tests the type of its parameter',
    },
    messages: {
      preferTypeGuard: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Type test returns boolean',
        description:
          'This function only tests the type of `{{param}}`, but its `boolean` result does not narrow it at the call site',
        severity: 'LOW',
        fix: 'Declare the return type as `{{param}} is T`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `typeof p === 'string'` (either order, `==` or `===`) -> p */
    const typeofTested = (e: TSESTree.Expression): string | undefined => {
      if (
        e.type !== AST_NODE_TYPES.BinaryExpression ||
        (e.operator !== '===' && e.operator !== '==')
      )
        return undefined;
      const pick = (a: TSESTree.Node, b: TSESTree.Node): string | undefined =>
        a.type === AST_NODE_TYPES.UnaryExpression &&
        a.operator === 'typeof' &&
        a.argument.type === AST_NODE_TYPES.Identifier &&
        b.type === AST_NODE_TYPES.Literal &&
        TYPEOF_RESULTS.has(b.value)
          ? a.argument.name
          : undefined;
      return pick(e.left, e.right) ?? pick(e.right, e.left);
    };

    /** `p instanceof C` -> p */
    const instanceofTested = (e: TSESTree.Expression): string | undefined =>
      e.type === AST_NODE_TYPES.BinaryExpression &&
      e.operator === 'instanceof' &&
      e.left.type === AST_NODE_TYPES.Identifier
        ? e.left.name
        : undefined;

    /** `Array.isArray(p)` with the built-in `Array` -> p */
    const isArrayTested = (e: TSESTree.Expression): string | undefined => {
      if (
        e.type !== AST_NODE_TYPES.CallExpression ||
        e.optional ||
        e.arguments.length !== 1 ||
        e.arguments[0].type !== AST_NODE_TYPES.Identifier
      )
        return undefined;
      const c = e.callee;
      return c.type === AST_NODE_TYPES.MemberExpression &&
        !c.optional &&
        c.object.type === AST_NODE_TYPES.Identifier &&
        c.object.name === 'Array' &&
        isGlobalReference(c.object, context.sourceCode) &&
        propertyName(c) === 'isArray'
        ? e.arguments[0].name
        : undefined;
    };

    /** The one expression the function returns, if that is all it does. */
    const soleReturned = (
      fn: FunctionNode,
    ): TSESTree.Expression | undefined => {
      const body = fn.body;
      if (body.type !== AST_NODE_TYPES.BlockStatement) return body;
      const [only, ...rest] = body.body;
      return rest.length === 0 &&
        only?.type === AST_NODE_TYPES.ReturnStatement &&
        only.argument
        ? only.argument
        : undefined;
    };

    const check = (fn: FunctionNode) => {
      const ret = fn.returnType?.typeAnnotation;
      if (
        !ret ||
        ret.type !== AST_NODE_TYPES.TSBooleanKeyword ||
        fn.async ||
        fn.generator
      )
        return;
      const returned = soleReturned(fn);
      if (!returned) return;
      const tested =
        typeofTested(returned) ??
        instanceofTested(returned) ??
        isArrayTested(returned);
      // only a plain, required, untyped-default parameter can carry a predicate
      const isParam = fn.params.some(
        (p) =>
          p.type === AST_NODE_TYPES.Identifier &&
          p.name === tested &&
          !p.optional,
      );
      if (!isParam) return;
      context.report({
        node: ret,
        messageId: 'preferTypeGuard',
        data: { param: tested },
      });
    };

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
