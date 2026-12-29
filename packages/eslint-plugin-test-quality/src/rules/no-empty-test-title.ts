/** Reports a test or suite titled with an empty or blank string. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';
import { docsUrl, message, staticString, testCallOf } from '../utils/test-ast';

type MessageIds = 'emptyTitle';
const NAME = 'no-empty-test-title';

export const noEmptyTestTitle = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow empty test and suite titles',
    },
    messages: {
      emptyTitle: message(
        NAME,
        'Empty test title',
        'A blank title makes a failure report unreadable',
        'Describe the behaviour under test',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const call = testCallOf(context.sourceCode, node);
        if (!call?.callback || !call.title) return;
        if (staticString(call.title)?.trim() === '')
          context.report({ node: call.title, messageId: 'emptyTitle' });
      },
    };
  },
});
