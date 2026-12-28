/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * The quality-rule gap list is only as complete as the installed competitor
 * plugins: wave 3 ran with unicorn 80 instead of the locked 81 and dropped seven
 * rules from the list without a word. The script has to stop instead.
 *
 * @provenBy {"file":"scripts/quality-rule-gap.mts","find":"if (version !== locked[dir].version)","replace":"if (false)"}
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../..');
// `node --import <tsx loader>`: one process per run; the `tsx` CLI starts a second one.
const TSX_LOADER = pathToFileURL(
  path.join(ROOT, 'node_modules/tsx/dist/loader.mjs'),
).href;
const PLUGINS = ['unicorn', 'sonarjs', 'promise'].map(
  (p) => `eslint-plugin-${p}`,
);
const MANIFEST = 'apps/docs/src/data/rules-manifest.json';

let cwd: string;
const packages: Record<string, { version: string }> = {};

function run(lockedPackages: typeof packages) {
  fs.writeFileSync(
    path.join(cwd, 'package-lock.json'),
    JSON.stringify({ packages: lockedPackages }),
  );
  return spawnSync(
    process.execPath,
    [
      '--import',
      TSX_LOADER,
      path.join(ROOT, 'scripts/quality-rule-gap.mts'),
      '--summary',
    ],
    { cwd, encoding: 'utf8' },
  );
}

beforeAll(() => {
  cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'gap-list-'));
  for (const file of [
    MANIFEST,
    ...PLUGINS.map((p) => `node_modules/${p}/package.json`),
  ]) {
    fs.mkdirSync(path.join(cwd, path.dirname(file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(cwd, file));
  }
  for (const p of PLUGINS) {
    const dir = `node_modules/${p}`;
    const { version } = JSON.parse(
      fs.readFileSync(path.join(cwd, dir, 'package.json'), 'utf8'),
    );
    packages[dir] = { version };
  }
});

afterAll(() => fs.rmSync(cwd, { recursive: true, force: true }));

describe('quality-rule-gap refuses an outdated competitor install', () => {
  it('runs when every installed plugin is the locked version', () => {
    const { status, stdout, stderr } = run(packages);
    expect(stderr).toBe('');
    expect(status).toBe(0);
    expect(stdout).toContain('eslint-plugin-unicorn');
  }, 60_000);

  it.each(PLUGINS)(
    'stops when %s differs from package-lock.json',
    (plugin) => {
      const { status, stderr } = run({
        ...packages,
        [`node_modules/${plugin}`]: { version: '0.0.1' },
      });
      expect(status).toBe(1);
      expect(stderr).toContain(`${plugin} `);
      expect(stderr).toContain('package-lock.json has 0.0.1: run npm ci');
    },
    60_000,
  );
});
