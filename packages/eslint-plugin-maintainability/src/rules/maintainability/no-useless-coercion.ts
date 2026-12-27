/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-coercion
 * `String('a')`, `Number(+x)`, `Boolean(a === b)`, `` `${'a'}` `` and `!!x` in
 * an `if` test coerce a value that already has the target type, or into a
 * context that coerces anyway.
 *
 * Without type information the rule only reports operands whose type is
 * syntactic: literals, template literals, `typeof`, unary `+`, `!`, comparison
 * operators, `+` with a string operand and nested `String()`/`Number()`/
 * `Boolean()` calls. `a - b` is not a proven number (it can be a bigint), and a
 * variable is never proven. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessCoercion';
type RuleOptions = [];

const COMPARISONS = new Set<string>([
  '==',
  '!=',
  '===',
  '!==',
  '<',
  '<=',
  '>',
  '>=',
  'in',
  'instanceof',
]);

export const noUselessCoercion = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-coercion',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-coercion.md',
      description:
        'Disallow String(), Number(), Boolean(), template and !! coercions of a value that already has that type',
    },
    messages: {
      uselessCoercion: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless coercion',
        description:
          'The value already has this type, or the surrounding context already coerces it',
        severity: 'LOW',
        fix: 'Remove the coercion and use the value directly',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-coercion.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** A call to the unshadowed global `name` with one non-spread argument. */
    function globalCall(
      node: TSESTree.Node,
      name: string,
    ): TSESTree.Expression | undefined {
      if (
        node.type !== AST_NODE_TYPES.CallExpression ||
        node.optional ||
        node.callee.type !== AST_NODE_TYPES.Identifier ||
        node.callee.name !== name ||
        node.arguments.length !== 1 ||
        node.arguments[0].type === AST_NODE_TYPES.SpreadElement ||
        !isGlobalReference(node.callee, context.sourceCode)
      )
        return undefined;
      return node.arguments[0];
    }

    function isString(raw: TSESTree.Node): boolean {
      const node = unwrapTypeSyntax(raw);
      switch (node.type) {
        case AST_NODE_TYPES.Literal:
          return typeof node.value === 'string';
        case AST_NODE_TYPES.TemplateLiteral:
          return true;
        case AST_NODE_TYPES.UnaryExpression:
          return node.operator === 'typeof';
        case AST_NODE_TYPES.BinaryExpression:
          return (
            node.operator === '+' &&
            (isString(node.left) || isString(node.right))
          );
        default:
          return !!globalCall(node, 'String');
      }
    }

    function isNumber(raw: TSESTree.Node): boolean {
      const node = unwrapTypeSyntax(raw);
      switch (node.type) {
        case AST_NODE_TYPES.Literal:
          return typeof node.value === 'number';
        case AST_NODE_TYPES.UnaryExpression:
          return (
            node.operator === '+' ||
            (node.operator === '-' && isNumber(node.argument))
          );
        default:
          return !!globalCall(node, 'Number');
      }
    }

    function isBoolean(raw: TSESTree.Node): boolean {
      const node = unwrapTypeSyntax(raw);
      switch (node.type) {
        case AST_NODE_TYPES.Literal:
          return typeof node.value === 'boolean';
        case AST_NODE_TYPES.UnaryExpression:
          return node.operator === '!';
        case AST_NODE_TYPES.BinaryExpression:
          return COMPARISONS.has(node.operator);
        default:
          return !!globalCall(node, 'Boolean');
      }
    }

    /** The node is read only for its truthiness. */
    function isTruthinessContext(node: TSESTree.Expression): boolean {
      const { parent } = node;
      return (
        (parent.type === AST_NODE_TYPES.UnaryExpression &&
          parent.operator === '!') ||
        ((parent.type === AST_NODE_TYPES.IfStatement ||
          parent.type === AST_NODE_TYPES.WhileStatement ||
          parent.type === AST_NODE_TYPES.DoWhileStatement ||
          parent.type === AST_NODE_TYPES.ForStatement ||
          parent.type === AST_NODE_TYPES.ConditionalExpression) &&
          parent.test === node)
      );
    }

    function report(node: TSESTree.Node): void {
      context.report({ node, messageId: 'uselessCoercion' });
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const string = globalCall(node, 'String');
        const number = globalCall(node, 'Number');
        const boolean = globalCall(node, 'Boolean');
        if (
          (string && isString(string)) ||
          (number && isNumber(number)) ||
          (boolean && (isBoolean(boolean) || isTruthinessContext(node)))
        )
          report(node);
      },
      TemplateLiteral(node: TSESTree.TemplateLiteral) {
        if (
          node.parent.type !== AST_NODE_TYPES.TaggedTemplateExpression &&
          node.expressions.length === 1 &&
          node.quasis.every((quasi) => quasi.value.raw === '') &&
          isString(node.expressions[0])
        )
          report(node);
      },
      "UnaryExpression[operator='!']"(node: TSESTree.UnaryExpression) {
        const inner = node.argument;
        if (
          inner.type === AST_NODE_TYPES.UnaryExpression &&
          inner.operator === '!' &&
          isTruthinessContext(node)
        )
          report(node);
      },
    };
  },
});
