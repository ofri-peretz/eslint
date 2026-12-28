/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-array-sort-for-min-max
 * `arr.sort((a, b) => a - b)[0]` sorts the whole array (in place, for `sort`)
 * to read one number that `Math.min(...arr)` reads directly.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import type ts from 'typescript';
import { knownNotArray } from '../../lib/array-receiver';
import {
  message,
  primitiveOf,
  followDeclaredConst,
} from '../../lib/static-values';

type MessageIds = 'sortForExtreme';
// @vocabulary built-in collections whose elements are not sortable numbers
const BIGINT_ARRAYS: ReadonlySet<string> = new Set([
  'BigInt64Array',
  'BigUint64Array',
]);
// @vocabulary built-in types that are not arrays of numbers
const OTHER_COLLECTIONS: ReadonlySet<string> = new Set([
  ...BIGINT_ARRAYS,
  'Set',
  'ReadonlySet',
]);
type RuleOptions = [];

// @vocabulary TypeScript annotation kinds that cannot be a number
const NON_NUMBER_KEYWORDS: ReadonlySet<string> = new Set([
  AST_NODE_TYPES.TSStringKeyword,
  AST_NODE_TYPES.TSBooleanKeyword,
  AST_NODE_TYPES.TSObjectKeyword,
  AST_NODE_TYPES.TSBigIntKeyword,
]);

