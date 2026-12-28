/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  resolveModuleBinding,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

import { constInitializerOf } from './const-value';

/**
 * The function `util.promisify` wraps to make this callee, or null.
 *
 * `promisify(exec)(cmd)` and `const run = promisify(exec); run(cmd)` both answer
 * `exec`. promisify drops only the trailing callback, so the argument positions
 * a rule reads stay the same.
 */
export function promisifiedFunction(
  sourceCode: TSESLint.SourceCode,
  callee: TSESTree.Node,
): TSESTree.Node | null {
  let call = unwrapTypeSyntax(callee);
  if (call.type === AST_NODE_TYPES.Identifier) {
    const init = constInitializerOf(sourceCode, call);
    if (init === null) return null;
    call = unwrapTypeSyntax(init);
  }
  if (call.type !== AST_NODE_TYPES.CallExpression) return null;
  const binding = resolveModuleBinding(call.callee, sourceCode.getScope(call));
  return binding?.module === 'util' && binding.path.at(-1) === 'promisify'
    ? (call.arguments[0] ?? null)
    : null;
}
