/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Turn a compiled `export *` barrel into lazy getters that point at the leaf
 * module that defines each export.
 *
 * Node has no tree-shaking: tsc compiles `export * from './x'` to an eager
 * `require('./x')`, so `require('@interlace/eslint-devkit')` loaded all 55
 * modules (measured 31-42 ms) for every plugin, though a plugin typically uses
 * `createRule` and a few AST helpers (2.7 ms for those two modules). Each of the
 * 1,559 devkit imports across the plugins goes through the root barrel.
 *
 * The export map is read from the BUILT modules rather than parsed: every key
 * the eager barrel exposes is matched by identity (`===`) to a module under the
 * same directory that exports the same value, preferring the module with the
 * fewest exports (the leaf, not an intermediate barrel). A namespace export
 * (`export * as ns`) matches a module's whole exports object. Any key with no
 * match returns null, and the caller keeps the eager barrel.
 *
 * `exports.a = exports.b = void 0;` up front is what cjs-module-lexer reads
 * (tsc emits the same line), so `import { createRule } from
 * '@interlace/eslint-devkit'` keeps working from ESM. Getters of the form
 * `r0().x` are invisible to the lexer, and esbuild drops esbuild's own
 * `0 && (module.exports = {…})` hint as dead code in step 3e.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';

export interface LazifyBarrelResult {
  code: string;
  /** Number of exports turned into getters. */
  deferred: number;
  /** Number of distinct modules the getters point at. */
  modules: number;
}

const listJs = (dir: string, into: string[] = []): string[] => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) listJs(p, into);
    else if (entry.name.endsWith('.js')) into.push(p);
  }
  return into;
};

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

export function lazifyExportBarrel(entry: string): LazifyBarrelResult | null {
  const dir = dirname(entry);
  const req = createRequire(entry);
  const barrel = req(entry) as Record<string, unknown>;
  const keys = Object.keys(barrel).filter((k) => k !== 'default');
  if (keys.length === 0 || !keys.every((k) => IDENTIFIER.test(k))) return null;

  const modules = listJs(dir)
    .filter((file) => file !== entry)
    .map((file) => ({ file, exports: req(file) as Record<string, unknown> }))
    .sort(
      (a, b) =>
        Object.keys(a.exports).length - Object.keys(b.exports).length ||
        a.file.length - b.file.length,
    );

  // key -> [module file, property or null for the whole module]
  const owner = new Map<string, [string, string | null]>();
  for (const key of keys) {
    const value = barrel[key];
    const whole = modules.find((m) => m.exports === value);
    const leaf = modules.find(
      (m) => Object.hasOwn(m.exports, key) && m.exports[key] === value,
    );
    if (whole) owner.set(key, [whole.file, null]);
    else if (leaf) owner.set(key, [leaf.file, key]);
    else return null;
  }

  // Modules the barrel requires that export nothing are loaded for their side
  // effects (or are type-only and empty): keep them eager, in order.
  const source = readFileSync(entry, 'utf8');
  const sideEffects = [...source.matchAll(/require\("(\.[^"]+)"\)/g)]
    .map((m) => m[1])
    .filter((spec, i, all) => all.indexOf(spec) === i)
    .filter((spec) => Object.keys(req(spec)).length === 0);

  const ids = new Map<string, number>();
  const specOf = (file: string): string =>
    './' + relative(dir, file).replace(/\\/g, '/').replace(/\.js$/, '');
  const lines = [
    '"use strict";',
    'Object.defineProperty(exports, "__esModule", { value: true });',
    // Names only, for cjs-module-lexer (ESM named imports). This object is then
    // discarded: redefining 270+ data properties as getters drops it into V8's
    // slow dictionary mode, so the getters live on a fresh object instead.
    `${keys.map((k) => `exports.${k}`).join(' = ')} = void 0;`,
    ...sideEffects.map((spec) => `require(${JSON.stringify(spec)});`),
    'const o = {};',
    'Object.defineProperty(o, "__esModule", { value: true });',
    // First read loads the module, then swaps the getter for a plain value, so hot
    // paths read a data property instead of tsc's getter chain.
    'const d = (k, f) => Object.defineProperty(o, k, { enumerable: true, configurable: true, get() { const v = f(); Object.defineProperty(o, k, { value: v, enumerable: true }); return v; } });',
  ];
  for (const [file] of owner.values()) {
    if (ids.has(file)) continue;
    const i = ids.size;
    ids.set(file, i);
    lines.push(
      `let m${i}; const r${i} = () => m${i} ??= require(${JSON.stringify(specOf(file))});`,
    );
  }
  for (const [key, [file, prop]] of owner) {
    const i = ids.get(file)!;
    const read = prop === null ? `r${i}()` : `r${i}().${prop}`;
    lines.push(`d(${JSON.stringify(key)}, () => ${read});`);
  }
  lines.push(
    // Loaders that wrap CJS themselves (vitest inlining a workspace package)
    // read the original `exports` object, not the reassigned module.exports, and
    // saw only the `void 0` names above. Forward them to `o`; Node's require and
    // ESM interop take module.exports, so the hot path stays on `o`.
    'for (const k of Object.keys(o)) Object.defineProperty(exports, k, { enumerable: true, get: () => o[k] });',
    'module.exports = o;',
    '',
  );

  return { code: lines.join('\n'), deferred: keys.length, modules: ids.size };
}
