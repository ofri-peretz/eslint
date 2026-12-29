/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-intersection
 * An intersection with `any` or `never` is just that; one with `null`,
 * `undefined`, `void` or an empty interface adds no member. Generic and mapped
 * siblings are exempt. Uses type information for named types.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  MessageIcons,
  createRule,
  formatLLMMessage,
  getParserServices,
  hasParserServices,
} from '@interlace/eslint-devkit';
import ts from 'typescript';

type MessageIds = 'uselessIntersection';
type RuleOptions = [];

export const noUselessIntersection = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-intersection',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-intersection.md',
      description: 'Disallow intersection members that change nothing',
    },
    messages: {
      uselessIntersection: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless intersection',
        description:
          'This intersection member adds nothing, or swallows the rest',
        severity: 'LOW',
        fix: 'Remove it, or write the resulting type',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-intersection.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let services: ReturnType<typeof getParserServices> | undefined;
    const USELESS = new Set([
      AST_NODE_TYPES.TSNullKeyword,
      AST_NODE_TYPES.TSUndefinedKeyword,
      AST_NODE_TYPES.TSVoidKeyword,
    ]);

    function isEmpty(node: TSESTree.TypeNode): boolean {
      if (!services) return false;
      const type = (services.program as ts.Program)
        .getTypeChecker()
        .getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(node));
      if (
        type.flags &
        (ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void)
      )
        return true;
      const declarations = type.getSymbol()?.declarations;
      return (
        !!declarations?.length &&
        type.getProperties().length === 0 &&
        type.getCallSignatures().length === 0 &&
        type.getConstructSignatures().length === 0 &&
        (services.program as ts.Program)
          .getTypeChecker()
          .getIndexInfosOfType(type).length === 0 &&
        declarations.every(
          (declaration) =>
            ts.isInterfaceDeclaration(declaration) &&
            !declaration.heritageClauses?.length,
        )
      );
    }
    return {
      before() {
        services = hasParserServices(context)
          ? getParserServices(context)
          : undefined;
      },
      TSIntersectionType(node: TSESTree.TSIntersectionType) {
        const swallows = node.types.find(
          (type) =>
            type.type === AST_NODE_TYPES.TSAnyKeyword ||
            type.type === AST_NODE_TYPES.TSNeverKeyword,
        );
        if (swallows) {
          context.report({ node: swallows, messageId: 'uselessIntersection' });
          return;
        }
        const generic = node.types.some(
          (type) =>
            type.type === AST_NODE_TYPES.TSMappedType ||
            (type.type === AST_NODE_TYPES.TSTypeReference &&
              (!!type.typeArguments ||
                !!(services?.program as ts.Program | undefined)
                  ?.getTypeChecker()
                  .getTypeAtLocation(services!.esTreeNodeToTSNodeMap.get(type)!)
                  .isTypeParameter())),
        );
        for (const type of node.types) {
          if (USELESS.has(type.type) || (!generic && isEmpty(type)))
            context.report({ node: type, messageId: 'uselessIntersection' });
        }
      },
    };
  },
});
