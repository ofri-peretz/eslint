import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'staticOnly';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-static-only-class.md';

export const noStaticOnlyClass = createRule<RuleOptions, MessageIds>({
  name: 'no-static-only-class',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'A class with only static members is an object instead',
    },
    messages: {
      staticOnly: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Class with only static members',
        description: 'Class with only static members',
        severity: 'LOW',
        fix: 'Use a plain object or module functions',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (
      node: TSESTree.ClassDeclaration | TSESTree.ClassExpression,
    ) => {
      const { body } = node.body;
      if (node.superClass || node.decorators?.length || !body.length) return;
      const plain = body.every(
        (member) =>
          (member.type === 'MethodDefinition' ||
            member.type === 'PropertyDefinition') &&
          member.static &&
          !member.accessibility &&
          !member.decorators?.length &&
          member.key.type !== 'PrivateIdentifier' &&
          !(member.type === 'PropertyDefinition' && member.readonly),
      );
      if (plain) context.report({ node, messageId: 'staticOnly' });
    };
    return { ClassDeclaration: check, ClassExpression: check };
  },
});
