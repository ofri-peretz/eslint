/** Reports an `async` test or hook that also takes `done`: the runner gets two completion signals. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import { docsUrl, importsAny, message, testCallOf } from '../utils/test-ast';

type MessageIds = 'mixed';
const NAME = 'no-async-test-with-done';
const MODIFIERS = new Set(['only', 'skip', 'concurrent', 'failing']);
const CONTEXT_RUNNERS = new Set([
  'vitest',
  '@playwright/test',
  'node:test',
  'cypress',
]);

export const noAsyncTestWithDone = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description:
        'Disallow mixing async functions and done callbacks in tests',
    },
    messages: {
      mixed: message(
        NAME,
        'Two completion styles',
        'This callback is async and also takes a completion callback',
        'Drop the done parameter, or make the callback synchronous',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        const call = testCallOf(sourceCode, node);
        const callback = call?.callback;
        if (!call || call.kind === 'suite' || !callback?.async) return;
        const [first] = callback.params;
        if (first?.type !== AST_NODE_TYPES.Identifier) return;
        // Vitest, Playwright and node:test pass a context object here instead.
        if (importsAny(sourceCode.ast, CONTEXT_RUNNERS)) return;
        if (!call.modifiers.every((m) => MODIFIERS.has(m))) return;
        const token = sourceCode.getFirstToken(callback) as TSESTree.Token;
        context.report({ loc: token.loc, messageId: 'mixed' });
      },
    };
  },
});
