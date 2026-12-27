import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'prefix';
type RuleOptions = [{ disallowedPrefixes?: string[] }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-keyword-prefix.md';

export const noKeywordPrefix = createRule<RuleOptions, MessageIds>({
  name: 'no-keyword-prefix',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: { url: DOCS, description: 'Names are not prefixed with a keyword' },
    messages: {
      prefix: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Name prefixed with a keyword',
        description: 'Name prefixed with a keyword',
        severity: 'LOW',
        fix: 'Drop the `{{keyword}}` prefix from `{{name}}`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          disallowedPrefixes: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node | null | undefined) => {
      if (node?.type !== 'Identifier') return;
      const { name } = node;
      const list = context.options[0]?.disallowedPrefixes ?? ['new', 'class'];
      const keyword = list.find(
        (prefix) =>
          name.startsWith(prefix) && /^[A-Z_]/.test(name.slice(prefix.length)),
      );
      // `className` is the DOM's own spelling.
      if (!keyword || name === 'className') return;
      context.report({ node, messageId: 'prefix', data: { name, keyword } });
    };
    const fn = (node: TSESTree.FunctionLike) => {
      if ('id' in node) check(node.id);
      node.params.forEach(check);
    };
    return {
      VariableDeclarator: (node: TSESTree.VariableDeclarator) => check(node.id),
      ClassDeclaration: (node: TSESTree.ClassDeclaration) => check(node.id),
      FunctionDeclaration: fn,
      FunctionExpression: fn,
      ArrowFunctionExpression: fn,
    };
  },
});
