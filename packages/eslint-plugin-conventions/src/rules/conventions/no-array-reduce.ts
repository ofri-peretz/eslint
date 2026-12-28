import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';

type MessageIds = 'reduce';
type RuleOptions = [{ allowSimpleOperations?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-array-reduce.md';

export const noArrayReduce = createRule<RuleOptions, MessageIds>({
  name: 'no-array-reduce',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: { url: DOCS, description: 'reduce() is replaced by a loop' },
    messages: {
      reduce: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Array reduce()',
        description: 'Array reduce()',
        severity: 'LOW',
        fix: 'Use a `for\u2026of` loop',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { allowSimpleOperations: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const simple = (callback: TSESTree.Node) =>
      callback.type === 'ArrowFunctionExpression' &&
      callback.body.type === 'BinaryExpression';
    return {
      CallExpression(node: TSESTree.CallExpression) {
        let { callee } = node;
        let args = node.arguments;
        if (callee.type !== 'MemberExpression') return;
        let method = keyName(callee.computed, callee.property);
        // `[].reduce.call(list, fn)` is the same operation.
        if (
          (method === 'call' || method === 'apply') &&
          callee.object.type === 'MemberExpression'
        ) {
          callee = callee.object;
          method = keyName(callee.computed, callee.property);
          args = args.slice(1);
        }
        if (method !== 'reduce' && method !== 'reduceRight') return;
        const [callback] = args;
        if (!callback || callback.type === 'Literal' || args.length > 2) return;
        if (
          (context.options[0]?.allowSimpleOperations ?? true) &&
          simple(callback)
        )
          return;
        context.report({ node: callee.property, messageId: 'reduce' });
      },
    };
  },
});
