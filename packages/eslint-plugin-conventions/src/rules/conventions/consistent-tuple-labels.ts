import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unlabeled';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-tuple-labels.md';

export const consistentTupleLabels = createRule<RuleOptions, MessageIds>({
  name: 'consistent-tuple-labels',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Tuple elements are all labelled or all unlabelled',
    },
    messages: {
      unlabeled: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Unlabelled element in a labelled tuple',
        description: 'Unlabelled element in a labelled tuple',
        severity: 'LOW',
        fix: 'Label this element like the others',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const labeled = (node: TSESTree.TypeNode): boolean =>
      node.type === 'TSNamedTupleMember' ||
      (node.type === 'TSRestType' && labeled(node.typeAnnotation));

    return {
      TSTupleType(node: TSESTree.TSTupleType) {
        if (!node.elementTypes.some(labeled)) return;
        for (const element of node.elementTypes)
          if (!labeled(element))
            context.report({ node: element, messageId: 'unlabeled' });
      },
    };
  },
});
