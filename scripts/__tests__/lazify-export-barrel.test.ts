import {
  mkdtempSync,
  mkdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { lazifyExportBarrel } from '../lib/lazify-export-barrel';

const ESM = 'Object.defineProperty(exports,"__esModule",{value:true});';
let dir: string;

/** A tsc-shaped barrel: two leaves, an intermediate barrel, a namespace, a side effect. */
function fixture(): string {
  dir = realpathSync(mkdtempSync(join(tmpdir(), 'lazify-barrel-')));
  mkdirSync(join(dir, 'sub'));
  const files: Record<string, string> = {
    'a.js': `${ESM}exports.alpha=()=>'a';exports.shared=1;`,
    'heavy.js': `${ESM}exports.heavy=()=>'h';`,
    'sub/leaf.js': `${ESM}exports.beta={b:true};`,
    'sub/index.js': `${ESM}Object.assign(exports,require("./leaf"),require("../heavy"));`,
    'ns.js': `${ESM}exports.inner=3;`,
    'effect.js': `${ESM}globalThis.__effectRan=true;`,
    'index.js':
      `${ESM}require("./effect");` +
      `Object.assign(exports,require("./a"),require("./sub/index"));` +
      `exports.ns=require("./ns");`,
  };
  for (const [name, code] of Object.entries(files)) {
    writeFileSync(join(dir, name), code);
  }
  return join(dir, 'index.js');
}

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  delete (globalThis as Record<string, unknown>).__effectRan;
});

describe('lazifyExportBarrel', () => {
  it('maps each export to its leaf, by identity, and defers the load', () => {
    const entry = fixture();
    const result = lazifyExportBarrel(entry);
    expect(result).not.toBeNull();
    expect(result!.deferred).toBe(5);

    // Leaf, not the intermediate barrel that also exports `beta`.
    expect(result!.code).toContain('require("./sub/leaf")');
    expect(result!.code).not.toContain('require("./sub/index")');
    // Side-effect-only module stays eager.
    expect(result!.code).toContain('require("./effect");');
    // cjs-module-lexer line, so ESM named imports keep working.
    expect(result!.code).toMatch(/exports\.alpha = .*= void 0;/);

    writeFileSync(join(dir, 'lazy.js'), result!.code);
    // Fresh process: the scan above already loaded every module in this one.
    const probe = `
      const lazy = require('./lazy.js');
      const loaded = () => Object.keys(require.cache).some((k) => k.endsWith('heavy.js'));
      const out = { alpha: lazy.alpha() === 'a' && lazy.beta.b === true };
      out.heavyBefore = loaded();
      const kind = (k) => ('value' in Object.getOwnPropertyDescriptor(lazy, k) ? 'value' : 'get');
      out.swapped = kind('alpha') + ',' + kind('heavy');
      out.heavy = lazy.heavy() === 'h';
      out.heavyAfter = loaded();
      out.fast = eval('%HasFastProperties(lazy)');
      const eager = require('./index.js');
      out.keys = Object.keys(lazy).sort().join() === Object.keys(eager).sort().join();
      out.same = Object.keys(eager).every((k) => lazy[k] === eager[k]);
      process.stdout.write(JSON.stringify(out));`;
    const run = spawnSync(
      process.execPath,
      ['--allow-natives-syntax', '-e', probe],
      {
        cwd: dir,
        encoding: 'utf8',
      },
    );
    expect(run.stderr).toBe('');
    expect(JSON.parse(run.stdout)).toEqual({
      keys: true,
      alpha: true,
      heavyBefore: false,
      swapped: 'value,get',
      heavy: true,
      heavyAfter: true,
      same: true,
      fast: true,
    });
  });

  it('serves real values to a loader that keeps the original exports object', () => {
    // vitest inlines a workspace package by wrapping its CJS and reading the
    // `exports` it passed in, not the reassigned module.exports: 2.5.5 handed it
    // `undefined` for every name (createBrowserEscapeHatchRule is not a function).
    const entry = fixture();
    writeFileSync(join(dir, 'lazy.js'), lazifyExportBarrel(entry)!.code);
    const probe = `
      const fs = require('fs');
      const exports = {}; const module = { exports };
      new Function('exports', 'module', 'require', fs.readFileSync('./lazy.js', 'utf8'))(exports, module, require);
      process.stdout.write(String(exports.alpha() === 'a' && exports.ns.inner === 3));`;
    const run = spawnSync(process.execPath, ['-e', probe], {
      cwd: dir,
      encoding: 'utf8',
    });
    expect(run.stderr).toBe('');
    expect(run.stdout).toBe('true');
  });

  it('returns null when an export has no module that owns it', () => {
    const entry = fixture();
    writeFileSync(entry, `${ESM}exports.made=[1,2];`);
    expect(lazifyExportBarrel(entry)).toBeNull();
  });
});
