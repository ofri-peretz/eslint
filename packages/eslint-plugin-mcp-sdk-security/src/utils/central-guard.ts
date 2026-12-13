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

/** Is `id` an `import { relative as x } from 'path'` binding? */
function isRelativeImport(id: TSESTree.Identifier, source: Source): boolean {
  const def = lookupVariable(id.name, source.getScope(id))?.defs[0];
  return (
    def?.node.type === 'ImportSpecifier' &&
    (def.node.imported.type === 'Identifier'
      ? def.node.imported.name
      : def.node.imported.value) === 'relative' &&
    PATH_MODULE.test(source.getText(def.node.parent))
  );
}

/** The function a callee identifier names in this file. */
function functionOf(id: TSESTree.Identifier, source: Source): Fn | undefined {
  const node = lookupVariable(id.name, source.getScope(id))?.defs[0]?.node;
  const fn = node?.type === 'VariableDeclarator' ? node.init : node;
  return fn && FUNCTIONS.has(fn.type) ? (fn as Fn) : undefined;
}

/**
 * Does `fn`, or a function it calls by name, call `path.relative` and throw?
 * ponytail: `const { relative } = require('path')` is not followed; add it
 * when a precision run shows one.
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
      if (isRelativeImport(callee, source)) state.contains = true;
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
  let wrap: { object: TSESTree.Node; end: number } | undefined;
  const registrations: TSESTree.MemberExpression[] = [];
  const calls: TSESTree.CallExpression[] = [];
  walk(source.ast, source, (n) => {
    if (n.type === 'CallExpression') calls.push(n);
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
    const object = n.left.object;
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
      // `try { guard(input) } catch (e) { return error(e) }` blocks too, as
      // long as the catch never reaches the handler.
      const [first, ...rest] = statements;
      const guarded =
        first?.type === 'TryStatement' ? first.block.body[0] : first;
      const guard =
        guarded?.type === 'ExpressionStatement'
          ? passes(guarded.expression)
          : undefined;
      const handler = rest
        .map((st) =>
          st.type === 'ReturnStatement' ? passes(st.argument) : undefined,
        )
        .find(Boolean);
      let caught = false;
      if (first?.type === 'TryStatement' && first.handler && handler)
        walk(first.handler, source, (c) => {
          if (c.type === 'Identifier' && c.name === handler.name) caught = true;
        });
      const target =
        guard && handler && !caught ? functionOf(guard, source) : undefined;
      if (target && reachesContainment(target, source, new Set()))
        wrap = { object, end };
    });
  });
  if (wrap === undefined) return false;
  const w = wrap;
  // Every tool is registered on the wrapped receiver, after the wrap.
  // ponytail: same text, so an undeclared `server` global still matches.
  const wrapper = parameterOf(w.object, source);
  const after = (r: TSESTree.MemberExpression) =>
    wrapper === undefined &&
    source.getText(r.object) === source.getText(w.object) &&
    r.range[0] > w.end;
  // Or the wrap and the registrations sit in functions that take the server
  // (`wrap(server); addTools(server)`): every call that registers passes the
  // same binding a wrap call did, after it.
  const wrapCalls = wrapper ? callsOf(wrapper.fn, calls, source) : [];
  const viaSetup = (r: TSESTree.MemberExpression) => {
    const at = parameterOf(r.object, source);
    const regCalls = at ? callsOf(at.fn, calls, source) : [];
    return (
      regCalls.length > 0 &&
      regCalls.every((c) =>
        wrapCalls.some(
          (wc) =>
            c.range[0] > wc.range[1] &&
            sameBinding(
              c.arguments[at!.index],
              wc.arguments[wrapper!.index],
              source,
            ),
        ),
      )
    );
  };
  return registrations.every((r) => after(r) || viaSetup(r));
}

/** The function and position of the parameter `node` names, if it names one. */
function parameterOf(
  node: TSESTree.Node,
  source: Source,
): { fn: Fn; index: number } | undefined {
  if (node.type !== 'Identifier') return undefined;
  const def = lookupVariable(node.name, source.getScope(node))?.defs[0];
  if (def?.type !== 'Parameter') return undefined;
  const fn = def.node as Fn;
  // A destructured parameter gives -1, which no call argument matches.
  return { fn, index: fn.params.indexOf(def.name as TSESTree.Parameter) };
}

/** The calls in this file that name `fn`. */
function callsOf(
  fn: Fn,
  calls: readonly TSESTree.CallExpression[],
  source: Source,
): TSESTree.CallExpression[] {
  return calls.filter(
    (c) =>
      c.callee.type === 'Identifier' && functionOf(c.callee, source) === fn,
  );
}

/** Do `a` and `b` name the same variable? */
function sameBinding(
  a: TSESTree.Node | undefined,
  b: TSESTree.Node | undefined,
  source: Source,
): boolean {
  if (a?.type !== 'Identifier' || b?.type !== 'Identifier') return false;
  const v = lookupVariable(a.name, source.getScope(a));
  return v !== undefined && v === lookupVariable(b.name, source.getScope(b));
}
