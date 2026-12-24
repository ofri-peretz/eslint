/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Handlers written in one module and registered in another — the layout of
 * every bundled server (`dist/server.js` + `dist/chunk-*.js`, the shape of
 * icon-composer-mcp@0.x) and of many hand-written ones. Before this, the
 * module with the sinks failed the SDK-import gate and no rule looked at it.
 * Real files on disk, because the rule reads the modules beside the one it
 * lints.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import plugin from '../index';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-imported-'));
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

/** Write `files` into a fresh directory; returns its path. */
function project(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(root, 'p-'));
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  }
  return dir;
}

/** `espree`: no parser configured, ESLint's default for plain `.js`. */
function lint(
  file: string,
  rule: string,
  using: 'ts' | 'espree' = 'ts',
): Linter.LintMessage[] {
  const linter = new Linter({ configType: 'flat', cwd: root });
  return linter.verify(
    fs.readFileSync(file, 'utf8'),
    {
      files: ['**/*.js', '**/*.ts'],
      languageOptions:
        using === 'ts'
          ? {
              parser: parser as unknown as Linter.Parser,
              parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
            }
          : { ecmaVersion: 2022, sourceType: 'module' },
      plugins: { m: plugin as unknown as Linter.Plugin },
      rules: { [`m/${rule}`]: 'error' },
    },
    file,
  );
}

const CHUNK = `import fs5 from "fs/promises";
async function exportPreview(params) {
  const buf = await fs5.readFile(params.bundle_path);
  await fs5.writeFile(params.output_path, buf);
}
function inspect(args) { return fs5.readFile(args.path); }
function unused(p) { return fs5.readFile(p.path); }
export { exportPreview, inspect, unused };
`;

const SERVER = `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { exportPreview, inspect } from "./chunk-ABC.js";
const server = new McpServer({ name: "x", version: "1" });
server.tool("export_preview", "Render", { output_path: z.string(), bundle_path: z.string() },
  async (params) => exportPreview(params));
server.tool("inspect", "Inspect", { path: z.string() }, inspect);
`;

