/** Reports `toThrow` on a value that cannot be called, or on an async callback it cannot observe. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import {
  bindingOf,
  chainOf,
  docsUrl,
  enclosingFunction,
  expectationOf,
  isFunction,
  message,
} from '../utils/test-ast';

type MessageIds = 'nonCallable' | 'asyncCallback' | 'wrap' | 'rejects';
const NAME = 'no-unthrowable-exception-assertion';
const MATCHERS = new Set(['toThrow', 'toThrowError']);
const MODULES = new Set(['@jest/globals', 'vitest', 'bun:test']);

export const noUnthrowableExceptionAssertion = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: docsUrl(NAME),
      description:
        'Disallow synchronous exception assertions that cannot see the exception',
    },
    messages: {
      nonCallable: message(
        NAME,
        'Not a function',
        '{{matcher}} can only catch what a function throws when called, and this value is not callable',
        'Wrap the code in a function',
      ),
      asyncCallback: message(
        NAME,
        'Async callback',
        'An async function rejects instead of throwing, so this assertion never sees it',
        'Use await expect(promise).rejects',
      ),
      wrap: 'Wrap it in a function',
      rejects: 'Assert on the rejection',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    function assertionOf(node: TSESTree.CallExpression) {
      const found = expectationOf(context.sourceCode, node);
      if (
        !found?.actual ||
        !MATCHERS.has(found.matcher) ||
        !found.chain.every((n) => n === 'not')
      )
        return null;
      const root = chainOf(node.callee)?.root;
      const module = root && bindingOf(context.sourceCode, root).module;
      return module && MODULES.has(module) ? found : null;
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const found = assertionOf(node);
        if (!found) return;
        const actual = found.actual as TSESTree.Node;
        const { sourceCode } = context;
        if (isFunction(actual) && actual.async && !actual.generator) {
          const test = enclosingFunction(node);
          const fixable =
            test?.async &&
            node.parent.type === AST_NODE_TYPES.ExpressionStatement &&
            test.params.length === 0;
          context.report({
            node: actual,
            messageId: 'asyncCallback',
            suggest: fixable
              ? [
                  {
                    messageId: 'rejects',
                    fix: (fixer) => [
                      fixer.insertTextBefore(found.expectCall, 'await '),
                      fixer.replaceText(
                        actual,
                        `(${sourceCode.getText(actual)})()`,
                      ),
                      fixer.insertTextBefore(
                        (node.callee as TSESTree.MemberExpression).property,
                        'rejects.',
                      ),
                    ],
                  },
                ]
              : null,
          });
          return;
        }
        const services = sourceCode.parserServices;
        if (!services?.program) return;
        const { TypeFlags } =
          require('typescript') as typeof import('typescript');
        const unknowable =
          TypeFlags.Any |
          TypeFlags.Unknown |
          TypeFlags.TypeParameter |
          TypeFlags.IndexedAccess |
          TypeFlags.Conditional |
          TypeFlags.Substitution;
        const type = services.getTypeAtLocation!(actual);
        const members = type.isUnion() ? type.types : [type];
        if (
          !members.every(
            (t) =>
              !(t.flags & unknowable) && t.getCallSignatures().length === 0,
          )
        )
          return;
        const wrappable =
          (actual.type === AST_NODE_TYPES.CallExpression ||
            actual.type === AST_NODE_TYPES.NewExpression) &&
          !members.some((t) => t.getProperty('then'));
        context.report({
          node: actual,
          messageId: 'nonCallable',
          data: { matcher: found.matcher },
          suggest: wrappable
            ? [
                {
                  messageId: 'wrap',
                  fix: (fixer) =>
                    fixer.replaceText(
                      actual,
                      `() => ${sourceCode.getText(actual)}`,
                    ),
                },
              ]
            : null,
        });
      },
    };
  },
});
