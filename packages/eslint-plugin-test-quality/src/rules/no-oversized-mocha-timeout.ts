/** Reports `this.timeout(n)` with n past the 32-bit timer limit, which silently disables the timeout. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
} from '@interlace/eslint-devkit';
import { docsUrl, message, resolveValue, testCallOf } from '../utils/test-ast';

type MessageIds = 'oversized';
const NAME = 'no-oversized-mocha-timeout';
const MAX_DELAY = 2_147_483_647;

export const noOversizedMochaTimeout = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow Mocha timeouts above the largest timer delay',
    },
    messages: {
      oversized: message(
        NAME,
        'Timeout silently disabled',
        'A delay above 2147483647 ms turns the timeout off',
        'Use this.timeout(0) to disable it on purpose, or a smaller value',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    let depth = 0;
    return {
      Program() {
        depth = 0;
      },
      CallExpression(node: TSESTree.CallExpression) {
        const { sourceCode } = context;
        if (testCallOf(sourceCode, node)) {
          depth++;
          return;
        }
        const { callee } = node;
        const [value] = node.arguments;
        if (
          depth === 0 ||
          !value ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.object.type !== AST_NODE_TYPES.ThisExpression ||
          propertyName(callee) !== 'timeout'
        )
          return;
        const resolved = resolveValue(sourceCode, value);
        if (
          resolved.type === AST_NODE_TYPES.Literal &&
          typeof resolved.value === 'number' &&
          resolved.value > MAX_DELAY
        )
          context.report({ node: value, messageId: 'oversized' });
      },
      'CallExpression:exit'(node: TSESTree.CallExpression) {
        if (testCallOf(context.sourceCode, node)) depth--;
      },
    };
  },
});
