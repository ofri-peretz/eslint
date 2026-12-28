/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * A pull request redoes only the formatting and the lock proofs its diff can
 * affect. Each input that can change a verdict has to bring the work back, and
 * a base that cannot be read has to fail, not pass as "nothing changed".
 *
 * @provenBy {"file":"scripts/lib/changed-since.ts","find":"if (formatterChanged || changed.some((f) => everyFile.test(f))) return null;","replace":""}
 * @provenBy {"file":"scripts/lib/changed-since.ts","find":"lock.subjects.includes(f) ||","replace":""}
 * @provenBy {"file":"scripts/lib/changed-since.ts","find":"(lists && listed(f)) ||","replace":""}
 * @provenBy {"file":"scripts/lib/changed-since.ts","find":"GENERIC.test(name) &&","replace":"false &&"}
 * @provenBy {"file":"scripts/lib/changed-since.ts","find":"if (!GENERIC_DIR.test(base)) return","replace":"if (base) return"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"check:format-drift -- --since=HEAD^1","replace":"check:format-drift"}
 * @provenBy {"file":".github/workflows/quality-full.yml","find":"        if: github.event_name != 'pull_request'\n        run: npm run --silent check:format-drift","replace":"        if: false\n        run: npm run --silent check:format-drift"}
 * @provenBy {"file":".github/workflows/quality-full.yml","find":"check:lock-proofs ${{ github.event_name == 'pull_request' && '-- --since=HEAD^1' || '' }}","replace":"check:lock-proofs -- --since=HEAD^1"}
 * @provenBy {"file":"scripts/check-format-drift.ts","find":"? [] : changedSince(SINCE, ROOT)","replace":"? [] : ['gone.ts']"}
 * @provenBy {"file":".github/workflows/quality-full.yml","find":"SCRIPT_TESTS_SINCE: ${{ github.event_name == 'pull_request' && 'HEAD^1' || '' }}","replace":"SCRIPT_TESTS_SINCE: HEAD^1"}
 * @provenBy {"file":"scripts/lib/changed-since.ts","find":"p.includes('node_modules/'),","replace":"true,"}
 * @provenBy {"file":"scripts/lib/changed-since.ts","find":"(installsMoved && f","replace":"(!installsMoved && f"}
 * @provenBy {"file":"scripts/prove-locks.mts","find":"      INSTALLS_MOVED,","replace":""}
 * @provenBy {"file":"scripts/prove-locks.mts","find":"CHANGED === null ||","replace":"CHANGED !== undefined ||"}
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  changedSince,
  formatScope,
  installsChanged,
  lockedVersionChanged,
  proofAffected,
  sourceWithImports,
} from '../lib/changed-since.js';

const ROOT = path.resolve(__dirname, '../..');

describe('formatScope', () => {
  it('checks only the changed files the formatter reads', () => {
    expect(formatScope(['a/b.ts', 'c.md', 'd.yml', 'e.png'], false)).toEqual([
      'a/b.ts',
      'c.md',
    ]);
    expect(formatScope(['d.yml'], false)).toEqual([]);
  });

  it.each([
    '.oxfmtrc.json',
    'packages/x/.oxfmtrc.jsonc',
    '.gitignore',
    'packages/x/.editorconfig',
    '.agent/format-drift-baseline.json',
    'scripts/check-format-drift.ts',
    'scripts/lib/changed-since.ts',
  ])('checks everything when %s changed', (file) => {
    expect(formatScope(['a.ts', file], false)).toBeNull();
  });

  it('checks everything when the formatter itself changed', () => {
    expect(formatScope(['package-lock.json'], true)).toBeNull();
  });
});

describe('proofAffected', () => {
  const lock = {
    rel: 'scripts/__tests__/x.lock.test.ts',
    src: '',
    imports:
      "import { y } from '../run-y.js'; read('docs/named.md'); join(ROOT, 'scripts', 'joined.ts');",
    subjects: ['.github/workflows/subject.yml'],
  };

  it.each([
    lock.rel,
    '.github/workflows/subject.yml',
    'docs/named.md',
    'scripts/run-y.mts',
    'scripts/joined.ts',
    'package-lock.json',
    'scripts/prove-locks.mts',
    'scripts/lib/text-file.ts',
    'scripts/__tests__/vitest.config.mts',
  ])('proves the lock again when %s changed', (file) => {
    expect(proofAffected(lock, ['README.md', file])).toBe(true);
  });

  it('skips it when the lockfile moved no installed package', () => {
    const release = ['package-lock.json', 'packages/jwt/CHANGELOG.md'];
    expect(proofAffected(lock, release, false)).toBe(false);
    const names = { ...lock, imports: "read('package-lock.json')" };
    expect(proofAffected(names, release, false)).toBe(true);
  });

  it('skips it when the diff touches none of them', () => {
    expect(proofAffected(lock, ['packages/a/src/other.ts', '.nvmrc'])).toBe(
      false,
    );
    expect(proofAffected(lock, [])).toBe(false);
  });
});

