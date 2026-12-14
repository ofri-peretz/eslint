/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Shared by `no-write-only-collection` and `no-empty-collection-read`: what a
 * collection constructor looks like, and how a reference to a variable is used.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, propertyName } from '@interlace/eslint-devkit';

const COLLECTIONS = new Set(['Array', 'Map', 'Set', 'WeakMap', 'WeakSet']);

/** True when `name` resolves to no declaration in scope, i.e. the global. */
function isGlobal(scope: TSESLint.Scope.Scope | null, name: string): boolean {
  for (let s = scope; s; s = s.upper) {
    const v = s.set.get(name);
    if (v) return v.defs.length === 0;
  }
  return true;
}

/**
 * `[...]`, `new Array(...)`, `Array(...)`, `new Map(...)`, `new Set(...)`,
 * `new WeakMap()`, `new WeakSet()` (`Map`/`Set` with an argument still count as
 * a collection). With `emptyOnly`, one that holds nothing yet: no elements, or
 * no arguments. `new Array(5)` is a sparse array of length 5, so it is not empty.
 */
export function isCollectionInit(
  node: TSESTree.Node | null | undefined,
  scope: TSESLint.Scope.Scope | null,
  emptyOnly: boolean,
): boolean {
  if (!node) return false;
  if (node.type === AST_NODE_TYPES.ArrayExpression)
    return !emptyOnly || node.elements.length === 0;
  if (
    (node.type === AST_NODE_TYPES.NewExpression ||
      node.type === AST_NODE_TYPES.CallExpression) &&
    node.callee.type === AST_NODE_TYPES.Identifier &&
    COLLECTIONS.has(node.callee.name) &&
    isGlobal(scope, node.callee.name)
  ) {
    return !emptyOnly || node.arguments.length === 0;
  }
  return false;
}

/** The variable's reference that writes `value` into it with `=` or its declarator. */
export function isPlainWrite(ref: TSESLint.Scope.Reference): boolean {
  const parent = ref.identifier.parent;
  return (
    ref.isWrite() &&
    ((parent.type === AST_NODE_TYPES.VariableDeclarator &&
      parent.id === ref.identifier) ||
      (parent.type === AST_NODE_TYPES.AssignmentExpression &&
        parent.operator === '=' &&
        parent.left === ref.identifier))
  );
}

/** The right-hand side of a plain write, or null. */
export function writtenValue(
  ref: TSESLint.Scope.Reference,
): TSESTree.Node | null {
  if (!isPlainWrite(ref)) return null;
  const parent = ref.identifier.parent;
  return parent.type === AST_NODE_TYPES.VariableDeclarator
    ? parent.init
    : (parent as TSESTree.AssignmentExpression).right;
}

/** `x.name` (non-computed) as the callee of a call: the method name, else null. */
export function calledMethod(id: TSESTree.Identifier): string | null {
  const member = id.parent;
  if (member.type !== AST_NODE_TYPES.MemberExpression || member.object !== id)
    return null;
  const call = member.parent;
  return call.type === AST_NODE_TYPES.CallExpression && call.callee === member
    ? propertyName(member)
    : null;
}
