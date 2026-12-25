/**
 * @provenBy {"file": "scripts/lib/checkout-copy.ts", "find": "for (const file of [...edited, ...added])", "replace": "for (const file of added)"}
 */

/*
 * The lock prover breaks files in copies of the checkout, side by side. A copy
 * that misses an edit proves the committed lock instead of the one being
 * changed, and a copy that shares a file with the original leaks the break
 * into every other proof.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { copyCheckout, type Copy } from '../lib/checkout-copy.js';

describe('copyCheckout', () => {
  let repo: string;
  let copy: Copy | undefined;
  const at = (root: string, file: string) => path.join(root, file);
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8' });

  beforeEach(() => {
    repo = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'checkout-copy-test-')),
    );
    git('init', '--quiet');
    fs.writeFileSync(at(repo, '.gitignore'), 'node_modules\n');
    fs.writeFileSync(at(repo, 'edited.txt'), 'before');
    fs.writeFileSync(at(repo, 'deleted.txt'), 'here');
    git('add', '.');
    git(
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=/dev/null',
      'commit',
      '--quiet',
      '-m',
      'x',
    );
    fs.writeFileSync(at(repo, 'edited.txt'), 'after');
    fs.rmSync(at(repo, 'deleted.txt'));
    fs.writeFileSync(at(repo, 'added.txt'), 'new');
    for (const dir of [
      'node_modules/a',
      'node_modules/.vite',
      'p/node_modules/b',
    ])
      fs.mkdirSync(at(repo, dir), { recursive: true });
    copy = copyCheckout(repo);
  });

  afterEach(() => {
    copy?.remove();
    fs.rmSync(repo, { recursive: true, force: true });
  });

  it('has the edits, additions and deletions that are not committed', () => {
    const { root } = copy!;
    expect(fs.readFileSync(at(root, 'edited.txt'), 'utf8')).toBe('after');
    expect(fs.readFileSync(at(root, 'added.txt'), 'utf8')).toBe('new');
    expect(fs.existsSync(at(root, 'deleted.txt'))).toBe(false);
  });

  it('keeps a break inside the copy', () => {
    fs.writeFileSync(at(copy!.root, 'edited.txt'), 'broken');
    expect(fs.readFileSync(at(repo, 'edited.txt'), 'utf8')).toBe('after');
  });

  it('links installed packages, nested ones too, but not the vite cache', () => {
    const { root } = copy!;
    expect(fs.existsSync(at(root, 'node_modules/a'))).toBe(true);
    expect(fs.existsSync(at(root, 'p/node_modules/b'))).toBe(true);
    expect(fs.existsSync(at(root, 'node_modules/.vite'))).toBe(false);
  });

  it('leaves nothing behind once removed', () => {
    copy!.remove();
    expect(fs.existsSync(copy!.root)).toBe(false);
    expect(git('worktree', 'list').trim().split('\n')).toHaveLength(1);
    expect(fs.existsSync(at(repo, 'node_modules/a'))).toBe(true);
  });
});
