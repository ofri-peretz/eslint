/** Reports a lifecycle hook written between or below the tests it applies to. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import { docsUrl, message, testCallOf } from '../utils/test-ast';

type MessageIds = 'moveBeforeHook' | 'moveAfterHook' | 'groupAfterHook';
const NAME = 'require-hooks-before-test-cases';

export const requireHooksBeforeTestCases = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: docsUrl(NAME),
      description:
        'Require lifecycle hooks before the test cases of their suite',
    },
    messages: {
      moveBeforeHook: message(
        NAME,
        'Hook after a test case',
        'This setup hook reads as if it ran at this point, but it runs for every test of the suite',
        'Move it above the test cases',
      ),
      moveAfterHook: message(
        NAME,
        'Hook between test cases',
        'This teardown hook sits in the middle of the tests',
        'Move it above or below the test cases',
      ),
      groupAfterHook: message(
        NAME,
        'Split teardown hooks',
        'Teardown hooks of this suite are both above and below the tests',
        'Group them in one place',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        const suite = testCallOf(sourceCode, node);
        const body = suite?.callback?.body;
        if (
          suite?.kind !== 'suite' ||
          body?.type !== AST_NODE_TYPES.BlockStatement
        )
          return;
        const calls = body.body.map((statement) =>
          statement.type === AST_NODE_TYPES.ExpressionStatement &&
          statement.expression.type === AST_NODE_TYPES.CallExpression
            ? testCallOf(sourceCode, statement.expression)
            : null,
        );
        const isCase = (c: (typeof calls)[number]): boolean =>
          c?.kind === 'test' || c?.kind === 'suite';
        const first = calls.findIndex(isCase);
        if (first === -1) return;
        const last = calls.findLastIndex(isCase);
        const top: TSESTree.Node[] = [];
        const bottom: TSESTree.Node[] = [];
        const report = (hook: TSESTree.Node, messageId: MessageIds): void =>
          context.report({ node: hook, messageId });
        calls.forEach((call, index) => {
          if (call?.kind !== 'hook') return;
          const after = call.name.startsWith('after');
          if (index < first) {
            if (after) top.push(call.root);
          } else if (index > last && after) bottom.push(call.root);
          else report(call.root, after ? 'moveAfterHook' : 'moveBeforeHook');
        });
        if (top.length === 0 || bottom.length === 0) return;
        for (const hook of top.length < bottom.length ? top : bottom)
          report(hook, 'groupAfterHook');
      },
    };
  },
});
