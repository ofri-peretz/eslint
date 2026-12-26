/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-type-alias
 * A type alias whose whole body is a keyword type (`type Id = string`) or a
 * bare reference to another alias declared in the file (`type B = A`) adds a
 * second name for something that already has one. The rule decides by
 * structure only: the alias body is a primitive keyword, or an identifier that
 * resolves to a `type` alias declaration (not an interface, class, enum or
 * import) with no type arguments.
 *
 * Whether the second name earns its place (`type UserId = string` documents
 * intent) is a matter of taste, so this rule is not in the recommended preset.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'redundantTypeAlias';
type RuleOptions = [];

const KEYWORD_TYPES = new Set<string>([
  AST_NODE_TYPES.TSAnyKeyword,
  AST_NODE_TYPES.TSBigIntKeyword,
  AST_NODE_TYPES.TSBooleanKeyword,
  AST_NODE_TYPES.TSNeverKeyword,
  AST_NODE_TYPES.TSNullKeyword,
  AST_NODE_TYPES.TSNumberKeyword,
  AST_NODE_TYPES.TSStringKeyword,
  AST_NODE_TYPES.TSSymbolKeyword,
  AST_NODE_TYPES.TSUndefinedKeyword,
  AST_NODE_TYPES.TSUnknownKeyword,
  AST_NODE_TYPES.TSVoidKeyword,
]);

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-redundant-type-alias.md';

export const noRedundantTypeAlias = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-type-alias',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow type aliases that only rename a primitive type or another alias',
    },
    messages: {
      redundantTypeAlias: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Redundant type alias',
        description: 'Type alias `{{name}}` only renames `{{type}}`',
        severity: 'LOW',
        fix: 'Use `{{type}}` directly and remove the alias',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const aliasTarget = (body: TSESTree.TypeNode): boolean => {
      if (
        body.type !== AST_NODE_TYPES.TSTypeReference ||
        body.typeName.type !== AST_NODE_TYPES.Identifier ||
        body.typeArguments
      )
        return false;
      const { name } = body.typeName;
      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(body);
        scope;
        scope = scope.upper
      ) {
        const variable = scope.set.get(name);
        if (variable)
          return variable.defs.some(
            (def) => def.node.type === AST_NODE_TYPES.TSTypeAliasDeclaration,
          );
      }
      return false;
    };

    return {
      TSTypeAliasDeclaration(node: TSESTree.TSTypeAliasDeclaration) {
        const body = node.typeAnnotation;
        if (!KEYWORD_TYPES.has(body.type) && !aliasTarget(body)) return;
        context.report({
          node: node.id,
          messageId: 'redundantTypeAlias',
          data: {
            name: node.id.name,
            type: context.sourceCode.getText(body),
          },
        });
      },
    };
  },
});
