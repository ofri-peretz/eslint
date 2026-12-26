import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'tooMany';
type RuleOptions = [{ max?: number }?];

// The key list of `Pick<T, …>` / `Omit<T, …>` names members that already exist.
const KEY_LIST_UTILITIES = new Set(['Pick', 'Omit']);

const isKeyList = (node: TSESTree.TSUnionType): boolean => {
  const args = node.parent;
  if (args.type !== 'TSTypeParameterInstantiation') return false;
  const ref = args.parent;
  return (
    ref.type === 'TSTypeReference' &&
    ref.typeName.type === 'Identifier' &&
    KEY_LIST_UTILITIES.has(ref.typeName.name) &&
    args.params.indexOf(node) === 1
  );
};

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/max-union-size.md';

export const maxUnionSize = createRule<RuleOptions, MessageIds>({
  name: 'max-union-size',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'A union type of more than `max` members (default 3) is declared once as a type alias',
    },
    messages: {
      tooMany: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Union type is too large',
        description: 'This union has {{count}} members; the limit is {{max}}',
        severity: 'LOW',
        fix: 'Extract the union into a named type alias',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 1 } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      TSUnionType(node: TSESTree.TSUnionType) {
        const max = context.options[0]?.max ?? 3;
        if (
          node.types.length > max &&
          node.parent.type !== 'TSTypeAliasDeclaration' &&
          !isKeyList(node)
        )
          context.report({
            node,
            messageId: 'tooMany',
            data: { count: node.types.length, max },
          });
      },
    };
  },
});
