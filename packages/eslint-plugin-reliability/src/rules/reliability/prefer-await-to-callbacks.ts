/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: prefer-await-to-callbacks
 * Node-style callbacks (`(err, data) => ...`) split error handling from the
 * code that caused it and nest with every step; `async`/`await` keeps both in
 * one flow. Reported: a function whose last parameter is named `callback` or
 * `cb`, a call to a function named `callback` or `cb`, and a function passed
 * as the last argument whose first parameter is `err` or `error`. Event
 * listeners (`.on()`, `.once()`), array iteration helpers (`.map()`,
 * `.filter()`, `.find()` ...), promise handlers (`.then()`, `.catch()`,
 * `.finally()`) and calls already inside an `await` or `yield` are left alone.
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
type RuleOptions = [{ callbackNames?: string[]; errorNames?: string[] }?];

/** These names are the project's: the options replace each list. */
const DEFAULT_CALLBACK_NAMES = ['callback', 'cb'];
const DEFAULT_ERROR_NAMES = ['err', 'error'];

const ARRAY_METHODS = new Set([
  'map',
  'every',
  'forEach',
  'some',
  'find',
  'filter',
]);
const NOT_CALLBACK_HOSTS = new Set(['on', 'once', 'then', 'catch', 'finally']);

/** `a.map(fn)`, `_.map(xs, fn)` or `map(xs, fn)`: iteration, not a callback API. */
function isArrayHelper(call: TSESTree.CallExpression): boolean {
  const { callee } = call;
  const count = call.arguments.length;
  if (callee.type === AST_NODE_TYPES.Identifier)
    return ARRAY_METHODS.has(callee.name) && count === 2;
  if (callee.type !== AST_NODE_TYPES.MemberExpression) return false;
  const isLodash =
    callee.object.type === AST_NODE_TYPES.Identifier &&
    ['lodash', 'underscore', '_'].includes(callee.object.name);
  return (
    ARRAY_METHODS.has(propertyName(callee) ?? '') &&
    (count === 1 || (count === 2 && isLodash))
  );
}

export const preferAwaitToCallbacks = createRule<RuleOptions, MessageIds>({
  name: 'prefer-await-to-callbacks',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/prefer-await-to-callbacks.md',
      description:
        'Prefer `async`/`await` over Node-style `(err, data)` callbacks',
    },
    messages: {
      preferAwait: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Callback instead of async/await',
        description:
          'This Node-style callback splits error handling from the call and nests with every step',
        severity: 'LOW',
        fix: 'Return a promise (`util.promisify`) and use `async`/`await` with `try`/`catch`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/prefer-await-to-callbacks.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          callbackNames: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_CALLBACK_NAMES,
            description:
              'Names of a Node-style callback, matched exactly. Replaces the default.',
          },
          errorNames: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_ERROR_NAMES,
            description:
              'Names of the first parameter of a Node-style callback, matched exactly. Replaces the default.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let callbackNames: string[];
    let errorNames: string[];
    const checkLastParam = (
      fn:
        | TSESTree.FunctionDeclaration
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
    ) => {
      const last = fn.params[fn.params.length - 1];
      if (
        last?.type === AST_NODE_TYPES.Identifier &&
        callbackNames.includes(last.name)
      )
        context.report({ node: last, messageId: 'preferAwait' });
    };
    return {
      before() {
        const options = context.options[0];
        callbackNames = options?.callbackNames ?? DEFAULT_CALLBACK_NAMES;
        errorNames = options?.errorNames ?? DEFAULT_ERROR_NAMES;
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type === AST_NODE_TYPES.Identifier &&
          callbackNames.includes(node.callee.name)
        ) {
          context.report({ node, messageId: 'preferAwait' });
          return;
        }
        const arg = node.arguments[node.arguments.length - 1];
        if (
          (arg?.type !== AST_NODE_TYPES.FunctionExpression &&
            arg?.type !== AST_NODE_TYPES.ArrowFunctionExpression) ||
          (node.callee.type === AST_NODE_TYPES.MemberExpression &&
            NOT_CALLBACK_HOSTS.has(propertyName(node.callee) ?? '')) ||
          isArrayHelper(node)
        )
          return;
        const first = arg.params[0];
        if (
          first?.type !== AST_NODE_TYPES.Identifier ||
          !errorNames.includes(first.name)
        )
          return;
        for (let n: TSESTree.Node | undefined = node.parent; n; n = n.parent)
          if (
            n.type === AST_NODE_TYPES.AwaitExpression ||
            n.type === AST_NODE_TYPES.YieldExpression
          )
            return;
        context.report({ node: arg, messageId: 'preferAwait' });
      },
      FunctionDeclaration: checkLastParam,
      FunctionExpression: checkLastParam,
      ArrowFunctionExpression: checkLastParam,
    };
  },
});
