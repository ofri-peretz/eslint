/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-callback-in-promise
 * Mixing Node-style callbacks into a promise chain makes errors flow two ways:
 * a throw inside the callback you invoked becomes a rejection, which the same
 * `.catch()` may then call the callback with a second time. Reported: a
 * `.then()` / `.catch()` handed a bare `callback`, `cb`, `next` or `done`, and
 * a call to one of those names inside a `.then()` / `.catch()` callback.
 * Calls deferred through `setTimeout`, `setImmediate`, `requestAnimationFrame`
 * or `nextTick` are left alone, since they run outside the chain.
 *
 * Also left alone: `next` in a `.catch()` handler when `next` is a parameter of
 * an enclosing function — the Express middleware idiom `.catch(next)` /
 * `.catch((err) => next(err))`, where forwarding the error is the contract.
 * `.then()` handlers and every other callback name still report.
 *
 * Test files are skipped (`ignoreTestFiles`, default true): handing `done` to a
 * chain (`.then(() => done()).catch(done)`) is how Mocha and tape tests end.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isTestFilePath,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'callbackInPromise';
type RuleOptions = [
  {
    ignoreTestFiles?: boolean;
    callbackNames?: string[];
    middlewareNextNames?: string[];
  }?,
];

/** A callback is named by the project: `callbackNames` replaces this list. */
const DEFAULT_CALLBACK_NAMES = ['callback', 'cb', 'next', 'done'];
/** The ones a middleware may forward an error to: `middlewareNextNames` replaces it. */
const DEFAULT_NEXT_NAMES = ['next'];
const DEFERRED = new Set([
  'setImmediate',
  'setTimeout',
  'requestAnimationFrame',
  'nextTick',
]);

const isFn = (n: TSESTree.Node): boolean =>
  n.type === AST_NODE_TYPES.FunctionExpression ||
  n.type === AST_NODE_TYPES.ArrowFunctionExpression;

/** Name a call is made through: `a.then()` -> then, `f()` -> f. */
const calleeName = (call: TSESTree.Node | undefined): string | null => {
  if (call?.type !== AST_NODE_TYPES.CallExpression) return null;
  const callee = call.callee;
  if (callee.type === AST_NODE_TYPES.Identifier) return callee.name;
  return callee.type === AST_NODE_TYPES.MemberExpression
    ? propertyName(callee)
    : null;
};

/** `name` is a plain parameter of a function enclosing `node` (a middleware's `next`). */
const isEnclosingParam = (node: TSESTree.Node, name: string): boolean => {
  for (let n: TSESTree.Node | undefined = node.parent; n; n = n.parent) {
    if (
      (isFn(n) || n.type === AST_NODE_TYPES.FunctionDeclaration) &&
      (n as TSESTree.FunctionExpression).params.some(
        (p) => p.type === AST_NODE_TYPES.Identifier && p.name === name,
      )
    )
      return true;
  }
  return false;
};

export const noCallbackInPromise = createRule<RuleOptions, MessageIds>({
  name: 'no-callback-in-promise',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-callback-in-promise.md',
      description:
        'Disallow calling a Node-style `callback`, `cb`, `next` or `done` from inside a promise chain',
    },
    messages: {
      callbackInPromise: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Callback inside a promise',
        description:
          'A Node-style callback is mixed into a promise chain, so a throw in the callback is caught by the same chain and the callback runs twice',
        severity: 'MEDIUM',
        fix: 'Return the promise to the caller, or wrap the function with `util.callbackify()`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-callback-in-promise.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignoreTestFiles: {
            type: 'boolean',
            default: true,
            description: 'Skip test files.',
          },
          middlewareNextNames: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_NEXT_NAMES,
            description:
              'Callback names a middleware may forward an error to with `.catch(next)`, matched exactly. Replaces the default.',
          },
          callbackNames: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_CALLBACK_NAMES,
            description:
              'Names of a Node-style callback, matched exactly. Replaces the default.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ ignoreTestFiles: true }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let callbackNames: string[];
    let nextNames: string[];
    const report = (node: TSESTree.Node) => {
      // Read per report, not in createOnce: options and filename are per file.
      if (
        (context.options[0]?.ignoreTestFiles ?? true) &&
        isTestFilePath(context.filename)
      )
        return;
      context.report({ node, messageId: 'callbackInPromise' });
    };

    return {
      before() {
        callbackNames =
          context.options[0]?.callbackNames ?? DEFAULT_CALLBACK_NAMES;
        nextNames =
          context.options[0]?.middlewareNextNames ?? DEFAULT_NEXT_NAMES;
      },
      CallExpression(node: TSESTree.CallExpression) {
        const name = calleeName(node);
        if (name === 'then' || name === 'catch') {
          // `p.then(cb)`: the callback itself is the handler.
          const [first] = node.arguments;
          if (
            node.callee.type === AST_NODE_TYPES.MemberExpression &&
            first?.type === AST_NODE_TYPES.Identifier &&
            callbackNames.includes(first.name) &&
            !(
              name === 'catch' &&
              nextNames.includes(first.name) &&
              isEnclosingParam(first, first.name)
            )
          )
            report(first);
          return;
        }
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          !callbackNames.includes(node.callee.name)
        )
          return;
        const isMiddlewareNext =
          nextNames.includes(node.callee.name) &&
          isEnclosingParam(node, node.callee.name);
        let inChain = false;
        for (let n: TSESTree.Node | undefined = node.parent; n; n = n.parent) {
          if (!isFn(n)) continue;
          const through = calleeName(n.parent);
          if (through !== null && DEFERRED.has(through)) return;
          if (
            (through === 'then' || through === 'catch') &&
            (n.parent as TSESTree.CallExpression).callee.type ===
              AST_NODE_TYPES.MemberExpression &&
            !(through === 'catch' && isMiddlewareNext)
          )
            inChain = true;
        }
        if (inChain) report(node);
      },
    };
  },
});