describe('what a lock does not name itself', () => {
  it.each(['readdirSync(DIR)', "globSync('**')", "git('ls-files')"])(
    'proves a lock that calls %s again on a change where it looks',
    (call) => {
      const lock = {
        rel: 'x.lock.test.ts',
        src: `join(ROOT, 'docs', 'rules'); ${call}`,
        imports: '',
        subjects: ['.github/workflows/subject.yml'],
      };
      expect(proofAffected(lock, ['.github/workflows/new.yml'])).toBe(true);
      expect(proofAffected(lock, ['docs/rules/new.md'])).toBe(true);
      expect(proofAffected(lock, ['packages/a/src/new.ts'])).toBe(false);
      expect(proofAffected(lock, [])).toBe(false);
    },
  );

  it('knows a file with a generic name by its folder', () => {
    const lock = {
      rel: 'x.lock.test.ts',
      src: '',
      imports: "the action in 'report-failure' reads an index",
      subjects: [],
    };
    const action = (name: string) => `.github/actions/${name}/action.yml`;
    expect(proofAffected(lock, [action('report-failure')])).toBe(true);
    expect(proofAffected(lock, [action('setup')])).toBe(false);
    expect(proofAffected(lock, ['packages/a/src/index.ts'])).toBe(false);
  });

  it('knows a folder every package has by its parent', () => {
    const lock = {
      rel: 'x.lock.test.ts',
      src: "readdirSync(join(ROOT, 'docs')); 'src'; 'rules'; read('ci/scripts/x')",
      imports: "the rules' meta and docs; 'eslint-devkit/src'",
      subjects: [],
    };
    const hit = (file: string) => proofAffected(lock, [file]);
    expect(hit('docs/new.md')).toBe(true);
    expect(hit('ci/scripts/new.sh')).toBe(true);
    expect(hit('packages/eslint-devkit/src/index.ts')).toBe(true);
    expect(hit('packages/a/docs/rules/new.md')).toBe(false);
    expect(hit('apps/docs/content/rules/meta.json')).toBe(false);
    expect(hit('packages/a/AGENTS.md')).toBe(true);
  });

  it('follows imports: the lock names ilb-wild, which imports clone-repo', () => {
    const rel = 'scripts/__tests__/ilb-wild-measures-typescript.lock.test.ts';
    expect(fs.readFileSync(path.join(ROOT, rel), 'utf8')).not.toContain(
      'clone-repo',
    );
    const imports = sourceWithImports(rel, ROOT);
    const lock = { rel, src: '', imports, subjects: [] };
    expect(proofAffected(lock, ['benchmarks/lib/clone-repo.ts'])).toBe(true);
  });
});

describe('reading a real history', () => {
  let repo: string;
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
  const write = (file: string, value: unknown) =>
    fs.writeFileSync(path.join(repo, file), JSON.stringify(value));
  const lockfile = (oxfmt: string, vitest: string, own = '1.0.0') =>
    write('package-lock.json', {
      packages: {
        'packages/own': { version: own },
        'node_modules/oxfmt': { version: oxfmt },
        'node_modules/vitest': { version: vitest },
      },
    });
  const commit = () => {
    git('add', '-A');
    const config = [
      'user.name=t',
      'user.email=t@example.com',
      'commit.gpgsign=false',
      'core.hooksPath=/dev/null',
    ];
    git(...config.flatMap((c) => ['-c', c]), 'commit', '-qm', 'x');
  };

  beforeAll(() => {
    // Inside a git hook GIT_DIR names the real repository: never commit there.
    for (const key of Object.keys(process.env))
      if (key.startsWith('GIT_')) delete process.env[key];
    repo = fs.mkdtempSync(path.join(os.tmpdir(), 'changed-since-'));
    git('init', '-q');
    lockfile('3.0.0', '4.0.0');
    write('package.json', { private: true });
    write('plain.json', 1);
    write('gone.json', 2);
    write('old name.json', { a: 'long enough to be seen as a rename' });
    commit();
    lockfile('3.0.1', '4.0.0');
    write('package.json', {});
    write('added.json', 3);
    fs.rmSync(path.join(repo, 'gone.json'));
    git('mv', 'old name.json', 'new name.json');
    commit();
  });
  afterAll(() => fs.rmSync(repo, { recursive: true, force: true }));

  it('lists added, deleted and both names of renamed files', () => {
    expect(changedSince('HEAD^1', repo).sort()).toEqual([
      'added.json',
      'gone.json',
      'new name.json',
      'old name.json',
      'package-lock.json',
      'package.json',
    ]);
  });

  it('sees only the dependency whose locked version moved', () => {
    expect(lockedVersionChanged('oxfmt', 'HEAD^1', repo)).toBe(true);
    expect(lockedVersionChanged('vitest', 'HEAD^1', repo)).toBe(false);
    expect(() => lockedVersionChanged('absent', 'HEAD^1', repo)).toThrow();
  });

  it('tells a release from a change to what is installed', () => {
    expect(installsChanged('HEAD^1', repo)).toBe(true);
    lockfile('3.0.1', '4.0.0', '1.0.1');
    commit();
    expect(installsChanged('HEAD^1', repo)).toBe(false);
    expect(() => installsChanged('no-such-ref', repo)).toThrow();
  });
});

