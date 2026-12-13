/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @fileoverview A path guard that every tool in this file passes through.
 *
 * Some servers check every tool's path arguments in one place, by wrapping the
 * registration itself:
 *
 *     server.registerTool = (...args) => {
 *       const handler = args[args.length - 1];
 *       args[args.length - 1] = (input, extra) => { checkPaths(input); return handler(input, extra); };
 *       return register(...args);
 *     };
 *
 * The guard counts when it runs unconditionally on the same `input` the
 * handler gets, reaches `path.relative` from the real `path` module, and can
 * throw. Then, if every registration in the file is on the wrapped receiver
 * and after the wrap, a sink in this file is not reachable with an unchecked
 * path.
 *
 * ponytail: file-level answer; taint does not record its handler. The guard
 * is trusted to check every path field of `input`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { propertyName } from '@interlace/eslint-devkit';
import { lookupVariable } from './tool-registration';

/** Registration methods whose wrapping guards every tool. */
const REGISTRATIONS = new Set(['registerTool', 'tool']);

const FUNCTIONS = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

/** `import path from 'path'`, `const path = require('node:path')`, … */
const PATH_MODULE = /(?:from|require\()\s*['"](?:node:)?path['"]/;

type Source = Readonly<TSESLint.SourceCode>;
type Fn = TSESTree.FunctionLike;

function walk(
  node: TSESTree.Node,
  source: Source,
  visit: (n: TSESTree.Node) => void,
): void {
  visit(node);
  for (const key of source.visitorKeys[node.type] as readonly string[]) {
    const child = (node as unknown as Record<string, unknown>)[key];
    for (const c of Array.isArray(child) ? child : [child])
      if (c) walk(c as TSESTree.Node, source, visit);
  }
}

/** Is `id` bound to the real `path` module? */
function isPathModule(id: TSESTree.Identifier, source: Source): boolean {
  const def = lookupVariable(id.name, source.getScope(id))?.defs[0];
  return def !== undefined && PATH_MODULE.test(source.getText(def.node.parent));
}

/** The function a callee identifier names in this file. */
function functionOf(id: TSESTree.Identifier, source: Source): Fn | undefined {
  const node = lookupVariable(id.name, source.getScope(id))?.defs[0]?.node;
  const fn = node?.type === 'VariableDeclarator' ? node.init : node;
  return fn && FUNCTIONS.has(fn.type) ? (fn as Fn) : undefined;
}

/**
 * Does `fn`, or a function it calls by name, call `path.relative` and throw?
 * ponytail: a named `import { relative }` is not followed; add it when a
 * precision run shows one.
 */
function reachesContainment(
  fn: Fn,
  source: Source,
  seen: Set<Fn>,
  state = { contains: false, throws: false },
): boolean {
  seen.add(fn);
  walk(fn, source, (n) => {
    if (n.type === 'ThrowStatement') state.throws = true;
    if (n.type !== 'CallExpression') return;
    const { callee } = n;
    if (callee.type === 'Identifier') {
      const target = functionOf(callee, source);
      if (target && !seen.has(target))
        reachesContainment(target, source, seen, state);
    } else if (
      callee.type === 'MemberExpression' &&
      callee.object.type === 'Identifier' &&
      propertyName(callee) === 'relative' &&
      isPathModule(callee.object, source)
    )
      state.contains = true;
  });
  return state.contains && state.throws;
}

/**
 * Does this file wrap tool registration so that every handler first passes
 * its arguments to a guard that checks containment?
 * ponytail: called once per file by one rule, so not memoised.
 */
export function hasCentralPathGuard(source: Source): boolean {
  let wrap: { receiver: string; end: number } | undefined;
  const registrations: TSESTree.MemberExpression[] = [];
  walk(source.ast, source, (n) => {
    if (
      n.type === 'CallExpression' &&
      n.callee.type === 'MemberExpression' &&
      REGISTRATIONS.has(propertyName(n.callee) ?? '')
    )
      registrations.push(n.callee);
    if (
      n.type !== 'AssignmentExpression' ||
      n.left.type !== 'MemberExpression' ||
      !REGISTRATIONS.has(propertyName(n.left) ?? '')
    )
      return;
    const receiver = source.getText(n.left.object);
    const end = n.range[1];
    // Inside: `args[i] = (input, …) => { guard(input); return handler(input, …); }`.
    walk(n.right, source, (inner) => {
      if (
        inner.type !== 'AssignmentExpression' ||
        !FUNCTIONS.has(inner.right.type)
      )
        return;
      const fn = inner.right as Fn;
      const statements = fn.body?.type === 'BlockStatement' ? fn.body.body : [];
      const input = fn.params[0];
      if (input?.type !== 'Identifier') return;
      const unwrap = (e: TSESTree.Node | null | undefined) =>
        e?.type === 'AwaitExpression' ? e.argument : e;
      const passes = (e: TSESTree.Node | null | undefined) => {
        const call = unwrap(e);
        return call?.type === 'CallExpression' &&
          call.callee.type === 'Identifier' &&
          call.arguments[0]?.type === 'Identifier' &&
          call.arguments[0].name === input.name
          ? call.callee
          : undefined;
      };
      // The guard runs first and unconditionally, then the handler gets `input`.
      const [first, ...rest] = statements;
      const guard =
        first?.type === 'ExpressionStatement'
          ? passes(first.expression)
          : undefined;
      const handled = rest.some(
        (st) => st.type === 'ReturnStatement' && passes(st.argument),
      );
      const target = guard && handled ? functionOf(guard, source) : undefined;
      if (target && reachesContainment(target, source, new Set()))
        wrap = { receiver, end };
    });
  });
  // Every tool is registered on the wrapped receiver, after the wrap.
  return (
    wrap !== undefined &&
    registrations.every(
      (r) =>
        source.getText(r.object) === wrap!.receiver && r.range[0] > wrap!.end,
    )
  );
}
