/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @fileoverview Tool handlers defined in this file but registered in another.
 *
 * A server often registers its tools in one module and writes the handlers in
 * another:
 *
 *     // server.ts — imports the SDK
 *     import { exportPreview } from './tools';
 *     server.tool('export_preview', shape, async (params) => exportPreview(params));
 *     server.tool('inspect', shape, inspect);
 *
 *     // tools.ts — no SDK import, and every fs call is here
 *     export async function exportPreview(params) { fs.writeFile(params.output_path, …) }
 *
 * A bundler does the same to every server it builds (`dist/server.js` and
 * `dist/chunk-*.js`). The SDK-import gate skipped `tools.ts`, so no rule ever
 * looked at the file that held the sinks. This reads the modules beside it
 * (its directory and the one above) that import the SDK, and finds the
 * registrations whose handler is — or forwards its arguments straight to —
 * a function this file exports. Each such function becomes a handler root
 * here, so a finding lands on the sink line, in the file that has the bug.
 *
 * Bounded and conservative: only relative imports that resolve to this file,
 * only `registerTool` / legacy `tool` registrations, and only a handler that
 * passes its first parameter itself (`(p) => f(p)`, not `({ a }) => f(a)`).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { createLRUCache } from '@interlace/eslint-devkit';
import { isMcpModule } from './mcp-evidence';
import {
  activeParser,
  parseModule,
  resolveRelative,
  specName,
} from './module-resolver';
import {
  isClosedSetSchema,
  isFunctionNode,
  readRegistration,
  schemaFields,
} from './tool-registration';
import type { HandlerRoot } from './value-flow';

const SOURCE = /\.(?:[cm]?[jt]sx?)$/;
// ponytail: a directory past this many entries is not scanned; raise if a
// real server keeps its registrations in a bigger one.
const MAX_DIR_ENTRIES = 300;
// A file past this size is a bundle, not hand-written. Parsing a 17 MB one
// took over 1 GB of memory.
const MAX_FILE_BYTES = 1024 * 1024;

/** Files in a directory whose text names an MCP package, per directory. */
const mcpFilesByDir = createLRUCache<string, readonly string[]>(256);

function mcpFilesIn(dir: string): readonly string[] {
  const cached = mcpFilesByDir.get(dir);
  if (cached) return cached;
  let found: string[] = [];
  try {
    const names = fs.readdirSync(dir).filter((n) => SOURCE.test(n));
    if (names.length <= MAX_DIR_ENTRIES)
      found = names
        .map((n) => path.join(dir, n))
        .filter((file) => {
          try {
            if (fs.statSync(file).size > MAX_FILE_BYTES) return false;
            const text = fs.readFileSync(file, 'utf8');
            return (
              text.includes('@modelcontextprotocol/') ||
              text.includes('mcp-handler') ||
              text.includes('@vercel/mcp-adapter')
            );
          } catch {
            return false;
          }
        });
  } catch {
    found = [];
  }
  mcpFilesByDir.set(dir, found);
  return found;
}

/** Every CallExpression under `node` (a parsed module: no `parent` links). */
function* callsIn(node: TSESTree.Node): Generator<TSESTree.CallExpression> {
  if (node.type === 'CallExpression') yield node;
  for (const value of Object.values(node)) {
    const children = Array.isArray(value) ? value : [value];
    for (const child of children)
      if (child && typeof child.type === 'string')
        yield* callsIn(child as TSESTree.Node);
  }
}

/** Export name → the root its first-or-k-th parameter receives. */
type ExportRoots = Map<string, HandlerRoot>;

