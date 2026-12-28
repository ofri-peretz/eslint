import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';

type MessageIds = 'violation';
type RuleOptions = [{ order?: Group[] }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-class-member-order.md';

const GROUPS = [
  'static-field',
  'static-block',
  'static-method',
  'private-field',
  'public-field',
  'constructor',
  'private-method',
  'public-method',
] as const;
type Group = (typeof GROUPS)[number];

const FIELDS = new Set([
  'AccessorProperty',
  'PropertyDefinition',
  'TSAbstractAccessorProperty',
  'TSAbstractPropertyDefinition',
]);

export const consistentClassMemberOrder = createRule<RuleOptions, MessageIds>({
  name: 'consistent-class-member-order',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Class members are declared in one group order',
    },
    messages: {
      violation: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Class member out of order',
        description: '{{current}} comes after {{previous}}',
        severity: 'LOW',
        fix: 'Move {{current}} above {{previous}}',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          order: {
            type: 'array',
            items: { type: 'string', enum: [...GROUPS] },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const group = (member: TSESTree.ClassElement): Group | undefined => {
      if (member.type === 'StaticBlock') return 'static-block';
      if (member.type === 'TSIndexSignature') return undefined;
      const isPrivate =
        member.key.type === 'PrivateIdentifier' ||
        member.accessibility === 'private';
      const scope = member.static ? 'static' : isPrivate ? 'private' : 'public';
      if (FIELDS.has(member.type)) return `${scope}-field`;
      return (member as TSESTree.MethodDefinition).kind === 'constructor'
        ? 'constructor'
        : `${scope}-method`;
    };
    const describe = (member: TSESTree.ClassElement, label: string) => {
      const text = label.replace('-', ' ');
      if (!('key' in member) || label === 'constructor') return text;
      // Deliberate spelling: a `#private` name has no computed form, and every
      // other key goes through keyName, which resolves all four spellings.
      const name =
        member.key.type === 'PrivateIdentifier'
          ? `#${member.key.name}`
          : keyName(member.computed, member.key);
      return name === null ? text : `${text} \`${name}\``;
    };
    return {
      ClassBody(node: TSESTree.ClassBody) {
        const order: readonly string[] = context.options[0]?.order ?? GROUPS;
        let last: { rank: number; text: string } | undefined;
        let afterBlock = false;
        for (const member of node.body) {
          const label = group(member);
          afterBlock ||= label === 'static-block';
          const rank = label ? order.indexOf(label) : -1;
          if (!label || rank < 0) continue;
          // Such a field may read what the block set up, so it cannot move.
          if (
            afterBlock &&
            label === 'static-field' &&
            (member as TSESTree.PropertyDefinition).value &&
            (member as TSESTree.PropertyDefinition).value?.type !== 'Literal'
          )
            continue;
          if (last && rank < last.rank) {
            context.report({
              node: member,
              messageId: 'violation',
              data: {
                current: describe(member, label),
                previous: last.text,
              },
            });
            return;
          }
          last = { rank, text: describe(member, label) };
        }
      },
    };
  },
});
