/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/** "Is this node an assertion?" across the libraries the rules understand. */
import type { TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, propertyName } from '@interlace/eslint-devkit';
import {
  type SourceCode,
  assertCallOf,
  bindingOf,
  chainOf,
  importsAny,
  localFunction,
  some,
  isFunction,
} from './test-ast';

const EXPECTS = new Set([
  'expect',
  'expectAsync',
  'expectTypeOf',
  'expectObservable',
  'expectSubscriptions',
]);
const CDK = new Set(['aws-cdk-lib/assertions']);

/** Library whose assertion also works in a plain script, or a runner's. */
export type Execution = 'script' | 'runner';

/** Which kind of assertion this call (the outermost matcher call) is. */
export function assertionExecution(
  sourceCode: SourceCode,
  node: TSESTree.CallExpression,
): Execution | null {
  if (assertCallOf(sourceCode, node)) return 'script';
  const chain = chainOf(node.callee);
  if (!chain) return null;
  const { root, names } = chain;
  const binding = bindingOf(sourceCode, root);
  const { module } = binding;
  const name = module === null ? root.name : binding.imported;
  if (EXPECTS.has(name) && !(module === null && binding.local)) {
    if (names.length === 0) return null;
    // `expect.extend(...)`, `expect.any(String)` configure or describe.
    if (
      node.callee.type === AST_NODE_TYPES.MemberExpression &&
      node.callee.object.type === AST_NODE_TYPES.Identifier
    )
      return names[0] === 'assertions' ||
        names[0] === 'hasAssertions' ||
        names[0] === 'fail' ||
        names[0] === 'unreachable'
        ? 'runner'
        : null;
    return module === 'chai' ? 'script' : 'runner';
  }
  if (root.name === 'cy' && !binding.local)
    return names.includes('should') || names.includes('and') ? 'runner' : null;
  if (module === 'sinon') return names.includes('assert') ? 'script' : null;
  if (module === 'supertest') return names.includes('expect') ? 'script' : null;
  if (names.includes('should'))
    return names.at(-1) !== 'should' ? 'script' : null;
  // `t.assert.equal(...)` inside node:test, AVA and friends.
  if (names[0] === 'assert' && names.length > 1) return 'script';
  if (
    importsAny(sourceCode.ast, CDK) &&
    /^(has[A-Z]|resourceCountIs$|templateMatches$|resourcePropertiesCountIs$|hasNo)/.test(
      names.at(-1) as string,
    )
  )
    return 'script';
  return null;
}

/** `expect(x).to.be.true`: a chai assertion that is a property, not a call. */
function isPropertyAssertion(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): boolean {
  if (
    node.type !== AST_NODE_TYPES.MemberExpression ||
    !/^(Arguments|NaN|arguments|empty|exist|extensible|false|finite|frozen|null|ok|sealed|true|undefined)$/.test(
      propertyName(node)!,
    )
  )
    return false;
  const chain = chainOf(node);
  return (
    !!chain &&
    (chain.names.includes('should') ||
      (chain.root.name === 'expect' && chain.names.includes('to')))
  );
}

export const isAssertion = (
  sourceCode: SourceCode,
  node: TSESTree.Node,
): boolean =>
  node.type === AST_NODE_TYPES.CallExpression
    ? assertionExecution(sourceCode, node) !== null
    : isPropertyAssertion(sourceCode, node);

/**
 * Does running this node assert something? Follows calls to functions declared
 * in the same file, and callbacks written inline.
 */
export function asserts(
  sourceCode: SourceCode,
  node: TSESTree.Node,
  followExternal: (call: TSESTree.CallExpression) => boolean,
  seen = new Set<TSESTree.Node>(),
): boolean {
  if (seen.has(node)) return false;
  seen.add(node);
  return some(sourceCode, node, (child) => {
    if (isAssertion(sourceCode, child)) return true;
    if (child.type !== AST_NODE_TYPES.CallExpression) return false;
    const local = localFunction(sourceCode, child.callee);
    if (local) return asserts(sourceCode, local.body, followExternal, seen);
    // `rows.forEach(checkRow)` runs the named function too.
    const passed = child.arguments.some((argument) => {
      const fn = localFunction(sourceCode, argument);
      return (
        isFunction(fn) && asserts(sourceCode, fn.body, followExternal, seen)
      );
    });
    return passed || followExternal(child);
  });
}
