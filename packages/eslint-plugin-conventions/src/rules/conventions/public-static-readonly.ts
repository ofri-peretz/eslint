import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'readonly';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/public-static-readonly.md';

export const publicStaticReadonly = createRule<RuleOptions, MessageIds>({
  name: 'public-static-readonly',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'A public static class field is `readonly`: it is shared by every caller',
    },
    messages: {
      readonly: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Public static field is mutable',
        description:
          'Any code can reassign `{{name}}` for all users of the class',
        severity: 'MEDIUM',
        fix: 'Add `readonly` to the field',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      PropertyDefinition(node: TSESTree.PropertyDefinition) {
        if (!node.static || node.readonly || node.declare) return;
        if (
          node.accessibility === 'private' ||
          node.accessibility === 'protected'
        )
          return;
        if (node.key.type === 'PrivateIdentifier') return;
        const name =
          keyName(node.computed, node.key) ??
          context.sourceCode.getText(node.key);
        context.report({ node, messageId: 'readonly', data: { name } });
      },
    };
  },
});
