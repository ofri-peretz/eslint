/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-boolean-sort-comparator
 * `arr.sort((a, b) => a > b)` returns `true`/`false`, which `sort` reads as
 * 1 / 0 and never as "less than", so the order is engine-dependent and wrong.
 * Reported: a `.sort` / `.toSorted` comparator that can only return a boolean.
 * That is an inline function whose single result is a comparison, `!x`, a
 * boolean literal or `Boolean(x)`. It is also a function typed to return
 * `boolean`, a local function or const like that, or a global boolean
 * predicate such as `Number.isNaN`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  followConst,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'booleanComparator';
type RuleOptions = [];
type Fn =
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionExpression
  | TSESTree.FunctionDeclaration;

const COMPARISON = new Set([
  '<',
  '>',
  '<=',
  '>=',
  '==',
  '!=',
  '===',
  '!==',
  'in',
  'instanceof',
]);

// @vocabulary ECMAScript built-ins that return a boolean
const BOOLEAN_GLOBALS = new Set(['Boolean', 'isFinite', 'isNaN']);
// @vocabulary ECMAScript built-ins that return a boolean
const BOOLEAN_STATICS: Record<string, string[]> = {
  Array: ['isArray'],
  ArrayBuffer: ['isView'],
  Atomics: ['isLockFree'],
  Number: ['isFinite', 'isInteger', 'isNaN', 'isSafeInteger'],
  Object: ['hasOwn', 'is', 'isExtensible', 'isFrozen', 'isSealed'],
  Reflect: [
    'defineProperty',
    'deleteProperty',
    'has',
    'isExtensible',
    'preventExtensions',
    'set',
    'setPrototypeOf',
  ],
  URL: ['canParse'],
};

const isFn = (n: TSESTree.Node): n is Fn =>
  n.type === AST_NODE_TYPES.ArrowFunctionExpression ||
  n.type === AST_NODE_TYPES.FunctionExpression ||
  n.type === AST_NODE_TYPES.FunctionDeclaration;

/** Receivers that are certainly not arrays: `{}`, a function, `new Set()`. */
const notArray = (n: TSESTree.Node): boolean =>
  n.type === AST_NODE_TYPES.ObjectExpression ||
  isFn(n) ||
  n.type === AST_NODE_TYPES.ClassExpression ||
  (n.type === AST_NODE_TYPES.NewExpression &&
    !(
      n.callee.type === AST_NODE_TYPES.Identifier && n.callee.name === 'Array'
    ));

