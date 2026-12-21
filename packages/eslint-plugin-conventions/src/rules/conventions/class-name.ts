import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'badName';
type RuleOptions = [{ format?: string }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/class-name.md';
const DEFAULT_FORMAT = '^[A-Z][a-zA-Z0-9]*$';

export const className = createRule<RuleOptions, MessageIds>({
  name: 'class-name',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Class, interface and class-expression names match a configurable pattern (PascalCase by default)',
    },
    messages: {
      badName: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Class name does not match the naming convention',
        description: '`{{name}}` does not match `{{format}}`',
        severity: 'LOW',
        fix: 'Rename it to match the pattern',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { format: { type: 'string' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let format = DEFAULT_FORMAT;
    let re = new RegExp(DEFAULT_FORMAT);
    const check = (id: TSESTree.Identifier | null) => {
      if (id && !re.test(id.name))
        context.report({
          node: id,
          messageId: 'badName',
          data: { name: id.name, format },
        });
    };
    return {
      before() {
        format = context.options[0]?.format ?? DEFAULT_FORMAT;
        try {
          re = new RegExp(format);
        } catch (e) {
          throw new Error(
            `conventions/class-name: invalid "format" regex ${JSON.stringify(format)}: ${(e as Error).message}`,
          );
        }
      },
      ClassDeclaration: (n: TSESTree.ClassDeclaration) => check(n.id),
      ClassExpression: (n: TSESTree.ClassExpression) => check(n.id),
      TSInterfaceDeclaration: (n: TSESTree.TSInterfaceDeclaration) =>
        check(n.id),
    };
  },
});
