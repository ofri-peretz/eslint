/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferAggregateError';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-aggregate-error.md';

const BUILTIN_ERRORS = new Set([
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'ReferenceError',
  'EvalError',
  'URIError',
]);

/** True when `name` is not declared in any enclosing scope (so it is the global). */
function isGlobal(scope: TSESLint.Scope.Scope | null, name: string): boolean {
  for (let s = scope; s; s = s.upper) {
    const v = s.set.get(name);
    if (v && v.defs.length > 0) return false;
  }
  return true;
}

function findVariable(scope: TSESLint.Scope.Scope | null, name: string) {
  for (let s = scope; s; s = s.upper) {
    const v = s.set.get(name);
    if (v) return v;
  }
  return null;
}

/** `Error[]`, `TypeError[]`, `Array<Error>`, `readonly Error[]` with built-in element types. */
function isErrorArrayType(
  type: TSESTree.TypeNode,
  scope: TSESLint.Scope.Scope | null,
): boolean {
  const isBuiltin = (t: TSESTree.TypeNode) =>
    t.type === 'TSTypeReference' &&
    t.typeName.type === 'Identifier' &&
    BUILTIN_ERRORS.has(t.typeName.name) &&
    isGlobal(scope, t.typeName.name);
  if (type.type === 'TSTypeOperator' && type.typeAnnotation)
    return isErrorArrayType(type.typeAnnotation, scope);
  if (type.type === 'TSArrayType') return isBuiltin(type.elementType);
  if (
    type.type === 'TSTypeReference' &&
    type.typeName.type === 'Identifier' &&
    (type.typeName.name === 'Array' ||
      type.typeName.name === 'ReadonlyArray') &&
    isGlobal(scope, type.typeName.name)
  ) {
    const params = type.typeArguments?.params;
    return params?.length === 1 && isBuiltin(params[0]);
  }
  return false;
}

function isNumber(node: TSESTree.Node, n: number): boolean {
  return node.type === 'Literal' && node.value === n;
}

/** Returns the array identifier when `test` says "this array is not empty". */
function nonEmptyArray(test: TSESTree.Expression): TSESTree.Identifier | null {
  const lengthOf = (n: TSESTree.Node): TSESTree.Identifier | null =>
    n.type === 'MemberExpression' &&
    !n.optional &&
    n.object.type === 'Identifier' &&
    propertyName(n) === 'length'
      ? n.object
      : null;
  if (test.type === 'BinaryExpression') {
    const l = lengthOf(test.left);
    if (l) {
      if (
        (test.operator === '>' && isNumber(test.right, 0)) ||
        ((test.operator === '!==' || test.operator === '!=') &&
          isNumber(test.right, 0)) ||
        (test.operator === '>=' && isNumber(test.right, 1))
      )
        return l;
      return null;
    }
    const r = lengthOf(test.right);
    if (
      (test.operator === '<' && isNumber(test.left, 0)) ||
      ((test.operator === '!==' || test.operator === '!=') &&
        isNumber(test.left, 0)) ||
      (test.operator === '<=' && isNumber(test.left, 1))
    )
      return r;
    return null;
  }
  return lengthOf(test);
}

export const preferAggregateError = createRule<RuleOptions, MessageIds>({
  name: 'prefer-aggregate-error',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `AggregateError` when throwing a collected array of errors',
    },
    messages: {
      preferAggregateError: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'collected errors thrown as a plain Error',
        description:
          'A non-empty array of `Error` values is checked and then a generic `Error` is thrown, so the collected errors are lost behind the message',
        severity: 'LOW',
        fix: 'Throw `new AggregateError(errors, message)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      IfStatement(node: TSESTree.IfStatement) {
        if (node.alternate) return;
        let stmt: TSESTree.Statement = node.consequent;
        if (stmt.type === 'BlockStatement') {
          if (stmt.body.length !== 1) return;
          stmt = stmt.body[0];
        }
        if (stmt.type !== 'ThrowStatement') return;
        const thrown = stmt.argument;
        if (
          thrown.type !== 'NewExpression' ||
          thrown.callee.type !== 'Identifier' ||
          thrown.callee.name !== 'Error' ||
          thrown.arguments.length > 2 ||
          thrown.arguments.some((a) => a.type === 'SpreadElement')
        )
          return;

        const arr = nonEmptyArray(node.test);
        if (!arr) return;
        const scope = context.sourceCode.getScope(node);
        if (!isGlobal(scope, 'Error') || !isGlobal(scope, 'AggregateError'))
          return;
        const def = findVariable(scope, arr.name)?.defs[0];
        if (!def) return;
        const annotation = (def.name as TSESTree.Identifier).typeAnnotation
          ?.typeAnnotation;
        if (!annotation || !isErrorArrayType(annotation, scope)) return;

        context.report({
          node: thrown,
          messageId: 'preferAggregateError',
          fix(fixer) {
            const sc = context.sourceCode;
            const args = [
              arr.name,
              ...thrown.arguments.map((a) => sc.getText(a)),
            ];
            return fixer.replaceText(
              thrown,
              `new AggregateError(${args.join(', ')})`,
            );
          },
        });
      },
    };
  },
});
