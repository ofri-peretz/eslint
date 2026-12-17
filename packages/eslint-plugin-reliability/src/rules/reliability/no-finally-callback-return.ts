/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-finally-callback-return
 * The value a `.finally()` callback returns is thrown away: the promise keeps
 * the result (or rejection) it already had. A `return 2` there reads as if it
 * changed the outcome and never does. Reported: a `return` of a plain value (a
 * literal, template, object, array, function, or an arithmetic, comparison or
 * logical expression of such) inside an inline `.finally()` callback. A bare
 * `return;` and a returned call, `await` or variable are not reported, since
 * `.finally()` waits for a returned promise and that is a legitimate way to
 * delay settling.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'finallyReturn';
type RuleOptions = [];
type Visitor = TSESLint.SourceCode['visitorKeys'];

/** Whether `expr` always evaluates to a plain value, never a promise. */
function isPlainValue(expr: TSESTree.Node): boolean {
  switch (expr.type) {
    case AST_NODE_TYPES.Literal:
    case AST_NODE_TYPES.TemplateLiteral:
    case AST_NODE_TYPES.ObjectExpression:
    case AST_NODE_TYPES.ArrayExpression:
    case AST_NODE_TYPES.FunctionExpression:
    case AST_NODE_TYPES.ArrowFunctionExpression:
    case AST_NODE_TYPES.UnaryExpression:
    case AST_NODE_TYPES.BinaryExpression:
    case AST_NODE_TYPES.UpdateExpression:
      return true;
    case AST_NODE_TYPES.Identifier:
      return expr.name === 'undefined';
    case AST_NODE_TYPES.LogicalExpression:
      return isPlainValue(expr.left) && isPlainValue(expr.right);
    case AST_NODE_TYPES.ConditionalExpression:
      return isPlainValue(expr.consequent) && isPlainValue(expr.alternate);
    default:
      return false;
  }
}

/** Every `return <plain value>` in `node`, leaving nested functions alone. */
function plainReturns(
  node: TSESTree.Node,
  keys: Visitor,
  out: TSESTree.ReturnStatement[],
): TSESTree.ReturnStatement[] {
  if (
    node.type === AST_NODE_TYPES.FunctionDeclaration ||
    node.type === AST_NODE_TYPES.FunctionExpression ||
    node.type === AST_NODE_TYPES.ArrowFunctionExpression
  )
    return out;
  if (node.type === AST_NODE_TYPES.ReturnStatement) {
    if (node.argument && isPlainValue(node.argument)) out.push(node);
    return out;
  }
  for (const key of keys[node.type]!) {
    const child = (node as unknown as Record<string, unknown>)[key];
    for (const c of Array.isArray(child) ? child : [child])
      if (c && typeof (c as TSESTree.Node).type === 'string')
        plainReturns(c as TSESTree.Node, keys, out);
  }
  return out;
}

export const noFinallyCallbackReturn = createRule<RuleOptions, MessageIds>({
  name: 'no-finally-callback-return',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-finally-callback-return.md',
      description:
        'Disallow returning a plain value from a `Promise#finally()` callback, since the value is discarded',
    },
    messages: {
      finallyReturn: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Returned value ignored in finally',
        description:
          'A `.finally()` callback cannot change the result: this returned value is discarded',
        severity: 'MEDIUM',
        fix: 'Drop the `return`, or move the value into a `.then()` if it should become the result',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-finally-callback-return.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const [callback] = node.arguments;
        if (
          node.callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(node.callee) !== 'finally' ||
          (callback?.type !== AST_NODE_TYPES.FunctionExpression &&
            callback?.type !== AST_NODE_TYPES.ArrowFunctionExpression) ||
          callback.body.type !== AST_NODE_TYPES.BlockStatement
        )
          return;
        for (const ret of plainReturns(
          callback.body,
          context.sourceCode.visitorKeys,
          [],
        ))
          context.report({ node: ret, messageId: 'finallyReturn' });
      },
    };
  },
});
