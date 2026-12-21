/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-nested-then
 * A `.then()` or `.catch()` started inside the callback of another `.then()`
 * or `.catch()` rebuilds the pyramid of callbacks promises were meant to
 * flatten: the inner chain's errors skip the outer `.catch()` unless it is
 * returned, and the nesting grows with every step. Reported: a `.then()` /
 * `.catch()` call inside such a callback, unless one of its own arguments uses
 * a variable the enclosing callback declares (a parameter or a local), because
 * then it cannot be flattened without restructuring the data flow.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'nestedThen';
type RuleOptions = [];

type Callback = TSESTree.FunctionExpression | TSESTree.ArrowFunctionExpression;

const isChainCall = (n: TSESTree.Node): n is TSESTree.CallExpression =>
  n.type === AST_NODE_TYPES.CallExpression &&
  n.callee.type === AST_NODE_TYPES.MemberExpression &&
  // @vocabulary ECMAScript Promise.prototype methods
  ['then', 'catch'].includes(propertyName(n.callee) ?? '');

/** The nearest function around `node` that is itself an argument of a `.then()` / `.catch()`. */
function enclosingCallback(node: TSESTree.Node): Callback | null {
  for (let n = node.parent; n; n = n.parent) {
    if (
      (n.type === AST_NODE_TYPES.FunctionExpression ||
        n.type === AST_NODE_TYPES.ArrowFunctionExpression) &&
      isChainCall(n.parent)
    )
      return n;
  }
  return null;
}

export const noNestedThen = createRule<RuleOptions, MessageIds>({
  name: 'no-nested-then',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-nested-then.md',
      description:
        'Disallow starting a `.then()` or `.catch()` inside the callback of another, which rebuilds the callback pyramid',
    },
    messages: {
      nestedThen: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Nested promise chain',
        description:
          'This `.{{method}}()` runs inside the callback of another promise chain, nesting what should be a flat chain',
        severity: 'LOW',
        fix: 'Return the inner promise and chain the next step on the outer one, or use `await`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-nested-then.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (!isChainCall(node)) return;
        const callback = enclosingCallback(node);
        if (!callback) return;
        // Only the closest callback decides: an argument that reads one of its
        // variables cannot move out to the outer chain.
        // The arguments of this call and of every link that continues its chain
        // (`.catch(() => false).then((ok) => outer && ok)`): the chain cannot be
        // flattened if any link reads the outer data.
        const args: TSESTree.Node[] = [...node.arguments];
        for (
          let link: TSESTree.Node = node;
          link.parent?.type === AST_NODE_TYPES.MemberExpression &&
          link.parent.object === link &&
          link.parent.parent?.type === AST_NODE_TYPES.CallExpression &&
          link.parent.parent.callee === link.parent;
          link = link.parent.parent
        )
          args.push(...link.parent.parent.arguments);
        // Variables of the callback and of any function between it and the call
        // (`paths.map((file) => { const path = …; return p(path).then(…) })`).
        const scopes: Callback[] = [callback];
        for (
          let n: TSESTree.Node | undefined = node.parent;
          n && n !== callback;
          n = n.parent
        )
          if (
            n.type === AST_NODE_TYPES.FunctionExpression ||
            n.type === AST_NODE_TYPES.ArrowFunctionExpression ||
            n.type === AST_NODE_TYPES.FunctionDeclaration
          )
            scopes.push(n as Callback);
        const usesCallbackVariable = scopes.some((fn) =>
          context.sourceCode
            .getScope(fn)
            .variables.some((variable) =>
              variable.references.some((ref) =>
                args.some(
                  (arg) =>
                    arg.range[0] <= ref.identifier.range[0] &&
                    ref.identifier.range[1] <= arg.range[1],
                ),
              ),
            ),
        );
        if (usesCallbackVariable) return;
        context.report({
          node: (node.callee as TSESTree.MemberExpression).property,
          messageId: 'nestedThen',
          data: {
            method: propertyName(node.callee as TSESTree.MemberExpression),
          },
        });
      },
    };
  },
});
