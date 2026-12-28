import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'spaces';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/empty-brace-spaces.md';

export const emptyBraceSpaces = createRule<RuleOptions, MessageIds>({
  name: 'empty-brace-spaces',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'layout',
    fixable: 'whitespace',
    docs: {
      url: DOCS,
      description: 'Empty braces hold no whitespace',
    },
    messages: {
      spaces: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Whitespace between empty braces',
        description: 'Whitespace between empty braces',
        severity: 'LOW',
        fix: 'Write {}',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (
      node:
        | TSESTree.BlockStatement
        | TSESTree.ClassBody
        | TSESTree.StaticBlock
        | TSESTree.ObjectExpression,
    ) => {
      const members = 'body' in node ? node.body : node.properties;
      if (members.length > 0) return;
      const { sourceCode } = context;
      const tokens = sourceCode.getTokens(node);
      const open = tokens.find((token) => token.value === '{')!;
      const close = tokens[tokens.length - 1]!;
      const range: TSESTree.Range = [open.range[1], close.range[0]];
      // A comment inside is content, not whitespace.
      if (!/^\s+$/.test(sourceCode.text.slice(...range))) return;
      context.report({
        node,
        messageId: 'spaces',
        fix: (fixer) => fixer.removeRange(range),
      });
    };

    return {
      BlockStatement: check,
      ClassBody: check,
      StaticBlock: check,
      ObjectExpression: check,
    };
  },
});
