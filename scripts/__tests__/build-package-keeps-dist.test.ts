/**
 * build-package.ts must rebuild dist in place: devkit#test depends on
 * devkit#build, so the pre-commit hook rebuilds devkit while other processes
 * read its dist. An up-front rmSync(dist) made it vanish for the whole build.
 * Same dist inode across a rebuild = never deleted; a planted file the build
 * did not write must still be pruned.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const work = mkdtempSync(join(tmpdir(), 'build-package-'));
const pkg = join(work, 'packages', 'eslint-formatter-sarif');
afterAll(() => rmSync(work, { recursive: true, force: true }));

const build = () => {
  const r = spawnSync(
    process.execPath,
    [
      join(root, 'node_modules/tsx/dist/cli.mjs'),
      join(root, 'scripts/build-package.ts'),
    ],
    { cwd: pkg, encoding: 'utf8' },
  );
  expect(r.status, r.stderr).toBe(0);
};

it('rebuilds over dist without deleting it, and prunes files it did not write', () => {
  cpSync(join(root, 'packages/eslint-formatter-sarif'), pkg, {
    recursive: true,
    filter: (src) => !/[\\/](node_modules|dist)$/.test(src),
  });
  build();
  const dist = join(pkg, 'dist');
  const inode = statSync(dist).ino;
  const stale = join(dist, 'src', 'removed-source.js');
  writeFileSync(stale, '');

  build();

  expect(statSync(dist).ino).toBe(inode);
  expect(existsSync(stale)).toBe(false);
  expect(existsSync(join(dist, 'package.json'))).toBe(true);
}, 60_000);
