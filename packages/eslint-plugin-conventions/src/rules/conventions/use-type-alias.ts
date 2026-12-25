import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'violation';
type RuleOptions = [{ minMembers?: number; minOccurrences?: number }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/use-type-alias.md';

const NULLISH = new Set(['TSNullKeyword', 'TSUndefinedKeyword']);

export const useTypeAlias = createRule<RuleOptions, MessageIds>({
  name: 'use-type-alias',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'A union or intersection type written repeatedly gets a type alias',
    },
    messages: {
      violation: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Repeated composite type',
        description:
          'The same union or intersection type is spelled out {{count}} times',
        severity: 'LOW',
        fix: 'Declare a type alias and use it in each place',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          minMembers: { type: 'integer', minimum: 2 },
          minOccurrences: { type: 'integer', minimum: 2 },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const seen = new Map<string, TSESTree.TypeNode[]>();
    const collect = (
      node: TSESTree.TSUnionType | TSESTree.TSIntersectionType,
    ) => {
      if (node.types.length < (context.options[0]?.minMembers ?? 3)) return;
      // `T | null | undefined` is optionality, not a domain type.
      if (
        node.type === 'TSUnionType' &&
        node.types.filter((t) => !NULLISH.has(t.type)).length < 2
      )
        return;
      for (let p: TSESTree.Node | undefined = node.parent; p; p = p.parent)
        if (p.type === 'TSTypeAliasDeclaration') return;
      // Tokens, so that layout does not matter; sorted, so that order does not.
      const members = node.types.map((t) =>
        context.sourceCode
          .getTokens(t)
          .map((token) => token.value)
          .join(' '),
      );
      const key = `${node.type}:${members.sort().join(',')}`;
      seen.set(key, [...(seen.get(key) ?? []), node]);
    };
    return {
      Program() {
        seen.clear();
      },
      TSUnionType: collect,
      TSIntersectionType: collect,
      'Program:exit'() {
        const min = context.options[0]?.minOccurrences ?? 3;
        for (const nodes of seen.values())
          if (nodes.length >= min)
            context.report({
              node: nodes[0],
              messageId: 'violation',
              data: { count: String(nodes.length) },
            });
      },
    };
  },
});
