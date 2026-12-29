/** Reports `${}` inside an inline snapshot: the runner cannot rewrite it and it hides what is expected. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import { docsUrl, expectationOf, message } from '../utils/test-ast';

type MessageIds = 'interpolation';
const NAME = 'no-interpolated-inline-snapshot';
const MATCHERS = new Set([
  'toMatchInlineSnapshot',
  'toThrowErrorMatchingInlineSnapshot',
]);

export const noInterpolatedInlineSnapshot = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow interpolation in inline snapshots',
    },
    messages: {
      interpolation: message(
        NAME,
        'Interpolated snapshot',
        // oxlint-disable-next-line no-template-curly-in-string -- the text or the comparison is meant literally
        'An inline snapshot with ${} is not the recorded output and cannot be updated by the runner',
        'Write the literal value, or use a property matcher',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const found = expectationOf(context.sourceCode, node);
        if (
          !found ||
          !MATCHERS.has(found.matcher) ||
          !found.chain.every(
            (n) => n === 'not' || n === 'resolves' || n === 'rejects',
          )
        )
          return;
        const snapshot = node.arguments.at(-1);
        if (
          snapshot?.type === AST_NODE_TYPES.TemplateLiteral &&
          snapshot.expressions.length > 0
        )
          context.report({ node: snapshot, messageId: 'interpolation' });
      },
    };
  },
});
