/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * checkout-copy.ts — a second working tree with the same files, edits included.
 *
 * The installed packages are shared by link. `node_modules` itself is a real
 * directory, because vitest writes its cache there and two runs sharing one
 * cache file can read it half-written.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export type Copy = { root: string; remove: () => void };

export function copyCheckout(from: string): Copy {
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: Number.POSITIVE_INFINITY,
    });
  const list = (...args: string[]) =>
    git(from, ...args)
      .split('\0')
      .filter(Boolean);

  // Resolved, because macOS names its temp directory through a link.
  const parent = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), 'checkout-copy-')),
  );
  const root = path.join(parent, 'repo');
  const remove = () => {
    fs.rmSync(parent, { recursive: true, force: true });
    git(from, 'worktree', 'prune');
  };

  try {
    git(from, 'worktree', 'add', '--quiet', '--detach', root, 'HEAD');

    const edited = list('diff', '--name-only', '--no-renames', '-z', 'HEAD');
    const added = list('ls-files', '--others', '--exclude-standard', '-z');
    for (const file of [...edited, ...added]) {
      const target = path.join(root, file);
      fs.rmSync(target, { recursive: true, force: true });
      if (!fs.lstatSync(path.join(from, file), { throwIfNoEntry: false }))
        continue;
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.cpSync(path.join(from, file), target, {
        recursive: true,
        verbatimSymlinks: true,
      });
    }

    const installed = list(
      'ls-files',
      '--others',
      '--ignored',
      '--exclude-standard',
      '--directory',
      '-z',
      '--',
      ':(glob)**/node_modules/**',
    ).filter((dir) => /(^|\/)node_modules\/$/.test(dir));
    for (const dir of new Set(['node_modules/', ...installed])) {
      if (!fs.existsSync(path.join(from, dir))) continue;
      fs.mkdirSync(path.join(root, dir), { recursive: true });
      for (const name of fs.readdirSync(path.join(from, dir)))
        if (!/^\.(vite|vite-temp|vitest|cache)$/.test(name))
          fs.symlinkSync(
            path.join(from, dir, name),
            path.join(root, dir, name),
          );
    }
  } catch (error) {
    remove();
    throw error;
  }
  return { root, remove };
}
