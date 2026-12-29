/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, propertyName } from '@interlace/eslint-devkit';
import { type SourceCode, bindingOf } from './test-ast';

const PACKAGE =
  /^@testing-library\/(?:dom|react|vue|angular|svelte|preact|marko|react-native)(\/.*)?$/;

/** Is this expression the Testing Library export called `name`? */
export function isTestingLibrary(
  sourceCode: SourceCode,
  node: TSESTree.Node,
  name: string,
  { namespace = true, subpath = true } = {},
): boolean {
  const matches = (module: string | null): boolean => {
    const found = module === null ? null : PACKAGE.exec(module);
    return !!found && (subpath || !found[1]);
  };
  if (node.type === AST_NODE_TYPES.Identifier) {
    const binding = bindingOf(sourceCode, node);
    return matches(binding.module) && binding.imported === name;
  }
  if (
    !namespace ||
    node.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(node) !== name ||
    node.object.type !== AST_NODE_TYPES.Identifier
  )
    return false;
  const binding = bindingOf(sourceCode, node.object);
  return matches(binding.module) && binding.imported === '*';
}
