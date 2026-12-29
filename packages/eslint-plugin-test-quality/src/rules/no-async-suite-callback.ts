/** Reports an `async` describe callback: tests declared after an `await` are silently never registered. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import {
  children,
  docsUrl,
  importsAny,
  isFunction,
  localFunction,
  message,
  some,
  testCallOf,
  type FunctionNode,
} from '../utils/test-ast';

type MessageIds = 'removeAsync' | 'dropped' | 'helper' | 'remove';
const NAME = 'no-async-suite-callback';
const AWAITING = new Set([
  'vitest',
  'node:test',
  '@playwright/test',
  'bun:test',
]);

export const noAsyncSuiteCallback = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow async suite callbacks',
    },
    messages: {
      removeAsync: message(
        NAME,
        'Async suite callback',
        'Suite callbacks are not awaited',
        'Remove the async keyword',
      ),
      dropped: message(
        NAME,
        'Await in a suite callback',
        'Tests declared after this await are silently never run',
        'Move the setup into a hook or a test',
      ),
      helper: message(
        NAME,
        'Async helper in a suite',
        'This async helper declares tests after an await, so they are never run',
        'Make the helper synchronous and do async setup in a hook',
      ),
      remove: 'Remove "async"',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const firstAwait = (fn: FunctionNode): TSESTree.Node | null => {
      let found: TSESTree.Node | null = null;
      const walk = (node: TSESTree.Node): void => {
        if (found || isFunction(node)) return;
        if (
          node.type === AST_NODE_TYPES.AwaitExpression ||
          (node.type === AST_NODE_TYPES.ForOfStatement && node.await)
        ) {
          found = node;
          return;
        }
        children(context.sourceCode, node).forEach(walk);
      };
      walk(fn.body);
      return found;
    };
    const dropsTests = (fn: FunctionNode): boolean => {
      const stop = fn.async ? firstAwait(fn) : null;
      return (
        !!stop &&
        some(context.sourceCode, fn.body, (node) => {
          if (
            node.type !== AST_NODE_TYPES.CallExpression ||
            node.range[0] < stop.range[1]
          )
            return false;
          const call = testCallOf(context.sourceCode, node);
          return !!call && call.kind !== 'hook';
        })
      );
    };

    /** Statement-level calls to a local helper that loses its tests. */
    function checkHelpers(
      body: TSESTree.Node,
      reported: TSESTree.Node | null,
    ): void {
      const walk = (node: TSESTree.Node): void => {
        // After a reported await every later statement is already lost.
        if (isFunction(node) || (reported && node.range[0] > reported.range[0]))
          return;
        if (node.type === AST_NODE_TYPES.ExpressionStatement) {
          // An awaited call is the reported await, or comes after it.
          const { expression } = node;
          if (expression.type !== AST_NODE_TYPES.CallExpression) return;
          const helper = localFunction(context.sourceCode, expression.callee);
          if (helper && dropsTests(helper))
            context.report({ node: expression, messageId: 'helper' });
          return;
        }
        children(context.sourceCode, node).forEach(walk);
      };
      walk(body);
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        // Vitest, node:test and Playwright handle this differently.
        if (importsAny(sourceCode.ast, AWAITING)) return;
        const call = testCallOf(sourceCode, node);
        if (
          call?.kind !== 'suite' ||
          call.name.startsWith('x') ||
          !call.modifiers.every((m) => m === 'only' || m === 'each')
        )
          return;
        const reference = node.arguments.find(
          (a) => a.type === AST_NODE_TYPES.Identifier,
        );
        const callback =
          call.callback ??
          (reference ? localFunction(sourceCode, reference) : null);
        if (!callback) return;
        const stop = callback.async ? firstAwait(callback) : null;
        let reported: TSESTree.Node | null = null;
        if (callback.async && !stop) {
          const token = sourceCode.getFirstToken(callback) as TSESTree.Token;
          const next = sourceCode.getTokenAfter(token) as TSESTree.Token;
          context.report({
            loc: token.loc,
            messageId: 'removeAsync',
            suggest: call.callback
              ? [
                  {
                    messageId: 'remove',
                    fix: (fixer) =>
                      fixer.removeRange([token.range[0], next.range[0]]),
                  },
                ]
              : null,
          });
        } else if (stop) {
          const awaited =
            stop.type === AST_NODE_TYPES.AwaitExpression &&
            stop.argument.type === AST_NODE_TYPES.CallExpression
              ? localFunction(sourceCode, stop.argument.callee)
              : null;
          reported = stop;
          if (awaited && dropsTests(awaited))
            context.report({
              node: (stop as TSESTree.AwaitExpression).argument,
              messageId: 'helper',
            });
          else context.report({ node: stop, messageId: 'dropped' });
        }
        checkHelpers(callback.body, reported);
      },
    };
  },
});
