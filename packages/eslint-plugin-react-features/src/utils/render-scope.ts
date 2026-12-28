/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Shared questions about "what runs during render", decided by binding.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  isFunctionNode,
  resolveModuleBinding,
  variableOf,
} from '@interlace/eslint-devkit';
import { reactExport } from './react-api';

type SourceCode = Readonly<TSESLint.SourceCode>;
export type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

/** The closest function around `node`, or `null` at module level. */
export function nearestFunction(node: TSESTree.Node): FunctionNode | null {
  for (let p = node.parent; p; p = p.parent) {
    if (isFunctionNode(p)) return p;
  }
  return null;
}

/** React's export `name`, proven by import / require (or the UMD `React.x` global). */
export function isImportedReact(
  node: TSESTree.Node,
  sourceCode: SourceCode,
  name: string,
): boolean {
  const found = reactExport(node, sourceCode.getScope(node));
  return found?.module === 'react' && found.name === name;
}

const LODASH_MODULES: ReadonlySet<string> = new Set([
  'lodash',
  'lodash-es',
  'underscore',
]);

/**
 * The lodash / underscore function `node` names (`_.memoize`, `lodash/memoize`,
 * `{ memoize } from 'lodash-es'`), or `null`.
 */
export function lodashExport(
  node: TSESTree.Node,
  sourceCode: SourceCode,
): string | null {
  const binding = resolveModuleBinding(node, sourceCode.getScope(node));
  if (!binding) return null;
  const [module, name, ...rest] = [
    ...binding.module.split('/'),
    ...binding.path,
  ];
  return LODASH_MODULES.has(module) && rest.length === 0
    ? (name ?? null)
    : null;
}

/** The function an expression stands for, following once-written bindings. */
export function resolveFunction(
  node: TSESTree.Node,
  sourceCode: SourceCode,
  seen: Set<TSESLint.Scope.Variable> = new Set(),
): FunctionNode | null {
  if (isFunctionNode(node)) return node;
  if (node.type !== AST_NODE_TYPES.Identifier) return null;
  const variable = variableOf(node, sourceCode);
  if (!variable || seen.has(variable)) return null;
  seen.add(variable);
  if (variable.defs.length === 1 && variable.defs[0].type === 'FunctionName') {
    const declared = variable.defs[0].node as TSESTree.Node;
    return isFunctionNode(declared) ? declared : null;
  }
  const writes = variable.references.filter((r) => r.isWrite());
  const written = writes.length === 1 ? writes[0].writeExpr : null;
  return written ? resolveFunction(written, sourceCode, seen) : null;
}

/**
 * For a setter identifier: the `const [state, setter] = useState(…)` that
 * declared it, or `null`.
 */
export function statePair(
  setter: TSESTree.Identifier,
  sourceCode: SourceCode,
): {
  declarator: TSESTree.VariableDeclarator;
  init: TSESTree.CallExpression;
  state: TSESTree.Identifier;
} | null {
  const def = variableOf(setter, sourceCode)?.defs[0];
  if (def?.type !== 'Variable') return null;
  const declarator = def.node;
  const { id, init } = declarator;
  if (
    id.type !== AST_NODE_TYPES.ArrayPattern ||
    id.elements.length !== 2 ||
    init?.type !== AST_NODE_TYPES.CallExpression
  )
    return null;
  const [state, second] = id.elements;
  if (state?.type !== AST_NODE_TYPES.Identifier || second !== def.name)
    return null;
  return isImportedReact(init.callee, sourceCode, 'useState')
    ? { declarator, init, state }
    : null;
}
