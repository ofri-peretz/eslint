/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-promise-wrap
 * Inside an async function the return value is already wrapped in a promise:
 * `return Promise.resolve(x)` is `return x`, and `return Promise.reject(e)`
 * is `throw e`, which also keeps the throw visible to a surrounding try.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'redundantWrap';
type RuleOptions = [];

type Fn =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

const isFunction = (node: TSESTree.Node): node is Fn =>
  node.type === AST_NODE_TYPES.FunctionDeclaration ||
  node.type === AST_NODE_TYPES.FunctionExpression ||
  node.type === AST_NODE_TYPES.ArrowFunctionExpression;

/** The function whose result `call` becomes, or null. */
const returnedFrom = (call: TSESTree.CallExpression): Fn | null => {
  const parent = call.parent;
  if (
    parent.type === AST_NODE_TYPES.ArrowFunctionExpression &&
    parent.body === call
  )
    return parent;
  if (parent.type !== AST_NODE_TYPES.ReturnStatement) return null;
  let node: TSESTree.Node | undefined = parent.parent;
  while (node && !isFunction(node)) node = node.parent;
  return node ?? null;
};

/**
 * Whether a `throw` here would land in a local `catch`: rewriting
 * `return Promise.reject(e)` as `throw e` would then change what happens.
 */
const caughtLocally = (call: TSESTree.CallExpression): boolean => {
  let child: TSESTree.Node = call;
  for (
    let node: TSESTree.Node | undefined = call.parent;
    node && !isFunction(node);
    node = node.parent
  ) {
    if (
      node.type === AST_NODE_TYPES.TryStatement &&
      node.block === child &&
      node.handler
    )
      return true;
    child = node;
  }
  return false;
};

export const noRedundantPromiseWrap = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-promise-wrap',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-promise-wrap.md',
      description:
        'Disallow returning Promise.resolve or Promise.reject from an async function',
    },
    messages: {
      redundantWrap: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Redundant Promise.{{method}}',
        description:
          'An async function already wraps its result; Promise.{{method}} here adds nothing',
        severity: 'LOW',
        fix: '{{fix}}',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-promise-wrap.md',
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
          callee.object.type !== AST_NODE_TYPES.Identifier ||
          callee.object.name !== 'Promise'
        )
          return;
        const method = propertyName(callee);
        if (method !== 'resolve' && method !== 'reject') return;
        const fn = returnedFrom(node);
        // An async generator's `return` is not awaited the same way; skip it.
        if (!fn?.async || fn.generator) return;
        if (method === 'reject' && caughtLocally(node)) return;
        context.report({
          node,
          messageId: 'redundantWrap',
          data: {
            method,
            fix:
              method === 'resolve'
                ? 'Return the value itself'
                : 'Throw the reason instead of returning Promise.reject',
          },
        });
      },
    };
  },
});
