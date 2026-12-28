/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-length-check
 * `a.length > 0 && a.some(fn)`, `a.length === 0 || a.every(fn)` and
 * `if (a.length > 0) for (const x of a) {}`: `some` is `false`, `every` is
 * `true` and `for…of` does nothing for an empty array, so the check repeats it.
 *
 * `length`, `some` and `every` exist on strings, typed arrays and user classes
 * too, so the variable must be provably an array: a `const` bound to an array
 * literal, or declared with an `T[]`, `readonly T[]`, `Array<T>` or
 * `ReadonlyArray<T>` type. The callback must be a function expression, because
 * `[].some(undefined)` throws where the guard skipped it. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'someGuard' | 'everyGuard' | 'forOfGuard';
type RuleOptions = [];
type Variable = TSESLint.Scope.Variable;

const ARRAY_TYPE_NAMES = new Set<string>(['Array', 'ReadonlyArray']);

function isArrayType(type: TSESTree.TypeNode | undefined): boolean {
  if (!type) return false;
  if (type.type === AST_NODE_TYPES.TSArrayType) return true;
  if (type.type === AST_NODE_TYPES.TSTypeOperator)
    return (
      type.operator === 'readonly' &&
      (type.typeAnnotation as TSESTree.TypeNode).type ===
        AST_NODE_TYPES.TSArrayType
    );
  return (
    type.type === AST_NODE_TYPES.TSTypeReference &&
    type.typeName.type === AST_NODE_TYPES.Identifier &&
    ARRAY_TYPE_NAMES.has(type.typeName.name)
  );
}

/** Declared as an array type, or a `const` bound to an array literal. */
function isArrayVariable(variable: Variable | undefined): boolean {
  if (variable?.defs.length !== 1) return false;
  const [{ node, name }] = variable.defs;
  if (isArrayType((name as TSESTree.Identifier).typeAnnotation?.typeAnnotation))
    return true;
  return (
    node.type === AST_NODE_TYPES.VariableDeclarator &&
    node.id === name &&
    node.parent.kind === 'const' &&
    !!node.init &&
    unwrapTypeSyntax(node.init).type === AST_NODE_TYPES.ArrayExpression
  );
}

/** `a.length > 0` / `a.length !== 0` (non-empty) or `a.length === 0` (empty). */
function lengthGuard(
  raw: TSESTree.Node,
): { array: TSESTree.Identifier; empty: boolean } | undefined {
  const node = unwrapTypeSyntax(raw);
  if (
    node.type !== AST_NODE_TYPES.BinaryExpression ||
    node.right.type !== AST_NODE_TYPES.Literal ||
    node.right.value !== 0
  )
    return undefined;
  const { left } = node;
  if (
    left.type !== AST_NODE_TYPES.MemberExpression ||
    left.object.type !== AST_NODE_TYPES.Identifier ||
    propertyName(left) !== 'length'
  )
    return undefined;
  if (node.operator === '===') return { array: left.object, empty: true };
  if (node.operator === '>' || node.operator === '!==')
    return { array: left.object, empty: false };
  return undefined;
}

/** `array.method(function)` with exactly one function expression argument. */
function callbackCall(
  raw: TSESTree.Node,
  method: string,
): TSESTree.Identifier | undefined {
  const node = unwrapTypeSyntax(raw);
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.MemberExpression ||
    unwrapTypeSyntax(node.callee.object).type !== AST_NODE_TYPES.Identifier ||
    propertyName(node.callee) !== method ||
    node.arguments.length !== 1 ||
    (node.arguments[0].type !== AST_NODE_TYPES.ArrowFunctionExpression &&
      node.arguments[0].type !== AST_NODE_TYPES.FunctionExpression)
  )
    return undefined;
  return unwrapTypeSyntax(node.callee.object) as TSESTree.Identifier;
}

/** The only statement of a branch, with or without braces. */
function singleStatement(
  node: TSESTree.Statement,
): TSESTree.Statement | undefined {
  if (node.type !== AST_NODE_TYPES.BlockStatement) return node;
  return node.body.length === 1 ? node.body[0] : undefined;
}

export const noUselessLengthCheck = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-length-check',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-length-check.md',
      description:
        'Disallow an array length check before some(), every() or for…of, which already handle an empty array',
    },
    messages: {
      someGuard: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless length check',
        description:
          'The non-empty check is useless: Array#some() returns false for an empty array',
        severity: 'LOW',
        fix: 'Remove the length check and keep the some() call',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-length-check.md',
      }),
      everyGuard: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless length check',
        description:
          'The empty check is useless: Array#every() returns true for an empty array',
        severity: 'LOW',
        fix: 'Remove the length check and keep the every() call',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-length-check.md',
      }),
      forOfGuard: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless length check',
        description:
          'The non-empty check is useless: for…of does not iterate an empty array',
        severity: 'LOW',
        fix: 'Remove the if statement and keep the loop',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-length-check.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (node.operator !== '&&' && node.operator !== '||') return;
        const nonEmptyAnd = node.operator === '&&';
        // `x && a.length > 0 && a.some(f)` nests the check one level down.
        const candidate =
          node.left.type === AST_NODE_TYPES.LogicalExpression &&
          node.left.operator === node.operator
            ? node.left.right
            : node.left;
        const guard = lengthGuard(candidate);
        // `&&` pairs a non-empty check with some(), `||` an empty check with every().
        if (!guard || guard.empty === nonEmptyAnd) return;
        const array = callbackCall(node.right, nonEmptyAnd ? 'some' : 'every');
        if (
          !array ||
          array.name !== guard.array.name ||
          !isArrayVariable(variableOf(guard.array, context.sourceCode))
        )
          return;
        context.report({
          node: candidate,
          messageId: nonEmptyAnd ? 'someGuard' : 'everyGuard',
        });
      },
      IfStatement(node: TSESTree.IfStatement) {
        if (node.alternate) return;
        const guard = lengthGuard(node.test);
        const statement = singleStatement(node.consequent);
        if (
          !guard ||
          guard.empty ||
          statement?.type !== AST_NODE_TYPES.ForOfStatement
        )
          return;
        const right = unwrapTypeSyntax(statement.right);
        const array = variableOf(guard.array, context.sourceCode);
        if (
          right.type !== AST_NODE_TYPES.Identifier ||
          variableOf(right, context.sourceCode) !== array ||
          !isArrayVariable(array)
        )
          return;
        context.report({ node: node.test, messageId: 'forOfGuard' });
      },
    };
  },
});
