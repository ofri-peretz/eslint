/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: prefer-await-to-then
 * `.then()` / `.catch()` / `.finally()` chains split a function's control flow
 * across callbacks; `await` with `try`/`catch` reads top to bottom. Reported:
 * a `.then()`, `.catch()` or `.finally()` call inside a function. Left alone:
 * module top level (where `await` may not be available), calls already under
 * an `await` or `yield`, anything inside a constructor (which cannot be async),
 * and Cypress `cy.` chains, whose `.then()` is not a promise.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferAwait';
type RuleOptions = [];

/** A call chain that starts at the `cy` global: `cy.get(x).then(f)`. */
function isCypressChain(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    ((node.callee.object.type === AST_NODE_TYPES.Identifier &&
      node.callee.object.name === 'cy') ||
      isCypressChain(node.callee.object))
  );
}

export const preferAwaitToThen = createRule<RuleOptions, MessageIds>({
  name: 'prefer-await-to-then',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/prefer-await-to-then.md',
      description:
        'Prefer `await` to `.then()`, `.catch()` and `.finally()` inside functions',
    },
    messages: {
      preferAwait: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Promise chain instead of await',
        description:
          'This `.{{method}}()` splits the function across callbacks where `await` would read top to bottom',
        severity: 'LOW',
        fix: 'Make the function `async`, `await` the promise, and handle errors with `try`/`catch`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/prefer-await-to-then.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee);
        if (!['then', 'catch', 'finally'].includes(method ?? '')) return;
        if (isCypressChain(node)) return;
        let inFunction = false;
        for (let n: TSESTree.Node | undefined = node.parent; n; n = n.parent) {
          if (
            n.type === AST_NODE_TYPES.AwaitExpression ||
            n.type === AST_NODE_TYPES.YieldExpression ||
            (n.type === AST_NODE_TYPES.MethodDefinition &&
              n.kind === 'constructor')
          )
            return;
          inFunction ||=
            n.type === AST_NODE_TYPES.FunctionDeclaration ||
            n.type === AST_NODE_TYPES.FunctionExpression ||
            n.type === AST_NODE_TYPES.ArrowFunctionExpression;
        }
        if (inFunction)
          context.report({
            node: callee.property,
            messageId: 'preferAwait',
            data: { method },
          });
      },
    };
  },
});
