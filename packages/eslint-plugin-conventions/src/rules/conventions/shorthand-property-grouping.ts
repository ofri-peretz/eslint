import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'ungrouped';
type RuleOptions = [{ location?: 'start' | 'end' | 'either' }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/shorthand-property-grouping.md';

export const shorthandPropertyGrouping = createRule<RuleOptions, MessageIds>({
  name: 'shorthand-property-grouping',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Shorthand properties are grouped at the start or the end of an object literal',
    },
    messages: {
      ungrouped: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Shorthand properties are scattered',
        description: 'Shorthand properties sit between longhand ones',
        severity: 'LOW',
        fix: 'Group the shorthand properties {{where}} of the object',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          location: { type: 'string', enum: ['start', 'end', 'either'] },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ObjectExpression(node: TSESTree.ObjectExpression) {
        const where = context.options[0]?.location ?? 'either';
        // S = shorthand, N = anything else. A spread cannot be moved past (it
        // decides which value wins), so each run between spreads is its own group.
        const runs = node.properties
          .map((p) => (p.type !== 'Property' ? ' ' : p.shorthand ? 'S' : 'N'))
          .join('')
          .split(' ');
        const fits = (run: string) =>
          (where !== 'end' && /^S*N*$/.test(run)) ||
          (where !== 'start' && /^N*S*$/.test(run));
        const ok = runs.every(fits);
        if (!ok)
          context.report({
            node,
            messageId: 'ungrouped',
            data: {
              where:
                where === 'either' ? 'at the start or end' : `at the ${where}`,
            },
          });
      },
    };
  },
});