export const noBooleanSortComparator = createRule<RuleOptions, MessageIds>({
  name: 'no-boolean-sort-comparator',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-boolean-sort-comparator.md',
      description:
        'Disallow a `sort` / `toSorted` comparator that returns a boolean instead of a number',
    },
    messages: {
      booleanComparator: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Boolean sort comparator',
        description:
          'This comparator returns a boolean; `{{method}}` reads it as 1 or 0 and never as "less than", so the order is wrong',
        severity: 'HIGH',
        fix: 'Return a negative, zero or positive number, e.g. `(a, b) => a - b`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-boolean-sort-comparator.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function isBoolean(node: TSESTree.Node): boolean {
      const e = unwrapTypeSyntax(node);
      switch (e.type) {
        case AST_NODE_TYPES.BinaryExpression:
          return COMPARISON.has(e.operator);
        case AST_NODE_TYPES.UnaryExpression:
          return e.operator === '!';
        case AST_NODE_TYPES.Literal:
          return typeof e.value === 'boolean';
        case AST_NODE_TYPES.LogicalExpression:
          return e.operator !== '??' && isBoolean(e.left) && isBoolean(e.right);
        case AST_NODE_TYPES.ConditionalExpression:
          return isBoolean(e.consequent) && isBoolean(e.alternate);
        case AST_NODE_TYPES.CallExpression:
          return (
            e.callee.type === AST_NODE_TYPES.Identifier &&
            e.callee.name === 'Boolean' &&
            isGlobalReference(e.callee, context.sourceCode)
          );
        default:
          return false;
      }
    }

    /** A type alias declared in this file, by name. */
    function aliasType(name: string): TSESTree.TypeNode | undefined {
      for (const s of context.sourceCode.ast.body) {
        const d =
          s.type === AST_NODE_TYPES.ExportNamedDeclaration ? s.declaration : s;
        if (
          d?.type === AST_NODE_TYPES.TSTypeAliasDeclaration &&
          d.id.name === name
        )
          return d.typeAnnotation;
      }
      return undefined;
    }

    const isBooleanKeyword = (t: TSESTree.TypeNode | undefined): boolean =>
      t?.type === AST_NODE_TYPES.TSBooleanKeyword;

    /** `(a, b) => boolean`, directly or through a local type alias. */
    function returnsBooleanType(t: TSESTree.TypeNode | undefined): boolean {
      if (
        t?.type === AST_NODE_TYPES.TSTypeReference &&
        t.typeName.type === AST_NODE_TYPES.Identifier
      )
        return returnsBooleanType(aliasType(t.typeName.name));
      return (
        t?.type === AST_NODE_TYPES.TSFunctionType &&
        isBooleanKeyword(t.returnType?.typeAnnotation)
      );
    }

    function fnReturnsBoolean(fn: Fn): boolean {
      if (fn.async || fn.generator) return false;
      if (isBooleanKeyword(fn.returnType?.typeAnnotation)) return true;
      if (fn.body.type !== AST_NODE_TYPES.BlockStatement)
        return isBoolean(fn.body);
      const [only, ...rest] = fn.body.body;
      return (
        rest.length === 0 &&
        only?.type === AST_NODE_TYPES.ReturnStatement &&
        only.argument !== null &&
        isBoolean(only.argument)
      );
    }

    /** \`set: Set<number>\`: a receiver annotated with a named type other than an array. */
    function typedNotArray(receiver: TSESTree.Node): boolean {
      if (receiver.type !== AST_NODE_TYPES.Identifier) return false;
      const name = variableOf(receiver, context.sourceCode)?.defs[0]?.name;
      const t =
        name?.type === AST_NODE_TYPES.Identifier
          ? name.typeAnnotation?.typeAnnotation
          : undefined;
      return (
        t?.type === AST_NODE_TYPES.TSTypeReference &&
        t.typeName.type === AST_NODE_TYPES.Identifier &&
        !/^(Readonly)?Array$|^(Big)?(Int|Uint|Float)(8|16|32|64)(Clamped)?Array$/.test(
          t.typeName.name,
        )
      );
    }

    function comparatorIsBoolean(arg: TSESTree.Node): boolean {
      if (arg.type === AST_NODE_TYPES.TSNonNullExpression)
        return comparatorIsBoolean(arg.expression);
      if (
        (arg.type === AST_NODE_TYPES.TSAsExpression ||
          arg.type === AST_NODE_TYPES.TSSatisfiesExpression ||
          arg.type === AST_NODE_TYPES.TSTypeAssertion) &&
        returnsBooleanType(arg.typeAnnotation)
      )
        return true;
      const e = unwrapTypeSyntax(arg);
      if (isFn(e)) return fnReturnsBoolean(e);
      if (e.type === AST_NODE_TYPES.MemberExpression)
        return (
          e.object.type === AST_NODE_TYPES.Identifier &&
          isGlobalReference(e.object, context.sourceCode) &&
          (BOOLEAN_STATICS[e.object.name]?.includes(propertyName(e) ?? '') ??
            false)
        );
      if (e.type !== AST_NODE_TYPES.Identifier) return false;
      const variable = variableOf(e, context.sourceCode);
      if (!variable || variable.defs.length === 0)
        return BOOLEAN_GLOBALS.has(e.name);
      const def = variable.defs[0];
      if (
        variable.defs.length !== 1 ||
        variable.references.some((r) => r.isWrite() && !r.init)
      )
        return false;
      if (def.node.type === AST_NODE_TYPES.FunctionDeclaration)
        return fnReturnsBoolean(def.node);
      if (def.node.type !== AST_NODE_TYPES.VariableDeclarator) return false;
      if (
        def.node.id.type === AST_NODE_TYPES.Identifier &&
        returnsBooleanType(def.node.id.typeAnnotation?.typeAnnotation)
      )
        return true;
      const init = followConst(e, context.sourceCode);
      return init !== e && comparatorIsBoolean(init);
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee);
        if (method !== 'sort' && method !== 'toSorted') return;
        const [arg] = node.arguments;
        if (!arg || arg.type === AST_NODE_TYPES.SpreadElement) return;
        if (
          notArray(followConst(callee.object, context.sourceCode)) ||
          typedNotArray(callee.object)
        )
          return;
        if (comparatorIsBoolean(arg))
          context.report({
            node: arg,
            messageId: 'booleanComparator',
            data: { method },
          });
      },
    };
  },
});
