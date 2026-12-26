import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { cloneRepo } from '../lib/clone-repo';

/** Two tagged commits from one git process: a start per commit and tag took minutes on a loaded machine. */
const HISTORY = `commit refs/heads/main
mark :1
committer t <t@t> 0 +0000
data 3
one
M 100644 inline same.txt
data 9
pristine

M 100644 inline moves.txt
data 4
one

commit refs/heads/main
mark :2
committer t <t@t> 1 +0000
data 3
two
from :1
M 100644 inline moves.txt
data 4
two

reset refs/tags/one
from :1

reset refs/tags/two
from :2

`;

/** Ends a hang, never a slow run: cloneRepo itself starts git many times. */
const HANG_MS = 15 * 60_000;

const tmp: string[] = [];
afterEach(() => {
  for (const dir of tmp.splice(0))
    fs.rmSync(dir, { recursive: true, force: true });
});

describe('cloneRepo', () => {
  // `git checkout` carries a local edit across when the edited file is the same
  // in both commits, so HEAD reads as pinned while the tree is not the commit's.
  it(
    'never measures a cached clone whose local edit survived the re-pin',
    { timeout: HANG_MS },
    () => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'clone-repo-'));
      tmp.push(root);
      const upstream = path.join(root, 'upstream');
      execFileSync('git', ['init', '--quiet', upstream]);
      execFileSync('git', ['-C', upstream, 'fast-import', '--quiet'], {
        input: HISTORY,
      });

      const bench = path.join(root, 'bench');
      const dir = cloneRepo(
        { name: 'r', repo: upstream, commit: 'one' },
        bench,
      );
      fs.writeFileSync(path.join(dir, 'same.txt'), 'somebody edited this\n');

      const repinned = cloneRepo(
        { name: 'r', repo: upstream, commit: 'two' },
        bench,
      );

      expect(fs.readFileSync(path.join(repinned, 'same.txt'), 'utf-8')).toBe(
        'pristine\n',
      );
      expect(fs.readFileSync(path.join(repinned, 'moves.txt'), 'utf-8')).toBe(
        'two\n',
      );
      // The edit is somebody's work: kept beside the replacement, not discarded.
      const kept = fs
        .readdirSync(bench)
        .find((f) => f.startsWith('.r.ilb-replaced-'));
      expect(kept).toBeDefined();
      expect(
        fs.readFileSync(path.join(bench, kept!, 'same.txt'), 'utf-8'),
      ).toBe('somebody edited this\n');
    },
  );
});
