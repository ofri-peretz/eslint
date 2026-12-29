/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: function-return-type
 * A function whose returns have different types (`string` in one branch, `number`
 * in another). `null`/`undefined`, `any`, `return this`, the `true | string`
 * validator shape and a documented `@returns` are accepted. Needs type
 * information.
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

type MessageIds = 'mixedReturn';
type RuleOptions = [];
type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

export const functionReturnType = createRule<RuleOptions, MessageIds>({
  name: 'function-return-type',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/function-return-type.md',
      description: 'Require a function to always return the same type',
    },
    messages: {
      mixedReturn: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Mixed return types',
        description: 'This function returns values of different types',
        severity: 'LOW',
        fix: 'Return one type, or split the function',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/function-return-type.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let services: ReturnType<typeof getParserServices>;
    let checker: ts.TypeChecker;
    let stack: TSESTree.Expression[][];
    const NULLISH =
      ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void;

    function label(type: ts.Type): string {
      if (type.isUnionOrIntersection())
        return [...new Set(type.types.map(label))].join('|');
      if (checker.isArrayType(type) || checker.isTupleType(type))
        return 'array';
      if (type.getCallSignatures().length > 0) return 'function';
      if (type.flags & ts.TypeFlags.Object) return 'object';
      return checker.typeToString(checker.getBaseTypeOfLiteralType(type));
    }
    const distinct = (types: readonly ts.Type[]): number =>
      new Set(
        types
          .filter((type) => !(type.flags & (NULLISH | ts.TypeFlags.Any)))
          .map(label),
      ).size;

    // A ternary is two returns; its own type would be one union.
    const branches = (node: TSESTree.Expression): TSESTree.Expression[] =>
      node.type === AST_NODE_TYPES.ConditionalExpression
        ? [...branches(node.consequent), ...branches(node.alternate)]
        : [node];

    function exit(node: FunctionNode): void {
      const returns = stack.pop()!;
      if (returns.some((r) => r.type === AST_NODE_TYPES.ThisExpression)) return;
      const signature = checker.getSignatureFromDeclaration(
        services.esTreeNodeToTSNodeMap.get(node) as ts.SignatureDeclaration,
      )!;
      const raw = checker.getReturnTypeOfSignature(signature);
      const declared = checker.getBaseTypeOfLiteralType(raw);
      if (!declared.isUnion() || distinct(declared.types) < 2) return;
      // The `true | 'why'` validator shape, read before literals widen.
      if (
        raw.isUnion() &&
        raw.types.length === 2 &&
        raw.types.some((t) => checker.typeToString(t) === 'true') &&
        raw.types.some((t) => t.flags & ts.TypeFlags.StringLike)
      )
        return;
      if (
        signature
          .getJsDocTags()
          .some((tag) => tag.name === 'returns' || tag.name === 'return')
      )
        return;
      if (
        distinct(
          returns.map((r) =>
            (services.program as ts.Program)
              .getTypeChecker()
              .getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(r)),
          ),
        ) < 2
      )
        return;
      context.report({
        node:
          node.type === AST_NODE_TYPES.FunctionDeclaration && node.id
            ? node.id
            : node,
        messageId: 'mixedReturn',
      });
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
        if (node.argument)
          stack[stack.length - 1]?.push(...branches(node.argument));
      },
      'ArrowFunctionExpression > :not(BlockStatement).body'(
        node: TSESTree.Expression,
      ) {
        stack[stack.length - 1].push(...branches(node));
      },
    };
  },
});
