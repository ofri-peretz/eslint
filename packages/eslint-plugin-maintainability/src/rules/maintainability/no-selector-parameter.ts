/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-selector-parameter
 * A boolean parameter that the whole body branches on is two functions wearing
 * one name. Callbacks and destructured options are left alone. Uses type
 * information when available, else the annotation or default value.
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

type MessageIds = 'selector';
type RuleOptions = [];
type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

export const noSelectorParameter = createRule<RuleOptions, MessageIds>({
  name: 'no-selector-parameter',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-selector-parameter.md',
      description:
        'Disallow a boolean parameter that selects between two behaviours',
    },
    messages: {
      selector: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Selector parameter',
        description:
          '`{{name}}` chooses which of two things this function does',
        severity: 'LOW',
        fix: 'Provide one function per behaviour',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-selector-parameter.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let services: ReturnType<typeof getParserServices> | undefined;
    function isBoolean(
      name: TSESTree.Identifier,
      value?: TSESTree.Expression,
    ): boolean {
      if (services)
        return !!(
          (services.program as ts.Program)
            .getTypeChecker()
            .getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(name)).flags &
          ts.TypeFlags.BooleanLike
        );
      return (
        name.typeAnnotation?.typeAnnotation.type ===
          AST_NODE_TYPES.TSBooleanKeyword ||
        (value?.type === AST_NODE_TYPES.Literal &&
          typeof value.value === 'boolean')
      );
    }
    const acts = (node: TSESTree.Expression): boolean =>
      context.sourceCode
        .getTokens(node)
        .some((token) =>
          ['(', '=', '++', '--', 'new', 'delete', 'await'].includes(
            token.value,
          ),
        );

    function check(node: FunctionNode): void {
      if (
        node.type !== AST_NODE_TYPES.FunctionDeclaration &&
        (node.parent.type === AST_NODE_TYPES.CallExpression ||
          node.parent.type === AST_NODE_TYPES.NewExpression)
      )
        return;
      if (node.body.type !== AST_NODE_TYPES.BlockStatement) return;
      if (node.body.body.length !== 1) return;
      const [statement] = node.body.body;
      let test: TSESTree.Expression | undefined;
      if (statement.type === AST_NODE_TYPES.IfStatement && statement.alternate)
        test = statement.test;
      else {
        const value =
          statement.type === AST_NODE_TYPES.ReturnStatement
            ? statement.argument
            : statement.type === AST_NODE_TYPES.ExpressionStatement
              ? statement.expression
              : null;
        if (
          value?.type === AST_NODE_TYPES.ConditionalExpression &&
          (acts(value.consequent) || acts(value.alternate))
        )
          test = value.test;
      }
      if (!test) return;
      if (test.type === AST_NODE_TYPES.UnaryExpression && test.operator === '!')
        test = test.argument;
      // ponytail: a bare `flag` / `!flag` test only; compound conditions are
      // not "which of two things", so they are left.
      if (test.type !== AST_NODE_TYPES.Identifier) return;
      for (const param of node.params) {
        const id =
          param.type === AST_NODE_TYPES.AssignmentPattern ? param.left : param;
        if (
          id.type === AST_NODE_TYPES.Identifier &&
          id.name === test.name &&
          isBoolean(
            id,
            param.type === AST_NODE_TYPES.AssignmentPattern
              ? param.right
              : undefined,
          )
        )
          context.report({
            node: test,
            messageId: 'selector',
            data: { name: id.name },
          });
      }
    }
    return {
      before() {
        services = hasParserServices(context)
          ? getParserServices(context)
          : undefined;
      },
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