describe('handlers registered from another module', () => {
  it('reports the sinks of a forwarded handler and an imported one, in the chunk', () => {
    const dir = project({ 'chunk-ABC.js': CHUNK, 'server.js': SERVER });
    const lines = lint(
      path.join(dir, 'chunk-ABC.js'),
      'no-path-traversal-in-tool',
    ).map((m) => [m.ruleId, m.line]);
    expect(lines).toEqual([
      ['m/no-path-traversal-in-tool', 3],
      ['m/no-path-traversal-in-tool', 4],
      ['m/no-path-traversal-in-tool', 6],
    ]);
  });

  it('finds a registering module one directory up', () => {
    const dir = project({
      'tools/chunk-ABC.js': CHUNK,
      'server.js': SERVER.replace('./chunk-ABC.js', './tools/chunk-ABC.js'),
    });
    expect(
      lint(path.join(dir, 'tools/chunk-ABC.js'), 'no-path-traversal-in-tool'),
    ).toHaveLength(3);
  });

  it('is silent when the importer does not use the MCP SDK', () => {
    const dir = project({
      'chunk-ABC.js': CHUNK,
      'server.js': SERVER.replace(
        '@modelcontextprotocol/sdk/server/mcp.js',
        './fake-sdk.js',
      ),
    });
    expect(
      lint(path.join(dir, 'chunk-ABC.js'), 'no-path-traversal-in-tool'),
    ).toEqual([]);
  });

  it('is silent when no registration uses an export of this file', () => {
    const dir = project({
      'chunk-ABC.js': CHUNK,
      'server.js': `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { exportPreview } from "./chunk-ABC.js";
exportPreview({ output_path: "/tmp/fixed" });
`,
    });
    expect(
      lint(path.join(dir, 'chunk-ABC.js'), 'no-path-traversal-in-tool'),
    ).toEqual([]);
  });

  it('does not taint a closed-set (enum) argument', () => {
    const dir = project({
      'chunk-ABC.js': `import fs from "fs";
export function pick(params) { return fs.readFileSync(params.which); }
`,
      'server.js': `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { pick } from "./chunk-ABC.js";
server.tool("pick", "Pick", { which: z.enum(["a.txt", "b.txt"]) }, async (p) => pick(p));
`,
    });
    expect(
      lint(path.join(dir, 'chunk-ABC.js'), 'no-path-traversal-in-tool'),
    ).toEqual([]);
  });

  it('follows every export and import spelling, and skips what is not a handler', () => {
    const dir = project({
      'chunk-ABC.js': `import fs from "fs";
export default function main(p) { return fs.readFileSync(p.a); }
const arrow = (p) => fs.readFileSync(p.b);
const notFn = 1, viaSpec = function (_, p) { return fs.readFileSync(p.c); };
export { arrow as "quoted", viaSpec, notFn };
export const exportedArrow = (p) => fs.readFileSync(p.d);
export const [destructured] = [];
export function named(p) { return fs.readFileSync(p.e); }
export * from "./other.js";
`,
      'server.js': `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import main, { "quoted" as q, viaSpec, notFn, exportedArrow, named as n, missing } from "./chunk-ABC.js";
import * as ns from "./chunk-ABC.js";
import { other } from "./elsewhere.js";
server.tool("a", { a: z.string() }, main);
server.tool("b", { b: z.string() }, async (args) => { q(args); });
server.tool("c", async (x) => viaSpec(1, x));
server.tool("d", schema, async (y) => exportedArrow(y));
server.tool("e", { e: z.string() }, async (args) => { other(args); ns.named(args); n({}); n(args); });
server.tool("f", { f: z.string() }, async ({ f }) => missing(f));
server.tool("g", { g: z.string() }, notFn);
server.tool("h", { h: z.string() }, other);
server.tool("i", { i: z.string() }, "not a function");
server.tool("j", { j: z.string() });
server.tool("k", { k: z.string() }, async (z2) => notFn(z2));
server.tool("l", { l: z.string() }, declaredHere);
`,
    });
    const lines = lint(
      path.join(dir, 'chunk-ABC.js'),
      'no-path-traversal-in-tool',
    ).map((m) => m.line);
    expect(lines).toEqual([2, 3, 4, 6, 8]);
  });

  it('ignores a module that only mentions the SDK, an unparsable one, and itself', () => {
    const dir = project({
      'chunk-ABC.js': `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import fs from "fs";
export function h(p) { return fs.readFileSync(p.path); }
`,
      'notes.js': `// see @modelcontextprotocol/sdk
import { h } from "./chunk-ABC.js";
server.tool("x", {}, h);
`,
      'broken.js': `import { h } from "./chunk-ABC.js"; @modelcontextprotocol/ ((( `,
    });
    expect(
      lint(path.join(dir, 'chunk-ABC.js'), 'no-path-traversal-in-tool'),
    ).toEqual([]);
  });

  it('does not scan a directory with more files than it bounds', () => {
    const files: Record<string, string> = {
      'chunk-ABC.js': CHUNK,
      'server.js': SERVER,
    };
    for (let i = 0; i < 300; i++) files[`f${i}.js`] = '';
    const dir = project(files);
    expect(
      lint(path.join(dir, 'chunk-ABC.js'), 'no-path-traversal-in-tool'),
    ).toEqual([]);
  });

  it('is silent for a path that is not on disk', () => {
    const linter = new Linter({ configType: 'flat', cwd: '/' });
    const messages = linter.verify(
      CHUNK,
      {
        files: ['**/*.js'],
        plugins: { m: plugin as unknown as Linter.Plugin },
        rules: { 'm/no-path-traversal-in-tool': 'error' },
      },
      '/nonexistent-mcp-dir/a/chunk.js',
    );
    expect(messages).toEqual([]);
  });

  it('follows `export default name` past a re-export, with an opaque schema', () => {
    const dir = project({
      'chunk-ABC.js': `import fs from "fs";
const h = (p) => fs.readFileSync(p.path);
export default h;
export { x } from "./x.js";
`,
      'chunk-DEF.js': `export default {};\n`,
      'server.js': `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import h from "./chunk-ABC.js";
import d from "./chunk-DEF.js";
server.registerTool("a", { inputSchema: z.object(shape) }, h);
server.tool("b", {}, d);
`,
    });
    expect(
      lint(path.join(dir, 'chunk-ABC.js'), 'no-path-traversal-in-tool').map(
        (m) => m.line,
      ),
    ).toEqual([2]);
    expect(
      lint(path.join(dir, 'chunk-DEF.js'), 'no-path-traversal-in-tool'),
    ).toEqual([]);
  });

  // icon-composer-mcp@0.x as published: plain JS, no parser configured. The
  // default parser has no parseForESLint, and every import used to go
  // unresolved, so the bundled chunk reported nothing.
  it("follows an import under ESLint's default parser", () => {
    const dir = project({
      'chunk-A.js': `import * as fs2 from "fs/promises";
async function createIcon(params) {
  try { return await fs2.readFile(params.foreground_path); } catch { return null; }
}
export { createIcon };
`,
      'server.js': `import { createIcon } from "./chunk-A.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
const server = new McpServer({ name: "x", version: "1" });
server.tool("c", "desc", { foreground_path: z.string() }, async (params) => createIcon(params));
`,
    });
    expect(
      lint(
        path.join(dir, 'chunk-A.js'),
        'no-path-traversal-in-tool',
        'espree',
      ).map((m) => m.line),
    ).toEqual([3]);
  });

  it('walks an importer once, however many of its handler files are linted', () => {
    const names = Array.from({ length: 20 }, (_, i) => `tool${i}`);
    const dir = project({
      ...Object.fromEntries(
        names.map((n) => [
          `${n}.js`,
          `import fs from "fs/promises";
export function ${n}(args) { return fs.readFile(args.path); }
`,
        ]),
      ),
      'server.js': `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
${names.map((n) => `import { ${n} } from "./${n}.js";`).join('\n')}
const server = new McpServer({ name: "x", version: "1" });
${names.map((n) => `server.tool("${n}", "Read", { path: z.string() }, ${n});`).join('\n')}
`,
    });
    // Only a walk of the whole tree reads the last statement's expression.
    let walks = 0;
    const counting = {
      parseForESLint(code: string, options: Record<string, unknown>) {
        const result = parser.parseForESLint(code, options);
        if (options['filePath'] === path.join(dir, 'server.js')) {
          const last = result.ast.body[result.ast.body.length - 1] as object;
          const expression = Reflect.get(last, 'expression') as unknown;
          Object.defineProperty(last, 'expression', {
            enumerable: true,
            get: () => (walks++, expression),
          });
        }
        return result;
      },
    };
    const linter = new Linter({ configType: 'flat', cwd: root });
    const found = names.map((n) => {
      const file = path.join(dir, `${n}.js`);
      return linter
        .verify(
          fs.readFileSync(file, 'utf8'),
          {
            files: ['**/*.js'],
            languageOptions: { parser: counting as unknown as Linter.Parser },
            plugins: { m: plugin as unknown as Linter.Plugin },
            rules: { 'm/no-path-traversal-in-tool': 'error' },
          },
          file,
        )
        .map((m) => m.line);
    });
    expect(found).toEqual(names.map(() => [2]));
    expect(walks).toBe(1);
  });

  it('reads no neighbour of a file that exports no function', () => {
    const dir = project({
      'limits.js': `export const MAX = 10;\n`,
      'server.js': `import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { MAX } from "./limits.js";
server.tool("a", { a: z.string() }, MAX);
`,
    });
    const parsed: unknown[] = [];
    const recording = {
      parseForESLint(code: string, options: Record<string, unknown>) {
        parsed.push(path.basename(String(options['filePath'])));
        return parser.parseForESLint(code, options);
      },
    };
    new Linter({ configType: 'flat', cwd: root }).verify(
      `export const MAX = 10;\n`,
      {
        files: ['**/*.js'],
        languageOptions: { parser: recording as unknown as Linter.Parser },
        plugins: { m: plugin as unknown as Linter.Plugin },
        rules: { 'm/no-path-traversal-in-tool': 'error' },
      },
      path.join(dir, 'limits.js'),
    );
    expect(parsed).toEqual(['limits.js']);
  });
});
