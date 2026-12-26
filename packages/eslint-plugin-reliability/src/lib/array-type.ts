/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Shared by the array-method rules that must be sure a receiver IS an array
 * before they speak (`no-shared-array-mutation`, `no-ignored-array-this-argument`,
 * `no-array-callback-extra-params`): `.sort`, `.map` and `.forEach` all exist
 * on things that are not arrays, and a rule that guesses from the method name
 * alone reports a lodash chain or an observable.
 *
 * With a TypeScript program the checker decides. Without one, only what the
 * file itself proves counts: an array literal, `Array.from()`, or a binding
 * annotated `T[]` / `Array<T>` / `readonly T[]`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  followConst,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  isGlobalReference,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import type * as ts from 'typescript';
import { knownArray } from './array-receiver';

type Ctx = Readonly<TSESLint.RuleContext<string, readonly unknown[]>>;

const ARRAY_TYPE_NAMES = new Set(['Array', 'ReadonlyArray']);

/** `T[]`, `[A, B]`, `Array<T>`, `ReadonlyArray<T>` or `readonly T[]`. */
function isArrayTypeNode(t: TSESTree.TypeNode): boolean {
  switch (t.type) {
    case AST_NODE_TYPES.TSArrayType:
    case AST_NODE_TYPES.TSTupleType:
      return true;
    case AST_NODE_TYPES.TSTypeOperator:
      return !!t.typeAnnotation && isArrayTypeNode(t.typeAnnotation);
    case AST_NODE_TYPES.TSTypeReference:
      return (
        t.typeName.type === AST_NODE_TYPES.Identifier &&
        ARRAY_TYPE_NAMES.has(t.typeName.name)
      );
    default:
      return false;
  }
}

/** `Array.from(...)` / `Array.of(...)` on the global `Array`. */
function isArrayFactoryCall(
  n: TSESTree.Node,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  if (
    n.type !== AST_NODE_TYPES.CallExpression ||
    n.callee.type !== AST_NODE_TYPES.MemberExpression ||
    n.callee.object.type !== AST_NODE_TYPES.Identifier ||
    n.callee.object.name !== 'Array' ||
    !isGlobalReference(n.callee.object, sourceCode)
  )
    return false;
  const name = propertyName(n.callee);
  return name === 'from' || name === 'of';
}

/** What the file alone proves: a literal, a factory call, or an annotated binding. */
function provenBySyntax(node: TSESTree.Node, ctx: Ctx): boolean {
  const sourceCode = ctx.sourceCode;
  if (knownArray(node, sourceCode)) return true;
  const n = followConst(node, sourceCode);
  if (isArrayFactoryCall(n, sourceCode)) return true;
  if (n.type !== AST_NODE_TYPES.Identifier) return false;
  const name = variableOf(n, sourceCode)?.defs[0]?.name;
  const annotation =
    name?.type === AST_NODE_TYPES.Identifier
      ? name.typeAnnotation?.typeAnnotation
      : undefined;
  return !!annotation && isArrayTypeNode(annotation);
}

/** TypeScript's verdict: an array, a tuple, or a union of only those. */
function provenByType(node: TSESTree.Node, ctx: Ctx): boolean {
  if (!hasParserServices(ctx)) return false;
  const services = getParserServices(ctx);
  // `hasParserServices` already proved the program exists
  const checker = (services.program as ts.Program).getTypeChecker();
  // A class or interface that extends Array is an array too: walk its bases.
  const isArr = (t: ts.Type): boolean => {
    if (checker.isArrayType(t) || checker.isTupleType(t)) return true;
    const target = (t as ts.TypeReference).target ?? t;
    return (
      target.isClassOrInterface() &&
      checker.getBaseTypes(target).some((b) => isArr(b))
    );
  };
  const type = getTypeOfNode(node, services);
  return type.isUnion() ? type.types.every(isArr) : isArr(type);
}

/** `true` only when `node` is an array: by the checker, or by the file's own syntax. */
export function isProvenArray(node: TSESTree.Node, ctx: Ctx): boolean {
  const n = unwrapTypeSyntax(node);
  return provenBySyntax(n, ctx) || provenByType(n, ctx);
}

/** `Array.<name>` on the global `Array`: the callee of `Array.from(...)`. */
export function isArrayStaticCall(
  call: TSESTree.CallExpression,
  names: ReadonlySet<string>,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const c = call.callee;
  if (
    call.optional ||
    c.type !== AST_NODE_TYPES.MemberExpression ||
    c.optional ||
    c.object.type !== AST_NODE_TYPES.Identifier ||
    c.object.name !== 'Array' ||
    !isGlobalReference(c.object, sourceCode)
  )
    return false;
  const name = propertyName(c);
  return name !== null && names.has(name);
}
