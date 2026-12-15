/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Shared by the array-method rules (`require-join-separator`,
 * `no-confusing-array-splice`, `no-confusing-array-with`,
 * `no-array-push-result`): a receiver the source proves is, or is not, an
 * array, so a same-named method on something else is left alone.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, followConst } from '@interlace/eslint-devkit';

// @vocabulary ECMAScript constructors whose instances carry the Array methods
const ARRAY_CONSTRUCTORS = new Set([
  'Array',
  'Int8Array',
  'Uint8Array',
  'Uint8ClampedArray',
  'Int16Array',
  'Uint16Array',
  'Int32Array',
  'Uint32Array',
  'Float16Array',
  'Float32Array',
  'Float64Array',
  'BigInt64Array',
  'BigUint64Array',
]);

/** `{}`, a literal, a function, a class or `new Set()`, after following consts. */
export function knownNotArray(
  receiver: TSESTree.Node,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const n = followConst(receiver, sourceCode);
  switch (n.type) {
    case AST_NODE_TYPES.ObjectExpression:
    case AST_NODE_TYPES.Literal:
    case AST_NODE_TYPES.TemplateLiteral:
    case AST_NODE_TYPES.ArrowFunctionExpression:
    case AST_NODE_TYPES.FunctionExpression:
    case AST_NODE_TYPES.ClassExpression:
      return true;
    case AST_NODE_TYPES.NewExpression:
      return !(
        n.callee.type === AST_NODE_TYPES.Identifier &&
        ARRAY_CONSTRUCTORS.has(n.callee.name)
      );
    default:
      return false;
  }
}

/** `[...]`, `new Array(...)` or `Array(...)`, after following consts. */
export function knownArray(
  receiver: TSESTree.Node,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const n = followConst(receiver, sourceCode);
  if (n.type === AST_NODE_TYPES.ArrayExpression) return true;
  return (
    (n.type === AST_NODE_TYPES.NewExpression ||
      n.type === AST_NODE_TYPES.CallExpression) &&
    n.callee.type === AST_NODE_TYPES.Identifier &&
    n.callee.name === 'Array'
  );
}
