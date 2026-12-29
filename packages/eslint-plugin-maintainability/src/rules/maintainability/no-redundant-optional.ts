/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-optional
 * `a?: T | undefined` says "may be undefined" twice. Under
 * `exactOptionalPropertyTypes` the two differ, so nothing is reported there.
 */
import type * as ts from 'typescript';
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  MessageIcons,
  createRule,
  formatLLMMessage,
  getParserServices,
  hasParserServices,
} from '@interlace/eslint-devkit';

type MessageIds = 'redundantUndefined';
type RuleOptions = [];

export const noRedundantOptional = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-optional',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-optional.md',
      description: 'Disallow `undefined` in the type of an optional property',
    },
    messages: {
      redundantUndefined: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Redundant undefined',
        description: '`?` already allows `undefined`',
        severity: 'LOW',
        fix: 'Remove `| undefined`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-redundant-optional.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(
      node: TSESTree.PropertyDefinition | TSESTree.TSPropertySignature,
    ): void {
      const type = node.typeAnnotation?.typeAnnotation;
      if (!node.optional || type?.type !== AST_NODE_TYPES.TSUnionType) return;
      const member = type.types.find(
        (item) => item.type === AST_NODE_TYPES.TSUndefinedKeyword,
      );
      if (
        !member ||
        (hasParserServices(context) &&
          (
            getParserServices(context).program as ts.Program
          ).getCompilerOptions().exactOptionalPropertyTypes)
      )
        return;
      context.report({ node: member, messageId: 'redundantUndefined' });
    }
    return { PropertyDefinition: check, TSPropertySignature: check };
  },
});
