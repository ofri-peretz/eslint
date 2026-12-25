/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Shared helpers for the array rules: matching `receiver.method(args)`, judging
 * whether a callback is safe to run fewer times, and asking the type checker
 * (when the file has types) whether a receiver can be an array at all.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  getParserServices,
  hasParserServices,
  isAnyType,
  isUnknownType,
  propertyName,
} from '@interlace/eslint-devkit';

export interface MethodCall {
  call: TSESTree.CallExpression;
  member: TSESTree.MemberExpression;
  object: TSESTree.Expression;
  name: string;
  args: TSESTree.CallExpressionArgument[];
}

/** `object.name(args)` with no optional call or optional member. */
export function methodCall(
  node: TSESTree.Node | null | undefined,
  names?: readonly string[],
): MethodCall | null {
  if (
    !node ||
    node.type !== 'CallExpression' ||
    node.optional ||
    node.callee.type !== 'MemberExpression' ||
    node.callee.optional ||
    node.callee.object.type === 'Super'
  )
    return null;
  const name = propertyName(node.callee);
  if (name === null || (names && !names.includes(name))) return null;
  return {
    call: node,
    member: node.callee,
    object: node.callee.object,
    name,
    args: node.arguments,
  };
}

const SIDE_EFFECT_TYPES = new Set([
  'CallExpression',
  'NewExpression',
  'TaggedTemplateExpression',
  'AssignmentExpression',
  'UpdateExpression',
  'AwaitExpression',
  'YieldExpression',
  'ImportExpression',
]);

/** True when the subtree could do something observable that stopping early (or running once) would change. */
export function hasSideEffects(node: TSESTree.Node): boolean {
  if (SIDE_EFFECT_TYPES.has(node.type)) return true;
  if (node.type === 'UnaryExpression' && node.operator === 'delete')
    return true;
  for (const key of Object.keys(node)) {
    if (key === 'parent') continue;
    const v = (node as unknown as Record<string, unknown>)[key];
    for (const k of Array.isArray(v) ? v : [v]) {
      const type = (k as { type?: unknown } | null | undefined)?.type;
      if (typeof type === 'string' && hasSideEffects(k as TSESTree.Node))
        return true;
    }
  }
  return false;
}

export type InlineFunction =
  TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression;

/** A synchronous inline function expression, or null. */
export function inlineFunction(
  node: TSESTree.Node | undefined,
): InlineFunction | null {
  if (
    node &&
    (node.type === 'ArrowFunctionExpression' ||
      node.type === 'FunctionExpression') &&
    !node.async &&
    !node.generator
  )
    return node;
  return null;
}

/** An inline callback whose body does nothing observable. */
export function isPureInlineCallback(node: TSESTree.Node | undefined): boolean {
  const fn = inlineFunction(node);
  return fn !== null && !hasSideEffects(fn.body);
}

/** The single returned expression of a function: its expression body, or `return x;` as the only statement. */
export function returnedExpression(
  fn: InlineFunction,
): TSESTree.Expression | null {
  if (fn.body.type !== 'BlockStatement') return fn.body;
  const [only, ...rest] = fn.body.body;
  if (rest.length > 0 || only?.type !== 'ReturnStatement') return null;
  return only.argument;
}

/** Does `root` mention the identifier `name`? Over-approximates (any Identifier of that name). */
export function mentions(root: TSESTree.Node, name: string): boolean {
  if (root.type === 'Identifier' && root.name === name) return true;
  for (const key of Object.keys(root)) {
    if (key === 'parent') continue;
    const v = (root as unknown as Record<string, unknown>)[key];
    for (const k of Array.isArray(v) ? v : [v]) {
      const type = (k as { type?: unknown } | null | undefined)?.type;
      if (typeof type === 'string' && mentions(k as TSESTree.Node, name))
        return true;
    }
  }
  return false;
}

/** Does `fn` (or anything inside it) use `arguments`, `this` or `super`? */
export function usesFunctionContext(fn: InlineFunction): boolean {
  const visit = (n: TSESTree.Node): boolean => {
    if (n.type === 'ThisExpression' || n.type === 'Super') return true;
    if (n.type === 'Identifier' && n.name === 'arguments') return true;
    for (const key of Object.keys(n)) {
      if (key === 'parent') continue;
      const v = (n as unknown as Record<string, unknown>)[key];
      for (const k of Array.isArray(v) ? v : [v]) {
        const type = (k as { type?: unknown } | null | undefined)?.type;
        if (typeof type === 'string' && visit(k as TSESTree.Node)) return true;
      }
    }
    return false;
  };
  return visit(fn.body) || fn.params.some(visit);
}

/**
 * With types: can `node` be an array? `false` only when the checker proves it
 * is something else (a `Set`, a custom collection, a string). Without types, or
 * for `any` / `unknown`, nothing is proven, so the answer is `true`.
 */
export function mayBeArray(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
  node: TSESTree.Node,
): boolean {
  const kind = arrayKind(context, node);
  return kind !== 'other';
}

/** With types: is `node` proven to be an array or tuple (every union member)? Without types: only a literal or a clearly-array expression. */
export function isProvenArray(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
  node: TSESTree.Node,
): boolean {
  const kind = arrayKind(context, node);
  if (kind === 'array') return true;
  if (kind === 'other') return false;
  return structurallyArray(context, node);
}

function arrayKind(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
  node: TSESTree.Node,
): 'array' | 'other' | 'unknown' {
  if (!hasParserServices(context as never)) return 'unknown';
  const services = getParserServices(context as never);
  const checker = services.program!.getTypeChecker();
  const type = checker.getTypeAtLocation(
    services.esTreeNodeToTSNodeMap.get(node),
  );
  const members = type.isUnion() ? type.types : [type];
  if (members.some((m) => isAnyType(m) || isUnknownType(m))) return 'unknown';
  const all = members.every((m) => {
    const apparent = checker.getApparentType(m);
    return checker.isArrayType(apparent) || checker.isTupleType(apparent);
  });
  return all ? 'array' : 'other';
}

/** No types: an array literal, `Array.from/of(...)`, or a never-reassigned `const` initialised with one. */
function structurallyArray(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
  node: TSESTree.Node,
  depth = 0,
): boolean {
  if (depth > 3) return false;
  if (node.type === 'ArrayExpression') return true;
  if (node.type === 'TSAsExpression' || node.type === 'TSNonNullExpression')
    return structurallyArray(context, node.expression, depth + 1);
  const call = methodCall(node, ['from', 'of']);
  if (call && call.object.type === 'Identifier' && call.object.name === 'Array')
    return true;
  if (node.type !== 'Identifier') return false;
  let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(node);
  while (scope) {
    const variable = scope.set.get(node.name);
    if (variable) {
      const [def] = variable.defs;
      return (
        variable.defs.length === 1 &&
        def.type === 'Variable' &&
        def.parent?.type === 'VariableDeclaration' &&
        def.parent.kind === 'const' &&
        def.node.init !== null &&
        def.node.id.type === 'Identifier' &&
        structurallyArray(context, def.node.init, depth + 1)
      );
    }
    scope = scope.upper;
  }
  return false;
}

/** Remove a trailing member chain from the fixer's point of view: text of `node`. */
export const textOf = (
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
  node: TSESTree.Node,
): string => context.sourceCode.getText(node);
