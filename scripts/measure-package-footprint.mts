/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * measure-package-footprint — what each published package costs a user, weekly.
 *
 * Installs every public package from npm (what users get, no build needed) and
 * records per package its unpacked size and the median cold `import()` time over
 * five fresh processes. It then compares against the previous dated run, counting
 * only packages whose version changed: same version, same bytes, so any delta
 * there is runner noise. `worst.*` is the largest such jump, which two fixed-limit
 * bands in `.agent/control-bands.json` watch. A breach opens an intent PR.
 *
 *   tsx scripts/measure-package-footprint.mts            # write today's run
 *   tsx scripts/measure-package-footprint.mts --dry-run  # print, write nothing
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'benchmarks', 'results', 'package-footprint');

// A jump smaller than this is not worth an intent, whatever its percentage.
const MIN_SIZE_DELTA = 20_000; // bytes
const MIN_LOAD_DELTA = 5; // ms

export interface PackageReading {
  version: string;
  unpackedBytes: number;
  loadMs: number | null;
}
export type Run = Record<string, PackageReading>;

export interface Worst {
  sizeGrowthPct: number;
  sizePackage: string | null;
  loadGrowthPct: number;
  loadPackage: string | null;
}

/** Largest growth among packages that released a new version since `prev`. */
export function worstGrowth(prev: Run, cur: Run): Worst {
  const w: Worst = {
    sizeGrowthPct: 0,
    sizePackage: null,
    loadGrowthPct: 0,
    loadPackage: null,
  };
  for (const [name, c] of Object.entries(cur)) {
    const p = prev[name];
    if (!p || p.version === c.version) continue;
    const size = c.unpackedBytes - p.unpackedBytes;
    if (size >= MIN_SIZE_DELTA && p.unpackedBytes > 0) {
      const pct = (size / p.unpackedBytes) * 100;
      if (pct > w.sizeGrowthPct)
        Object.assign(w, { sizeGrowthPct: +pct.toFixed(1), sizePackage: name });
    }
    if (c.loadMs !== null && p.loadMs) {
      const load = c.loadMs - p.loadMs;
      const pct = (load / p.loadMs) * 100;
      if (load >= MIN_LOAD_DELTA && pct > w.loadGrowthPct) {
        Object.assign(w, { loadGrowthPct: +pct.toFixed(1), loadPackage: name });
      }
    }
  }
  return w;
}

function dirBytes(dir: string): number {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    n += e.isDirectory() ? dirBytes(p) : fs.statSync(p).size;
  }
  return n;
}

function loadMs(name: string, cwd: string): number | null {
  const probe = `const t=process.hrtime.bigint();await import(${JSON.stringify(name)});process.stdout.write(String(Number(process.hrtime.bigint()-t)/1e6))`;
  const runs: number[] = [];
  for (let i = 0; i < 5; i++) {
    try {
      const ms = Number(
        execFileSync(process.execPath, ['--input-type=module', '-e', probe], {
          cwd,
          encoding: 'utf8',
        }),
      );
      if (!Number.isFinite(ms)) return null;
      runs.push(ms);
    } catch {
      return null; // not importable on its own (a CLI or a bin-only package)
    }
  }
  return +runs.sort((a, b) => a - b)[2].toFixed(1);
}

function main(): void {
  const names = fs
    .readdirSync(path.join(ROOT, 'packages'))
    .map((d) => path.join(ROOT, 'packages', d, 'package.json'))
    .filter((f) => fs.existsSync(f))
    .map((f) => JSON.parse(fs.readFileSync(f, 'utf8')))
    .filter((j) => !j.private)
    .map((j) => j.name as string);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'footprint-'));
  try {
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"private":true}');
    execFileSync(
      'npm',
      ['install', '--no-audit', '--no-fund', '--ignore-scripts', ...names],
      { cwd: tmp, stdio: 'inherit' },
    );

    const run: Run = {};
    for (const name of names) {
      const dir = path.join(tmp, 'node_modules', name);
      if (!fs.existsSync(dir)) continue;
      const { version } = JSON.parse(
        fs.readFileSync(path.join(dir, 'package.json'), 'utf8'),
      );
      run[name] = {
        version,
        unpackedBytes: dirBytes(dir),
        loadMs: loadMs(name, tmp),
      };
    }

    const date = new Date().toISOString().slice(0, 10);
    const prevFile = fs.existsSync(OUT_DIR)
      ? fs
          .readdirSync(OUT_DIR)
          .filter(
            (f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f < `${date}.json`,
          )
          .sort()
          .at(-1)
      : undefined;
    const prev: Run = prevFile
      ? JSON.parse(fs.readFileSync(path.join(OUT_DIR, prevFile), 'utf8'))
          .packages
      : {};
    const out = {
      date,
      node: process.version,
      worst: worstGrowth(prev, run),
      packages: run,
    };

    if (process.argv.includes('--dry-run'))
      return void console.log(JSON.stringify(out, null, 2));
    console.log(JSON.stringify(out.worst));
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(OUT_DIR, `${date}.json`),
      JSON.stringify(out, null, 2) + '\n',
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
