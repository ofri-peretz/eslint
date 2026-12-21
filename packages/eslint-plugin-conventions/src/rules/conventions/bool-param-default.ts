import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'needsDefault';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/bool-param-default.md';

export const boolParamDefault = createRule<RuleOptions, MessageIds>({
  name: 'bool-param-default',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'An optional boolean parameter gets a default value instead of a bare `?`',
    },
    messages: {
      needsDefault: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Optional boolean parameter has no default',
        description:
          '`{{name}}?: boolean` is three-valued: true, false and undefined',
        severity: 'LOW',
        fix: 'Write `{{name}}: boolean = false` (or `true`)',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const fn = (n: TSESTree.FunctionLike) => {
      for (const p of n.params)
        if (
          p.type === 'Identifier' &&
          p.optional &&
          p.typeAnnotation?.typeAnnotation.type === 'TSBooleanKeyword'
        )
          context.report({
            node: p,
            messageId: 'needsDefault',
            data: { name: p.name },
          });
    };
    return {
      FunctionDeclaration: fn,
      FunctionExpression: fn,
      ArrowFunctionExpression: fn,
    };
  },
});
