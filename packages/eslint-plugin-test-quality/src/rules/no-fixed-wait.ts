/** Reports `cy.wait(5000)` and `page.waitForTimeout()`: a guess about timing that is flaky and slow. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { chainOf, docsUrl, message, resolveValue } from '../utils/test-ast';

type MessageIds = 'fixedWait';
const NAME = 'no-fixed-wait';

export const noFixedWait = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow fixed-duration waits in UI tests',
    },
    messages: {
      fixedWait: message(
        NAME,
        'Fixed wait',
        'A fixed delay is too short on a slow run and wasted time on a fast one',
        'Wait for an observable condition: an element, a response or a URL',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const isPage = (node: TSESTree.Expression): boolean =>
      (node.type === AST_NODE_TYPES.Identifier && node.name === 'page') ||
      (node.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(node) === 'page');
    const isNumber = (node: TSESTree.Node): boolean => {
      const value = resolveValue(context.sourceCode, node);
      const inner =
        value.type === AST_NODE_TYPES.UnaryExpression ? value.argument : value;
      return (
        inner.type === AST_NODE_TYPES.Literal && Number.isFinite(inner.value)
      );
    };
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee);
        const [first] = node.arguments;
        const fixed =
          (method === 'wait' &&
            chainOf(callee.object)?.root.name === 'cy' &&
            !!first &&
            isNumber(first)) ||
          (method === 'waitForTimeout' && isPage(callee.object));
        if (fixed)
          context.report({ node: callee.property, messageId: 'fixedWait' });
      },
    };
  },
});
