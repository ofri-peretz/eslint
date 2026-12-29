/** Reports `jest.retryTimes()` and mocha's `this.retries()`: a retry hides a flaky test. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { bindingOf, docsUrl, message, testCallOf } from '../utils/test-ast';

type MessageIds = 'retries';
const NAME = 'no-test-retries';

export const noTestRetries = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow configuring retries for flaky tests',
    },
    messages: {
      retries: message(
        NAME,
        'Test retries',
        'Retrying until it passes hides a race or a real defect',
        'Fix the cause of the flakiness, or delete the test',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee);
        const { object } = callee;
        if (
          method === 'retryTimes' &&
          object.type === AST_NODE_TYPES.Identifier
        ) {
          const binding = bindingOf(context.sourceCode, object);
          if (!binding.local && binding.imported === 'jest')
            context.report({ node, messageId: 'retries' });
          return;
        }
        if (
          method !== 'retries' ||
          object.type !== AST_NODE_TYPES.ThisExpression
        )
          return;
        for (
          let current: TSESTree.Node | undefined = node.parent;
          current;
          current = current.parent
        )
          if (
            current.type === AST_NODE_TYPES.CallExpression &&
            testCallOf(context.sourceCode, current)?.kind === 'suite'
          ) {
            context.report({ node, messageId: 'retries' });
            return;
          }
      },
    };
  },
});
