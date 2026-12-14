/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Shared reading of a Node core call: which export does the callee resolve to,
 * and what does its options object say?
 *
 * Both answers are decided by structure. The callee is traced to its module
 * through the binding (so a renamed import, a destructured `require` and a
 * `node:` specifier all count, and a local that shares the name does not). The
 * options object is read by the API-defined key, one `const` hop deep.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  objectKeyName,
  resolveModuleBinding,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

import { constInitializerOf } from './const-value';

/**
 * The export of `module` a call reaches (`'exec'`), or null.
 *
 * `fs` is also reached through `fs.promises` and `fs/promises`; pass the
 * module's own spellings in `aliases` (`{ 'fs/promises': 'fs' }` maps the
 * promise API onto the same export names).
 */
export function exportName(
  callee: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  module: string,
  aliases: Readonly<Record<string, string>> = {},
): string | null {
  const binding = resolveModuleBinding(callee, scope, { equivalents: aliases });
  if (binding?.module !== module) return null;
  const path = binding.path;
  if (path.length === 1) return path[0];
  // `fs.promises.writeFile` is the same export as `fs/promises`' `writeFile`.
  if (module === 'fs' && path.length === 2 && path[0] === 'promises') {
    return path[1];
  }
  return null;
}

/** `fs`'s functions, however reached: `fs`, `fs.promises` or `fs/promises`. */
export function fsFunctionName(
  callee: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): string | null {
  return exportName(callee, scope, 'fs', { 'fs/promises': 'fs' });
}

/** The object literal this argument is, directly or through one `const`. */
export function objectArgument(
  sourceCode: TSESLint.SourceCode,
  node: TSESTree.Node | undefined,
): TSESTree.ObjectExpression | null {
  if (node === undefined) return null;
  const inner = unwrapTypeSyntax(node);
  if (inner.type === AST_NODE_TYPES.ObjectExpression) return inner;
  if (inner.type !== AST_NODE_TYPES.Identifier) return null;
  const init = constInitializerOf(sourceCode, inner);
  return init !== null && init.type === AST_NODE_TYPES.ObjectExpression
    ? init
    : null;
}

/**
 * The property of `object` named `key`, or null.
 *
 * Null as well when the object contains a spread: `{ mode: 0o600, ...opts }`
 * can have its `mode` replaced by `opts`, and a rule that cannot see the final
 * value stays quiet.
 */
export function optionProperty(
  object: TSESTree.ObjectExpression,
  key: string,
): TSESTree.Property | null {
  let found: TSESTree.Property | null = null;
  for (const property of object.properties) {
    if (property.type === AST_NODE_TYPES.SpreadElement) return null;
    if (objectKeyName(property) === key) found = property;
  }
  return found;
}
