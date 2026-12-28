import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'typeof';
type RuleOptions = [{ checkGlobalVariables?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-typeof-undefined.md';

export const noTypeofUndefined = createRule<RuleOptions, MessageIds>({
  name: 'no-typeof-undefined',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'undefined is compared directly, not through typeof',
    },
    messages: {
      typeof: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'typeof compared with "undefined"',
        description: 'typeof compared with "undefined"',
        severity: 'LOW',
        fix: 'Compare the value with `undefined`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { checkGlobalVariables: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const declared = (node: TSESTree.Identifier) => {
      let scope: TSESLint.Scope.Scope | null =
        context.sourceCode.getScope(node);
      for (; scope; scope = scope.upper) {
        const variable = scope.set.get(node.name);
        if (variable) return variable.defs.length > 0;
      }
      return false;
    };
    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        const { left, right, operator } = node;
        if (!/^[!=]==?$/.test(operator)) return;
        if (left.type !== 'UnaryExpression' || left.operator !== 'typeof')
          return;
        if (right.type !== 'Literal' || right.value !== 'undefined') return;
        // `typeof` is the only safe test for a name that may not exist.
        if (
          left.argument.type === 'Identifier' &&
          !context.options[0]?.checkGlobalVariables &&
          !declared(left.argument)
        )
          return;
        context.report({ node, messageId: 'typeof' });
      },
    };
  },
});
