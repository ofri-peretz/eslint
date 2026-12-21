import type { TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'global';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/declarations-in-global-scope.md';

export const declarationsInGlobalScope = createRule<RuleOptions, MessageIds>({
  name: 'declarations-in-global-scope',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'A script does not declare `var` or functions in the global scope',
    },
    messages: {
      global: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Declaration in the global scope',
        description:
          '`{{name}}` becomes a property of the global object and can collide with any other script',
        severity: 'MEDIUM',
        fix: 'Wrap it in a function or an ES module',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      Program(program) {
        const scope = context.sourceCode.getScope(program);
        // A module has its own top-level scope, so the global scope holds nothing to report.
        for (const v of scope.variables)
          for (const d of v.defs)
            if (
              d.type === 'FunctionName' ||
              (d.type === 'Variable' && d.parent.kind === 'var')
            )
              context.report({
                node: d.name,
                messageId: 'global',
                data: { name: v.name },
              });
      },
    };
  },
});