/** The roots one importer gives the exports of `target`. */
function rootsFromImporter(
  importer: string,
  target: string,
  parser: unknown,
  into: ExportRoots,
): void {
  const parsed = parseModule(importer, parser);
  if (parsed === undefined) return;
  const body = parsed.ast.body;
  if (
    !body.some(
      (s) => s.type === 'ImportDeclaration' && isMcpModule(s.source.value),
    )
  )
    return;
  // Local name → the name `target` exports it under.
  const imported = new Map<string, string>();
  for (const s of body)
    if (
      s.type === 'ImportDeclaration' &&
      resolveRelative(importer, s.source.value) === target
    )
      for (const spec of s.specifiers)
        if (spec.type === 'ImportSpecifier')
          imported.set(spec.local.name, specName(spec.imported));
        else if (spec.type === 'ImportDefaultSpecifier')
          imported.set(spec.local.name, 'default');
  if (imported.size === 0) return;

  for (const call of callsIn(parsed.ast)) {
    const reg = readRegistration(call);
    if (reg?.handler === undefined) continue;
    const { handler, schema } = reg;
    const closed = new Set<string>();
    if (schema.kind === 'schema')
      for (const [key, value] of schemaFields(schema.node)?.fields ?? [])
        if (isClosedSetSchema(value)) closed.add(key);

    if (handler.type === 'Identifier') {
      const name = imported.get(handler.name);
      if (name !== undefined) into.set(name, { toArgs: [], closed });
      continue;
    }
    const first = isFunctionNode(handler) ? handler.params[0] : undefined;
    if (first?.type !== 'Identifier') continue;
    // ponytail: matched by name inside the handler; a nested function that
    // shadows the parameter is not told apart.
    for (const inner of callsIn(handler)) {
      const name =
        inner.callee.type === 'Identifier'
          ? imported.get(inner.callee.name)
          : undefined;
      const param = inner.arguments.findIndex(
        (a) => a.type === 'Identifier' && a.name === first.name,
      );
      if (name !== undefined && param >= 0)
        into.set(name, { toArgs: [], closed, param });
    }
  }
}

/**
 * This file's exported functions, by export name. Top-level declarations
 * only: a function built at runtime is not a handler this can follow.
 */
function exportedFunctions(ast: TSESTree.Program): Map<string, TSESTree.Node> {
  const locals = new Map<string, TSESTree.Node>();
  const names: Array<[local: string, exported: string]> = [];
  const declare = (d: TSESTree.Node | null): string[] => {
    if (d?.type === 'FunctionDeclaration' && d.id) {
      locals.set(d.id.name, d);
      return [d.id.name];
    }
    if (d?.type !== 'VariableDeclaration') return [];
    const declared: string[] = [];
    for (const v of d.declarations)
      if (v.id.type === 'Identifier' && v.init && isFunctionNode(v.init)) {
        locals.set(v.id.name, v.init);
        declared.push(v.id.name);
      }
    return declared;
  };
  const out = new Map<string, TSESTree.Node>();
  for (const s of ast.body)
    if (s.type === 'ExportDefaultDeclaration') {
      if (isFunctionNode(s.declaration)) out.set('default', s.declaration);
      else if (s.declaration.type === 'Identifier')
        names.push([s.declaration.name, 'default']);
    } else if (s.type === 'ExportNamedDeclaration') {
      for (const n of declare(s.declaration)) names.push([n, n]);
      if (!s.source)
        for (const spec of s.specifiers)
          names.push([specName(spec.local), specName(spec.exported)]);
    } else declare(s);
  for (const [local, exported] of names) {
    const fn = locals.get(local);
    if (fn) out.set(exported, fn);
  }
  return out;
}

/**
 * Functions in the linted file that a sibling module registers as tool
 * handlers, with the root each one's parameter receives. Empty when the file
 * has no path on disk, no sibling imports the SDK, or none registers an
 * export of this file.
 */
// One lookup per linted file: every *-in-tool rule shares the file's AST.
const rootsByAst = new WeakMap<
  TSESTree.Program,
  Map<TSESTree.Node, HandlerRoot>
>();

export function importedHandlerRoots(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
): Map<TSESTree.Node, HandlerRoot> {
  const ast = context.sourceCode.ast;
  let roots = rootsByAst.get(ast);
  if (!roots) rootsByAst.set(ast, (roots = computeRoots(context)));
  return roots;
}

function computeRoots(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
): Map<TSESTree.Node, HandlerRoot> {
  const result = new Map<TSESTree.Node, HandlerRoot>();
  const file = context.filename;
  if (!path.isAbsolute(file) || !SOURCE.test(file)) return result;
  const parser = activeParser(context);
  const dir = path.dirname(file);
  const byExport: ExportRoots = new Map();
  for (const importer of [...mcpFilesIn(dir), ...mcpFilesIn(path.dirname(dir))])
    if (importer !== file) rootsFromImporter(importer, file, parser, byExport);
  if (byExport.size === 0) return result;
  const exported = exportedFunctions(context.sourceCode.ast);
  for (const [name, root] of byExport) {
    const fn = exported.get(name);
    if (fn) result.set(fn, root);
  }
  return result;
}