export const noArraySortForMinMax = createRule<RuleOptions, MessageIds>({
  name: 'no-array-sort-for-min-max',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-array-sort-for-min-max.md',
      description:
        'Disallow sorting an array only to read its minimum or maximum',
    },
    messages: {
      sortForExtreme: message(
        'no-array-sort-for-min-max',
        'Sorting for one value',
        'The array is sorted only to read its {{extreme}}',
        'Use `Math.{{method}}(...array)`, or a loop for a very large array',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `a - b` is `1`, `b - a` is `-1`, anything else is not a numeric sort. */
    function direction(cmp: TSESTree.Node): number | undefined {
      if (
        (cmp.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
          cmp.type !== AST_NODE_TYPES.FunctionExpression) ||
        cmp.async ||
        cmp.generator ||
        cmp.params.length !== 2
      )
        return undefined;
      const [a, b] = cmp.params;
      if (
        a.type !== AST_NODE_TYPES.Identifier ||
        b.type !== AST_NODE_TYPES.Identifier ||
        a.name === b.name ||
        [a, b].some(
          (p) =>
            !!p.typeAnnotation &&
            NON_NUMBER_KEYWORDS.has(p.typeAnnotation.typeAnnotation.type),
        )
      )
        return undefined;
      let body: TSESTree.Node | null | undefined = cmp.body;
      if (body.type === AST_NODE_TYPES.BlockStatement) {
        const [only] = body.body;
        body =
          body.body.length === 1 && only.type === AST_NODE_TYPES.ReturnStatement
            ? only.argument
            : undefined;
      }
      const diff = body && unwrapTypeSyntax(body);
      if (
        diff?.type !== AST_NODE_TYPES.BinaryExpression ||
        diff.operator !== '-'
      )
        return undefined;
      const left = unwrapTypeSyntax(diff.left as TSESTree.Expression);
      const right = unwrapTypeSyntax(diff.right);
      if (
        left.type !== AST_NODE_TYPES.Identifier ||
        right.type !== AST_NODE_TYPES.Identifier
      )
        return undefined;
      if (left.name === a.name && right.name === b.name) return 1;
      return left.name === b.name && right.name === a.name ? -1 : undefined;
    }

    /** `a?.b.sort()`: the sorted array may not exist at all. */
    function mayBeMissing(node: TSESTree.Node): boolean {
      const n = unwrapTypeSyntax(node);
      if (n.type === AST_NODE_TYPES.MemberExpression)
        return n.optional || mayBeMissing(n.object);
      return (
        n.type === AST_NODE_TYPES.CallExpression &&
        (n.optional || mayBeMissing(n.callee))
      );
    }

    /** A declared type that is not an array of numbers (`Set<number>`, `BigInt64Array`). */
    function declaredElsewise(type: TSESTree.TypeNode): boolean {
      if (type.type === AST_NODE_TYPES.TSUnionType)
        return type.types.some(declaredElsewise);
      return (
        type.type === AST_NODE_TYPES.TSTypeReference &&
        type.typeName.type === AST_NODE_TYPES.Identifier &&
        OTHER_COLLECTIONS.has(type.typeName.name)
      );
    }

    /** `new BigInt64Array()`, `BigInt64Array.from(…)`, or a binding declared as one. */
    function otherCollection(receiver: TSESTree.Node): boolean {
      if (receiver.type === AST_NODE_TYPES.Identifier) {
        const [def] = variableOf(receiver, context.sourceCode)?.defs ?? [];
        const annotation = (def?.name as TSESTree.Identifier | undefined)
          ?.typeAnnotation;
        if (annotation && declaredElsewise(annotation.typeAnnotation))
          return true;
      }
      let n = followDeclaredConst(receiver, context.sourceCode);
      if (
        n.type === AST_NODE_TYPES.CallExpression &&
        n.callee.type === AST_NODE_TYPES.MemberExpression
      )
        n = n.callee.object;
      else if (n.type === AST_NODE_TYPES.NewExpression) n = n.callee;
      else return false;
      return n.type === AST_NODE_TYPES.Identifier && BIGINT_ARRAYS.has(n.name);
    }

    /** The elements are provably something other than numbers. */
    function notNumbers(receiver: TSESTree.Node): boolean {
      if (hasParserServices(context)) {
        const services = getParserServices(context);
        const checker = (services.program as ts.Program).getTypeChecker();
        const element = getTypeOfNode(receiver, services).getNumberIndexType();
        if (element)
          return !/^(any|unknown|number|[\d\s|.-]+)$/.test(
            checker.typeToString(element),
          );
      }
      const source = followDeclaredConst(receiver, context.sourceCode);
      return (
        source.type === AST_NODE_TYPES.ArrayExpression &&
        source.elements.some((element) => {
          if (!element) return false;
          const known = primitiveOf(element, context.sourceCode);
          return !!known && typeof known.value !== 'number';
        })
      );
    }

    /** `sort` reorders in place: a later read of the binding relies on it. */
    function orderUsedLater(receiver: TSESTree.Node): boolean {
      if (receiver.type !== AST_NODE_TYPES.Identifier) return false;
      return !!variableOf(receiver, context.sourceCode)?.references.some(
        (r) => r.isRead() && r.identifier.range[0] > receiver.range[1],
      );
    }

    function check(
      sorted: TSESTree.Node,
      access: TSESTree.Node,
      last: boolean,
    ): void {
      if (
        sorted.type !== AST_NODE_TYPES.CallExpression ||
        sorted.optional ||
        sorted.arguments.length !== 1 ||
        sorted.callee.type !== AST_NODE_TYPES.MemberExpression ||
        sorted.callee.optional
      )
        return;
      const method = propertyName(sorted.callee);
      if (method !== 'sort' && method !== 'toSorted') return;
      const sign = direction(sorted.arguments[0]);
      const receiver = unwrapTypeSyntax(sorted.callee.object);
      if (
        sign === undefined ||
        mayBeMissing(receiver) ||
        otherCollection(receiver) ||
        access.parent!.type === AST_NODE_TYPES.UnaryExpression ||
        knownNotArray(receiver, context.sourceCode) ||
        notNumbers(receiver) ||
        (method === 'sort' && orderUsedLater(receiver))
      )
        return;
      const min = (sign === 1) !== last;
      context.report({
        node: access,
        messageId: 'sortForExtreme',
        data: {
          method: min ? 'min' : 'max',
          extreme: min ? 'minimum' : 'maximum',
        },
      });
    }

    /** `x[0] = 1`, `x[0]++`, `delete x[0]`, `for (x[0] of …)` are writes. */
    function isWrite(node: TSESTree.Node): boolean {
      const parent = node.parent!;
      return (
        ((parent.type === AST_NODE_TYPES.AssignmentExpression ||
          parent.type === AST_NODE_TYPES.ForInStatement ||
          parent.type === AST_NODE_TYPES.ForOfStatement) &&
          parent.left === node) ||
        parent.type === AST_NODE_TYPES.UpdateExpression ||
        (parent.type === AST_NODE_TYPES.UnaryExpression &&
          parent.operator === 'delete')
      );
    }

    return {
      MemberExpression(node: TSESTree.MemberExpression) {
        if (
          node.computed &&
          !node.optional &&
          node.property.type === AST_NODE_TYPES.Literal &&
          node.property.value === 0 &&
          !isWrite(node)
        )
          check(node.object, node, false);
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          node.arguments.length !== 1 ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'at'
        )
          return;
        const index = primitiveOf(node.arguments[0], context.sourceCode)?.value;
        if (index === 0 || index === -1)
          check(callee.object, node, index === -1);
      },
    };
  },
});
