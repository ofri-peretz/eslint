/** Reports `assert.equal(3, total)`: the expected value was passed as the actual one. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { docsUrl, expectationOf, message, testCallOf } from '../utils/test-ast';

type MessageIds = 'inverted' | 'swap';
const NAME = 'no-inverted-assertion-arguments';
const ASSERT_METHODS = new Set([
  'equal',
  'notEqual',
  'strictEqual',
  'notStrictEqual',
  'deepEqual',
  'notDeepEqual',
  'closeTo',
  'approximately',
]);
const FAIL_OWNERS = new Set(['assert', 'expect', 'should']);

export const noInvertedAssertionArguments = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: docsUrl(NAME),
      description:
        'Disallow passing the expected value where the actual value goes',
    },
    messages: {
      inverted: message(
        NAME,
        'Inverted assertion arguments',
        'The literal is in the "actual" position, so a failure message reports the two values backwards',
        'Swap them: {{format}}',
      ),
      swap: 'Swap the two arguments',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    let depth = 0;
    const isTest = (node: TSESTree.CallExpression): boolean =>
      testCallOf(context.sourceCode, node)?.kind === 'test';

    /** The two compared nodes and the call shape, in (actual, expected) order. */
    function comparison(node: TSESTree.CallExpression) {
      const { callee } = node;
      if (callee.type !== AST_NODE_TYPES.MemberExpression) return null;
      const method = propertyName(callee);
      if (method === null) return null;
      const object =
        callee.object.type === AST_NODE_TYPES.Identifier
          ? callee.object.name
          : null;
      const [actual, expected] = node.arguments;
      if (
        expected &&
        ((object === 'assert' && ASSERT_METHODS.has(method)) ||
          (method === 'fail' && FAIL_OWNERS.has(object ?? '')))
      )
        return [
          actual,
          expected,
          `${object}.${method}(actual, expected)`,
        ] as const;
      if (!['equal', 'eql', 'closeTo'].includes(method)) return null;
      const expectation = expectationOf(context.sourceCode, node);
      return expectation?.actual && actual
        ? ([
            expectation.actual,
            actual,
            `expect(actual).to.${method}(expected)`,
          ] as const)
        : null;
    }

    return {
      Program() {
        depth = 0;
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (isTest(node)) {
          depth++;
          return;
        }
        const found = depth > 0 ? comparison(node) : null;
        if (!found) return;
        const [actual, expected, format] = found;
        if (
          actual.type !== AST_NODE_TYPES.Literal ||
          expected.type === AST_NODE_TYPES.Literal
        )
          return;
        const { sourceCode } = context;
        context.report({
          node: expected,
          messageId: 'inverted',
          data: { format },
          suggest: [
            {
              messageId: 'swap',
              fix: (fixer) => [
                fixer.replaceText(actual, sourceCode.getText(expected)),
                fixer.replaceText(expected, sourceCode.getText(actual)),
              ],
            },
          ],
        });
      },
      'CallExpression:exit'(node: TSESTree.CallExpression) {
        if (isTest(node)) depth--;
      },
    };
  },
});
