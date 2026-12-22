/**
 * A test run by file name at the repo root must not collect the copies of that file in the
 * agent worktrees under `.claude/worktrees/`. Before the root config existed, one name ran
 * 11 files, 10 of them stale, and their failures read as failures of the change under test.
 *
 * @provenBy {"file":"vitest.config.mts","find":", '.claude/worktrees/**'","replace":""}
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const vitest = path.join(
  path.dirname(createRequire(import.meta.url).resolve('vitest/package.json')),
  'vitest.mjs',
);

describe('bare vitest at the repo root', () => {
  let dir: string;

  beforeAll(() => {
    dir = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'root-vitest-')),
    );
    for (const at of ['scripts', '.claude/worktrees/other/scripts']) {
      fs.mkdirSync(path.join(dir, at), { recursive: true });
      fs.writeFileSync(path.join(dir, at, 'same-name.test.ts'), '');
    }
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('collects the file, not its copy in an agent worktree', () => {
    const config = path.join(repoRoot, 'vitest.config.mts');
    const out = execFileSync(
      process.execPath,
      [
        vitest,
        'list',
        '--filesOnly',
        '--json',
        '--root',
        dir,
        '--config',
        config,
        'same-name',
      ],
      { encoding: 'utf-8', timeout: 25_000 },
    );
    const files = (
      JSON.parse(out.slice(out.indexOf('['))) as { file: string }[]
    ).map(({ file }) => path.relative(dir, file));
    expect(files).toEqual([path.join('scripts', 'same-name.test.ts')]);
  });
});
