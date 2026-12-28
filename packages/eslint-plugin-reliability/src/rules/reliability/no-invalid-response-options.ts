/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import {
  constantOf,
  isGlobalNamed,
  message,
  readResolvedObject,
} from '../../lib/static-values';

type MessageIds = 'status' | 'body' | 'redirect';
const NAME = 'no-invalid-response-options';
const NULL_BODY = new Set([204, 205, 304]);
const REDIRECT = new Set([301, 302, 303, 307, 308]);
// @vocabulary expression types that are never null or undefined
const NON_NULLISH = new Set([
  AST_NODE_TYPES.TemplateLiteral,
  AST_NODE_TYPES.ObjectExpression,
  AST_NODE_TYPES.ArrayExpression,
  AST_NODE_TYPES.NewExpression,
]);

export const noInvalidResponseOptions = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: { description: 'Disallow `Response` statuses and bodies that throw' },
    messages: {
      status: message(
        NAME,
        'Invalid status',
        'A response status must be 200 to 599',
        'Use a status in range',
      ),
      body: message(
        NAME,
        'Body with status {{status}}',
        'Status {{status}} cannot have a body',
        'Pass `null` as the body or change the status',
      ),
      redirect: message(
        NAME,
        'Invalid redirect status',
        '`Response.redirect()` accepts 301, 302, 303, 307 or 308',
        'Use a redirect status',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** One `const` is followed; a status renamed again is left alone. */
    function isAliasOfAlias(node: TSESTree.Node): boolean {
      if (node.type !== AST_NODE_TYPES.Identifier) return false;
      const def = variableOf(node, context.sourceCode)?.defs[0];
      const init = def?.type === 'Variable' ? def.node.init : null;
      return (
        init?.type === AST_NODE_TYPES.Identifier &&
        variableOf(init, context.sourceCode)?.defs[0]?.type === 'Variable'
      );
    }

    /** `Response` itself: a wrapper's or `globalThis`'s is left alone. */
    function isResponse(node: TSESTree.Node): boolean {
      const n = unwrapTypeSyntax(node);
      return (
        n.type === AST_NODE_TYPES.Identifier &&
        isGlobalNamed(n, 'Response', context.sourceCode)
      );
    }

    /** Web IDL unsigned short conversion of a known primitive. */
    function statusOf(
      node: TSESTree.Node,
      fallback: number,
    ): number | undefined {
      const known = constantOf(node, context.sourceCode);
      // A bigint or a conditional is left alone, as upstream does.
      if (
        !known ||
        typeof known.value === 'bigint' ||
        unwrapTypeSyntax(node).type === AST_NODE_TYPES.ConditionalExpression ||
        isAliasOfAlias(node)
      )
        return undefined;
      if (known.value === undefined) return fallback;
      const number = Number(known.value);
      return Number.isFinite(number)
        ? ((Math.trunc(number) % 65_536) + 65_536) % 65_536
        : 0;
    }

    function check(options: TSESTree.Node, body: TSESTree.Node | null): void {
      const property = readResolvedObject(
        options,
        context.sourceCode,
      )?.props.get('status');
      if (!property || property.kind !== 'init' || property.method) return;
      const value = property.value as TSESTree.Expression;
      const status = statusOf(value, 200);
      if (status === undefined) return;
      if (status < 200 || status > 599) {
        context.report({ node: value, messageId: 'status' });
        return;
      }
      if (!NULL_BODY.has(status)) return;
      if (body) {
        const inner = unwrapTypeSyntax(body);
        const known = constantOf(inner, context.sourceCode);
        const object =
          NON_NULLISH.has(inner.type) ||
          (inner.type === AST_NODE_TYPES.Literal && 'regex' in inner);
        if (
          !object &&
          (!known ||
            known.value == null ||
            inner.type === AST_NODE_TYPES.ConditionalExpression)
        )
          return;
      }
      context.report({
        node: body ?? value,
        messageId: 'body',
        data: { status: String(status) },
      });
    }

    const spreads = (args: TSESTree.CallExpressionArgument[]): boolean =>
      args.slice(0, 2).some((a) => a.type === AST_NODE_TYPES.SpreadElement);

    return {
      NewExpression(node: TSESTree.NewExpression) {
        if (node.arguments.length < 2 || spreads(node.arguments)) return;
        if (isResponse(node.callee))
          check(node.arguments[1], node.arguments[0]);
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          node.arguments.length < 2 ||
          spreads(node.arguments) ||
          node.optional ||
          callee.optional ||
          !isResponse(callee.object)
        )
          return;
        const method = propertyName(callee);
        const second = node.arguments[1] as TSESTree.Expression;
        // `Response.json()` always serializes a body.
        if (method === 'json') check(second, null);
        else if (method === 'redirect') {
          const status = statusOf(second, 302);
          if (status !== undefined && !REDIRECT.has(status))
            context.report({ node: second, messageId: 'redirect' });
        }
      },
    };
  },
});