describe('the scope', () => {
  const formatDrift = (...args: string[]) =>
    spawnSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/check-format-drift.ts', ...args],
      { cwd: ROOT, encoding: 'utf8', timeout: 25_000 },
    );

  it('reaches the format check', () => {
    const run = formatDrift('--since=HEAD');
    expect(run.stdout).toContain('checked 0 changed file(s)');
    expect(run.status).toBe(0);
  });

  it('refuses a ref it would read as a file name', () => {
    expect(formatDrift('--since', 'HEAD').status).toBe(1);
  });

  it('reaches the lock prover', () => {
    // Read, not run: the prover runs this test, and cannot run inside itself.
    expect(
      fs.readFileSync(path.join(ROOT, 'scripts/prove-locks.mts'), 'utf8'),
    ).toMatch(
      /CHANGED === null \|\|\s+proofAffected\([^;]+CHANGED,\s+INSTALLS_MOVED,\s+\);/,
    );
  });

  it('fails on a base that does not exist', () => {
    expect(() => changedSince('no-such-ref', ROOT)).toThrow();
  });

  const job = (file: string, name: string) =>
    fs
      .readFileSync(path.join(ROOT, '.github/workflows', file), 'utf8')
      .split(`\n  ${name}:\n`)[1]
      .split(/\n {2}[a-z][\w-]*:\n/)[0];

  it('checks the formatting of a change, and all of it on main', () => {
    const scoped = job('quality.yml', 'oxlint');
    // Every commit, so HEAD^1, what the change was merged onto, is there.
    expect(scoped).toMatch(/^ +fetch-depth: 0\b/m);
    expect(scoped).toContain(
      '\n          npm run --silent check:format-drift -- --since=HEAD^1\n',
    );
    // In quality-full.yml because its final gate reports a red main.
    expect(job('quality-full.yml', 'scripts-tests')).toContain(
      "        if: github.event_name != 'pull_request'\n        run: npm run --silent check:format-drift\n",
    );
  });

  it('scopes the script tests on pull requests only', () => {
    expect(job('quality-full.yml', 'scripts-tests')).toContain(
      "SCRIPT_TESTS_SINCE: ${{ github.event_name == 'pull_request' && 'HEAD^1' || '' }}\n",
    );
  });

  it('skips a fixture test only when its script exists to be matched', () => {
    const config = fs.readFileSync(
      path.join(ROOT, 'scripts/__tests__/vitest.config.mts'),
      'utf8',
    );
    const listed = [...config.matchAll(/^ {2}'?([\w-]+)'?: '([^']+)',$/gm)];
    expect(listed.length).toBeGreaterThan(0);
    for (const [, name, subject] of listed)
      for (const file of [`scripts/__tests__/${name}.test.ts`, subject])
        expect(fs.existsSync(path.join(ROOT, file)), file).toBe(true);
  });

  it('scopes the lock proofs on pull requests only', () => {
    const body = job('quality-full.yml', 'scripts-tests');
    expect(body).toMatch(/^ +fetch-depth: 2\b/m);
    expect(body).toContain(
      "run: npm run --silent check:lock-proofs ${{ github.event_name == 'pull_request' && '-- --since=HEAD^1' || '' }}\n",
    );
  });
});
