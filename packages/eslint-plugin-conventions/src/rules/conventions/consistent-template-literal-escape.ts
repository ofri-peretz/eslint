import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'escape';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-template-literal-escape.md';

// `$\\{` or `\\$\\{`, not itself preceded by an escaping backslash.
const WRONG = /(?<=(?:^|[^\\])(?:\\\\)*)\\?\$\\\{/g;

export const consistentTemplateLiteralEscape = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'consistent-template-literal-escape',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description: 'A literal ${ in a template is escaped as \\\\${',
    },
    messages: {
      escape: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Inconsistent escape of ${ in a template literal',
        description: 'Inconsistent escape of ${ in a template literal',
        severity: 'LOW',
        fix: 'Escape the dollar sign: \\\\${',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      TemplateElement(node: TSESTree.TemplateElement) {
        const template = node.parent as TSESTree.TemplateLiteral;
        // A tag reads the raw text, so the two spellings differ there.
        if (template.parent.type === 'TaggedTemplateExpression') return;
        const { raw } = node.value;
        const fixed = raw.replace(WRONG, () => '\\${');
        if (fixed === raw) return;
        const start = node.range[0] + 1;
        context.report({
          node,
          messageId: 'escape',
          fix: (fixer) =>
            fixer.replaceTextRange([start, start + raw.length], fixed),
        });
      },
    };
  },
});
