/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-conflicting-constraints
 * A JSX `<input>` / `<textarea>` whose minimum is above its maximum can never
 * hold a valid value.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import {
  followDeclaredConst,
  message,
  primitiveOf,
  type Primitive,
} from '../../lib/static-values';

type MessageIds = 'conflict';
type RuleOptions = [];

// @vocabulary HTML input types that honour minlength and maxlength
const TEXT_TYPES: ReadonlySet<string> = new Set([
  'text',
  'search',
  'url',
  'tel',
  'email',
  'password',
]);
// @vocabulary HTML input types with numeric min and max
const NUMBER_TYPES: ReadonlySet<string> = new Set(['number', 'range']);

export const noConflictingConstraints = createRule<RuleOptions, MessageIds>({
  name: 'no-conflicting-constraints',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-conflicting-constraints.md',
      description:
        'Disallow form constraints whose minimum is greater than the maximum',
    },
    messages: {
      conflict: message(
        'no-conflicting-constraints',
        'Conflicting constraints',
        '`{{minimum}}` is greater than `{{maximum}}`, so no value is valid',
        'Swap or correct the bounds',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function numberOf(value: Primitive, length: boolean): number | undefined {
      const text = typeof value === 'number' ? String(value) : value;
      const shape = length
        ? /^\d+$/
        : /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;
      return typeof text === 'string' && shape.test(text)
        ? Number(text)
        : undefined;
    }

    /**
     * `primitiveOf`, plus `+ - * /` on numbers and a ternary with a fixed test.
     * The depth bound keeps a generated `1 + 1 + …` chain off the stack.
     */
    function fold(node: TSESTree.Node, depth = 0): Primitive {
      const known = primitiveOf(node, context.sourceCode);
      if (known || depth > 8) return known?.value;
      const n = unwrapTypeSyntax(followDeclaredConst(node, context.sourceCode));
      if (n.type === AST_NODE_TYPES.ConditionalExpression) {
        const test = primitiveOf(n.test, context.sourceCode);
        return test
          ? fold(test.value ? n.consequent : n.alternate, depth + 1)
          : undefined;
      }
      if (n.type !== AST_NODE_TYPES.BinaryExpression) return undefined;
      const left = fold(n.left, depth + 1);
      const right = fold(n.right, depth + 1);
      if (typeof left !== 'number' || typeof right !== 'number')
        return undefined;
      if (n.operator === '+') return left + right;
      if (n.operator === '-') return left - right;
      if (n.operator === '*') return left * right;
      return n.operator === '/' ? left / right : undefined;
    }

    function valueOf(attribute: TSESTree.JSXAttribute | undefined): Primitive {
      const value = attribute?.value;
      if (!value) return undefined;
      if (value.type === AST_NODE_TYPES.Literal)
        return value.value as Primitive;
      return value.type === AST_NODE_TYPES.JSXExpressionContainer &&
        value.expression.type !== AST_NODE_TYPES.JSXEmptyExpression
        ? fold(value.expression)
        : undefined;
    }

    return {
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        if (node.name.type !== AST_NODE_TYPES.JSXIdentifier) return;
        const tag = node.name.name;
        if (
          (tag !== 'input' && tag !== 'textarea') ||
          node.attributes.some(
            (a) => a.type === AST_NODE_TYPES.JSXSpreadAttribute,
          )
        )
          return;
        // a repeated attribute: the last one wins, as in JSX props
        const attributes = new Map(
          (node.attributes as TSESTree.JSXAttribute[]).map(
            (a) => [a.name.name, a] as const,
          ),
        );
        let length = true;
        if (tag === 'input') {
          const declared = attributes.has('type')
            ? valueOf(attributes.get('type'))
            : 'text';
          if (typeof declared !== 'string') return;
          const type = declared.toLowerCase() || 'text';
          length = TEXT_TYPES.has(type);
          if (!length && !NUMBER_TYPES.has(type)) return;
        }
        const minimum = length ? 'minLength' : 'min';
        const maximum = length ? 'maxLength' : 'max';
        const low = numberOf(valueOf(attributes.get(minimum)), length);
        const high = numberOf(valueOf(attributes.get(maximum)), length);
        if (low === undefined || high === undefined || low <= high) return;
        context.report({
          node: attributes.get(maximum)!,
          messageId: 'conflict',
          data: { minimum, maximum },
        });
      },
    };
  },
});
