/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-template-literals
 * `${'a'}`, `${1}`, `${null}`: interpolating a literal is a long way to write
 * the text itself. `` `${value}` `` alone is a long way to write `String(value)`;
 * in TypeScript that needs type information showing a string fits there.
 * Tagged templates see the parts separately, so they stay.
 * Report-only.
 */
import type * as ts from 'typescript';
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  hasParserServices,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessInterpolation' | 'useString';

const TS_FILE = /\.[cm]?tsx?$/;
type RuleOptions = [];

/** Its text is known from the source alone. */
function isLiteralText(node: TSESTree.Expression): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.Literal:
      return !('regex' in node);
    case AST_NODE_TYPES.TemplateLiteral:
      return node.expressions.length === 0;
    case AST_NODE_TYPES.UnaryExpression:
      return (
        (node.operator === '-' || node.operator === '+') &&
        node.argument.type === AST_NODE_TYPES.Literal &&
        (typeof node.argument.value === 'number' ||
          (node.operator === '-' && typeof node.argument.value === 'bigint'))
      );
    default:
      return false;
  }
}

export const noUselessTemplateLiterals = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-template-literals',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-template-literals.md',
      description:
        'Disallow templates that interpolate a literal or only one value',
    },
    messages: {
      uselessInterpolation: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless interpolation',
        description:
          'A literal is interpolated where its text could be written',
        severity: 'LOW',
        fix: 'Write the text directly in the template',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-template-literals.md',
      }),
      useString: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless template literal',
        description: 'The template only converts one value to a string',
        severity: 'LOW',
        fix: 'Write `String(value)`, or the value itself if it is a string',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-template-literals.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** Would `String(value)` type-check where the template sits? */
    function stringFits(node: TSESTree.TemplateLiteral): boolean {
      if (!TS_FILE.test(context.physicalFilename)) return true;
      const services = context.sourceCode.parserServices;
      if (!hasParserServices(context) || !services?.program) return false;
      if (!services.esTreeNodeToTSNodeMap) return false;
      const checker = services.program.getTypeChecker();
      const tsNode = services.esTreeNodeToTSNodeMap.get(node) as ts.Expression;
      const type =
        checker.getContextualType(tsNode) ?? checker.getTypeAtLocation(tsNode);
      return checker.isTypeAssignableTo(checker.getStringType(), type);
    }

    const isConstAssertion = ({ parent }: TSESTree.TemplateLiteral): boolean =>
      (parent.type === AST_NODE_TYPES.TSAsExpression ||
        parent.type === AST_NODE_TYPES.TSTypeAssertion) &&
      context.sourceCode.getText(parent.typeAnnotation) === 'const';

    return {
      TemplateLiteral(node: TSESTree.TemplateLiteral) {
        if (node.parent.type === AST_NODE_TYPES.TaggedTemplateExpression)
          return;
        const [only] = node.expressions;
        if (
          node.expressions.length === 1 &&
          node.quasis.every((quasi) => quasi.value.raw === '') &&
          !isLiteralText(only)
        ) {
          if (!isConstAssertion(node) && stringFits(node))
            context.report({ node, messageId: 'useString' });
          return;
        }
        for (const expression of node.expressions) {
          if (isLiteralText(expression))
            context.report({
              node: expression,
              messageId: 'uselessInterpolation',
            });
        }
      },
    };
  },
});
