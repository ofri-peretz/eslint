/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-return-type-any
 * A function declared `: any` whose every return is the same primitive: the real
 * type is known, so write it. Needs type information.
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

type MessageIds = 'anyReturn';
type RuleOptions = [];
type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

export const noReturnTypeAny = createRule<RuleOptions, MessageIds>({
  name: 'no-return-type-any',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-return-type-any.md',
      description:
        'Disallow an `any` return type when the returned type is known',
    },
    messages: {
      anyReturn: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: '`any` return type',
        description:
          'Every return here has the same primitive type, so `any` only hides it',
        severity: 'LOW',
        fix: 'Declare that type, or drop the annotation',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-return-type-any.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let services: ReturnType<typeof getParserServices>;
    let checker: ts.TypeChecker;
    let stack: (TSESTree.Expression | null)[][];
    const PRIMITIVE =
      ts.TypeFlags.BooleanLike |
      ts.TypeFlags.NumberLike |
      ts.TypeFlags.StringLike |
      ts.TypeFlags.EnumLike;
    function exit(node: FunctionNode): void {
      const returns = stack.pop()!;
      const annotation = node.returnType?.typeAnnotation;
      if (
        node.type !== AST_NODE_TYPES.FunctionDeclaration ||
        annotation?.type !== AST_NODE_TYPES.TSAnyKeyword ||
        returns.length === 0 ||
        returns.includes(null)
      )
        return;
      const types = returns.map((value) =>
        checker.getBaseTypeOfLiteralType(
          (services.program as ts.Program)
            .getTypeChecker()
            .getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(value!)),
        ),
      );
      if (
        types[0].flags & PRIMITIVE &&
        types.every((type) => type.flags === types[0].flags)
      )
        context.report({ node: annotation, messageId: 'anyReturn' });
    }
    const enter = (): void => {
      stack.push([]);
    };
    return {
      before() {
        if (!hasParserServices(context)) return false;
        services = getParserServices(context);
        checker = (services.program as ts.Program).getTypeChecker();
        stack = [];
        return undefined;
      },
      FunctionDeclaration: enter,
      FunctionExpression: enter,
      ArrowFunctionExpression: enter,
      'FunctionDeclaration:exit': exit,
      'FunctionExpression:exit': exit,
      'ArrowFunctionExpression:exit': exit,
      ReturnStatement(node: TSESTree.ReturnStatement) {
        stack[stack.length - 1]?.push(node.argument);
      },
    };
  },
});
