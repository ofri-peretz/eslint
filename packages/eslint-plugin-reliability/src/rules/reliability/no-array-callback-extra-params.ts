/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-array-callback-extra-params
 * `['1', '2', '3'].map(parseInt)` is `[1, NaN, NaN]`: `map` calls its callback
 * as `(value, index, array)`, so `parseInt` reads the index as its radix. The
 * same happens to any function whose second parameter is optional. Reported: a
 * function passed by reference (not an inline arrow) to `every` / `filter` /
 * `find` / `findIndex` / `findLast` / `findLastIndex` / `flatMap` / `forEach` /
 * `map` / `some` on a proven array, or to `Array.from`, when its second
 * parameter is optional and is not a number, so it was never meant to receive
 * the index (or when it is the global `parseInt`, whose `radix` is a number
 * that the index silently fills). The checker reads the signature when the
 * parser has a program; otherwise a function declared in this file is read.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  followConst,
  formatLLMMessage,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  isAnyType,
  isGlobalReference,
  isNumberType,
  isUnknownType,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import type * as ts from 'typescript';
import { isArrayStaticCall, isProvenArray } from '../../lib/array-type';

type MessageIds = 'extraParameter';
type RuleOptions = [];
type Fn =
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionExpression
  | TSESTree.FunctionDeclaration;

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-array-callback-extra-params.md';

// @vocabulary the ECMAScript Array methods that call back as (value, index, array)
const INDEXED_METHODS = new Set([
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'flatMap',
  'forEach',
  'map',
  'some',
]);
// @vocabulary the ECMAScript Array factory that calls back as (value, index)
const INDEXED_STATICS = new Set(['from']);

/** Type annotations that cannot hold an index: not `number`, `any` or a reference. */
const NON_NUMBER_ANNOTATIONS = new Set<string>([
  AST_NODE_TYPES.TSStringKeyword,
  AST_NODE_TYPES.TSBooleanKeyword,
  AST_NODE_TYPES.TSTypeLiteral,
  AST_NODE_TYPES.TSArrayType,
  AST_NODE_TYPES.TSFunctionType,
]);

const OPTIONAL_PARAM = 'its optional second parameter takes it';

const isFn = (n: TSESTree.Node): n is Fn =>
  n.type === AST_NODE_TYPES.ArrowFunctionExpression ||
  n.type === AST_NODE_TYPES.FunctionExpression ||
  n.type === AST_NODE_TYPES.FunctionDeclaration;

/** A default value that is certainly not a number. */
function nonNumberValue(e: TSESTree.Node): boolean {
  switch (e.type) {
    case AST_NODE_TYPES.Literal:
      return typeof e.value !== 'number';
    case AST_NODE_TYPES.ObjectExpression:
    case AST_NODE_TYPES.ArrayExpression:
    case AST_NODE_TYPES.TemplateLiteral:
    case AST_NODE_TYPES.ArrowFunctionExpression:
    case AST_NODE_TYPES.FunctionExpression:
      return true;
    default:
      return false;
  }
}

export const noArrayCallbackExtraParams = createRule<RuleOptions, MessageIds>({
  name: 'no-array-callback-extra-params',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow passing a function with an optional non-number second parameter, or `parseInt`, straight to an array method that fills it with the index',
    },
    messages: {
      extraParameter: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Callback receives the index',
        description:
          '`{{method}}` passes the index as the second argument to `{{callback}}`, and {{reason}}',
        severity: 'HIGH',
        fix: 'Wrap it so only the value is passed: `(x) => {{callback}}(x)`',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The global `parseInt` or `Number.parseInt`: its `radix` takes the index. */
    function isParseInt(cb: TSESTree.Node): boolean {
      if (cb.type === AST_NODE_TYPES.Identifier)
        return (
          cb.name === 'parseInt' && isGlobalReference(cb, context.sourceCode)
        );
      return (
        cb.type === AST_NODE_TYPES.MemberExpression &&
        cb.object.type === AST_NODE_TYPES.Identifier &&
        cb.object.name === 'Number' &&
        isGlobalReference(cb.object, context.sourceCode) &&
        propertyName(cb) === 'parseInt'
      );
    }

    /** The function a reference names in this file: a declaration or a once-assigned const. */
    function declaredFunction(cb: TSESTree.Node): Fn | undefined {
      const n = followConst(cb, context.sourceCode);
      if (isFn(n)) return n;
      if (n.type !== AST_NODE_TYPES.Identifier) return undefined;
      const def = variableOf(n, context.sourceCode)?.defs[0];
      return def?.type === 'FunctionName' &&
        def.node.type === AST_NODE_TYPES.FunctionDeclaration
        ? def.node
        : undefined;
    }

    /** Syntax only: the second parameter has a default or annotation that is no number. */
    function secondParamIsNotIndex(fn: Fn): boolean {
      const p = fn.params[1];
      if (p?.type === AST_NODE_TYPES.AssignmentPattern) {
        const ann =
          p.left.type === AST_NODE_TYPES.Identifier
            ? p.left.typeAnnotation?.typeAnnotation
            : undefined;
        return ann
          ? NON_NUMBER_ANNOTATIONS.has(ann.type)
          : nonNumberValue(p.right);
      }
      return (
        p?.type === AST_NODE_TYPES.Identifier &&
        p.optional &&
        !!p.typeAnnotation &&
        NON_NUMBER_ANNOTATIONS.has(p.typeAnnotation.typeAnnotation.type)
      );
    }

    /** The checker: a single signature whose second parameter is optional and not a number. */
    function typedSecondParamIsNotIndex(cb: TSESTree.Node): boolean {
      const services = getParserServices(context);
      // `hasParserServices` already proved the program exists
      const checker = (services.program as ts.Program).getTypeChecker();
      const signatures = getTypeOfNode(cb, services).getCallSignatures();
      if (signatures.length !== 1) return false;
      const decl = signatures[0].getParameters()[1]?.valueDeclaration as
        | ts.ParameterDeclaration
        | undefined;
      if (!decl || !checker.isOptionalParameter(decl)) return false;
      const declared = checker.getTypeAtLocation(decl);
      // `unknown` becomes `{}` once null and undefined are removed, so ask first
      if (isAnyType(declared) || isUnknownType(declared)) return false;
      return !isNumberType(checker.getNonNullableType(declared));
    }

    function check(cb: TSESTree.CallExpressionArgument, method: string): void {
      if (cb.type === AST_NODE_TYPES.SpreadElement) return;
      const target = unwrapTypeSyntax(cb);
      let reason: string | undefined;
      if (isParseInt(target)) reason = '`parseInt` reads it as the radix';
      else if (hasParserServices(context))
        reason = typedSecondParamIsNotIndex(target)
          ? OPTIONAL_PARAM
          : undefined;
      else {
        const fn = declaredFunction(target);
        reason = fn && secondParamIsNotIndex(fn) ? OPTIONAL_PARAM : undefined;
      }
      if (reason === undefined) return;
      context.report({
        node: cb,
        messageId: 'extraParameter',
        data: { method, callback: context.sourceCode.getText(target), reason },
      });
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional
        )
          return;
        const method = propertyName(callee);
        if (method === null) return;
        if (isArrayStaticCall(node, INDEXED_STATICS, context.sourceCode)) {
          const cb = node.arguments[1];
          if (cb) check(cb, `Array.${method}`);
          return;
        }
        const cb = node.arguments[0];
        if (
          cb &&
          INDEXED_METHODS.has(method) &&
          isProvenArray(callee.object, context)
        )
          check(cb, method);
      },
    };
  },
});
