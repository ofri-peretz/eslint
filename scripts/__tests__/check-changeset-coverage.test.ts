/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Tests for the "does this branch need a changeset?" gate.
 *
 * Run against real throwaway git repositories, because the whole question is
 * about a diff — a mocked git would only prove the mock agrees with itself.
 *
 * The two failure modes worth pinning are both ways of *wrongly passing*:
 *
 *   - an empty changeset (`---\n---\n`) vouching for a source change it says
 *     nothing about, so a release ships with no version bump and no entry;
 *   - git being unable to compute the diff at all and the gate reporting a
 *     clean pass, which is indistinguishable from a real one and so gets
 *     nobody's attention;
 *   - one changeset naming one package vouching for a diff that changed
 *     twenty, which is how eighteen plugins nearly shipped unversioned.
 */

import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { AsyncLocalStorage } from 'node:async_hooks';
import { execFile } from 'node:child_process';
import {
  appendFileSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  cpSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const SCRIPT = resolve(__dirname, '..', 'check-changeset-coverage.ts');
const REPO_ROOT = resolve(__dirname, '..', '..');
// `node --import <tsx loader>`: one process per run; the `tsx` CLI starts a second one.
const TSX_LOADER = pathToFileURL(
  join(REPO_ROOT, 'node_modules', 'tsx', 'dist', 'loader.mjs'),
).href;

/** Each test's own folders, so the tests can run side by side. */
const store = new AsyncLocalStorage<{ repo: string }>();
const here = () => store.getStore()!;
const exec = promisify(execFile);

async function git(...args: string[]) {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  await exec('git', args, { cwd: here().repo, env });
}

function write(rel: string, content: string) {
  const full = join(here().repo, rel);
  mkdirSync(join(full, '..'), { recursive: true });
  writeFileSync(full, content);
}

/**
 * Run the gate inside the throwaway repo.
 *
 * Both streams, whatever the exit code: the "missing changeset" advisory is
 * written to stderr and exits 0, so a stdout-only helper reads it as empty
 * output and the assertions pass vacuously.
 */
async function run(
  ...args: string[]
): Promise<{ out: string; status: number }> {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;

  // The repo-local `tsx`, loaded by path. The throwaway repo has no
  // manifest, and NODE_PATH does not steer `npx` executable resolution — so
  // `npx tsx` there could pick a global, cached, or freshly-fetched version
  // and the test would silently be exercising a different toolchain.
  return outcome(['--import', TSX_LOADER, SCRIPT, ...args], {
    cwd: here().repo,
    env,
  });
}

/** Both output streams and the exit code, also when the script fails. */
async function outcome(
  args: string[],
  options: { cwd: string; env: NodeJS.ProcessEnv },
): Promise<{ out: string; status: number }> {
  try {
    const { stdout, stderr } = await exec(process.execPath, args, options);
    return { out: `${stdout}${stderr}`, status: 0 };
  } catch (error) {
    const failed = error as {
      stdout?: string;
      stderr?: string;
      code?: number | string;
    };
    return {
      out: `${failed.stdout ?? ''}${failed.stderr ?? ''}`,
      status: typeof failed.code === 'number' ? failed.code : 1,
    };
  }
}

// The base repository is built once and copied per test.
let template: string;

beforeAll(async () => {
  const repo = mkdtempSync(join(tmpdir(), 'coverage-gate-base-'));
  template = repo;
  await store.run({ repo }, async () => {
    await git('init', '-q', '-b', 'main');
    // Written in one go: every `git config` is a process of its own.
    // A commit starts background maintenance, whose lock file can vanish mid-copy.
    appendFileSync(
      join(repo, '.git', 'config'),
      '[user]\n\temail = test@example.com\n\tname = Test\n[commit]\n\tgpgsign = false\n[maintenance]\n\tauto = false\n',
    );

    mkdirSync(join(repo, '.changeset'), { recursive: true });
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.0.0"}',
    );
    write('packages/x/src/index.ts', 'export const a = 1;\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'base');
    await git('branch', 'base-ref');
  });
});

afterAll(() => {
  rmSync(template, { recursive: true, force: true });
});

/** A test in its own copy of the repository, side by side with the others. */
const it = (name: string, body: () => Promise<void>) =>
  test.concurrent(name, async () => {
    const repo = mkdtempSync(join(tmpdir(), 'coverage-gate-'));
    try {
      cpSync(template, repo, { recursive: true });
      await store.run({ repo }, body);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });

describe('a changeset covers the packages it NAMES, not the whole diff', () => {
  /** A second workspace, so a diff can span two packages. */
  function addSecondPackage() {
    write(
      'packages/y/package.json',
      '{"name":"eslint-plugin-y","version":"1.0.0"}',
    );
    write('packages/y/src/index.ts', 'export const b = 1;\n');
  }

  it('reports partial when a changed package is named by nothing', async () => {
    // The exact shape that reached CI on feat/fp-precision-ratchet: real
    // source changes in two packages, a changeset for one of them, and the
    // old gate reporting a clean pass.
    addSecondPackage();
    await git('add', '-A');
    await git('commit', '-q', '-m', 'add y');
    await git('branch', '-f', 'base-ref');

    write('packages/x/src/index.ts', 'export const a = 2;\n');
    write('packages/y/src/index.ts', 'export const b = 2;\n');
    write(
      '.changeset/only-x.md',
      "---\n'eslint-plugin-x': patch\n---\n\nfix: only x is declared\n",
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'change both');

    const { out, status } = await run('--since=base-ref', '--strict');
    expect(out).toContain('eslint-plugin-y');
    expect(out).not.toContain('- packages/x');
    expect(status).toBe(1);
  });

  it('matches on the PUBLISHED name, not the directory', async () => {
    // `packages/eslint-devkit` publishes as `@interlace/eslint-devkit`.
    // Comparing directories would mark every scoped package uncovered forever.
    write(
      'packages/devkit/package.json',
      '{"name":"@interlace/devkit","version":"1.0.0"}',
    );
    write('packages/devkit/src/index.ts', 'export const c = 1;\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'add devkit');
    await git('branch', '-f', 'base-ref');

    write('packages/devkit/src/index.ts', 'export const c = 2;\n');
    write(
      '.changeset/scoped.md',
      "---\n'@interlace/devkit': minor\n---\n\nfeat: a scoped package\n",
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'change devkit');

    const { out, status } = await run('--since=base-ref', '--strict');
    expect(out).toContain('Every changed workspace is named');
    expect(status).toBe(0);
  });

  it('a private workspace needs no changeset — nobody installs it', async () => {
    // `apps/docs` is deployed, not published. There is no version to bump and
    // no npm changelog to write into, so demanding a changeset for it is a
    // demand nobody can satisfy meaningfully. Caught in the wild by a refresh
    // of a cached JSON file under `apps/docs/src/data/`.
    write(
      'apps/site/package.json',
      '{"name":"site","version":"1.0.0","private":true}',
    );
    write('apps/site/src/index.ts', 'export const s = 1;\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'add private app');
    await git('branch', '-f', 'base-ref');

    write('apps/site/src/index.ts', 'export const s = 2;\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'change private app');

    const { out, status } = await run('--since=base-ref', '--strict');
    expect(out).toContain('No changeset needed');
    expect(status).toBe(0);
  });

  it('deleting a private workspace needs no changeset', async () => {
    // Removing a package that was never published ships nothing, and no
    // changeset can name a package that no longer exists. The gate read
    // `private` from the working tree, found no package.json, and demanded one.
    write(
      'packages/gone/package.json',
      '{"name":"oxlint-plugin-gone","version":"1.0.0","private":true}',
    );
    write('packages/gone/index.js', 'module.exports = {};\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'add private package');
    await git('branch', '-f', 'base-ref');

    await git('rm', '-rq', 'packages/gone');
    await git('commit', '-q', '-m', 'remove private package');

    const { out, status } = await run('--since=base-ref', '--strict');
    expect(out).toContain('No changeset needed');
    expect(status).toBe(0);
  });

  it('a test-only change under src/ needs no changeset', async () => {
    // `files` publishes dist/ only, so a test cannot reach a consumer. The
    // pattern used to match `src/**` wholesale and demanded a changeset for
    // ten plugins whose only change was a new case.
    write('packages/x/src/index.test.ts', "it('works', () => {});\n");
    await git('add', '-A');
    await git('commit', '-q', '-m', 'test only');

    const { out, status } = await run('--since=base-ref', '--strict');
    expect(out).toContain('No changeset needed');
    expect(status).toBe(0);
  });
});

describe('empty changesets do not count as coverage', () => {
  it('reports missing when a source change is paired with an empty changeset', async () => {
    write('packages/x/src/index.ts', 'export const a = 2;\n');
    write('.changeset/empty.md', '---\n---\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'change');

    const { out } = await run('--since=base-ref');
    expect(out).toContain('no changeset');
    expect(out).toContain('packages/x');
  });

  it('accepts a quoted bump — valid YAML changesets itself parses', async () => {
    // A regex over the frontmatter rejected this and reported the PR as
    // uncovered, for a changeset that is entirely well-formed.
    write('packages/x/src/index.ts', 'export const a = 2;\n');
    write(
      '.changeset/quoted.md',
      '---\n"eslint-plugin-x": "patch"\n---\n\nfix: a real change\n',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'change');

    const { out, status } = await run('--since=base-ref');
    expect(status).toBe(0);
    expect(out).toContain('Every changed workspace is named');
  });

  it('reports present when the changeset declares a release', async () => {
    write('packages/x/src/index.ts', 'export const a = 2;\n');
    write(
      '.changeset/real.md',
      "---\n'eslint-plugin-x': patch\n---\n\nfix: a real change\n",
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'change');

    const { out, status } = await run('--since=base-ref');
    expect(status).toBe(0);
    expect(out).toContain('Every changed workspace is named');
  });
});

describe('what counts as consumer-visible', () => {
  it('does not demand a changeset for a CHANGELOG-only edit', async () => {
    // The circular case the old `changeset status` gate got wrong: editing a
    // changelog demanded a changeset, which when consumed edits the changelog.
    write('packages/x/CHANGELOG.md', '# eslint-plugin-x\n\n## 1.0.0\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'changelog');

    const { out, status } = await run('--since=base-ref');
    expect(status).toBe(0);
    expect(out).toContain('No changeset needed');
  });

  it('does not demand one for tests or scripts', async () => {
    write('packages/x/src/index.test.ts', 'test\n');
    write('scripts/thing.ts', 'export const b = 1;\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'tests');

    // `src/**` is the rule, and a test file lives there — so this asserts the
    // documented behaviour rather than a hoped-for one.
    const { status } = await run('--since=base-ref');
    expect(status).toBe(0);
  });

  it('does demand one for a package.json change', async () => {
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.0.1"}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'manifest');

    expect((await run('--since=base-ref')).out).toContain('no changeset');
  });
});

describe('unknowable diffs fail loudly', () => {
  it('exits non-zero rather than reporting a clean pass', async () => {
    // A gate that answers "fine" when it could not look is worse than no gate.
    const { out, status } = await run('--since=refs/heads/does-not-exist');

    expect(status).toBe(1);
    expect(out).not.toContain('No changeset needed');
    expect(out.toLowerCase()).toContain('cannot determine');
  });
});

describe('--strict', () => {
  it('turns a missing changeset into a non-zero exit', async () => {
    write('packages/x/src/index.ts', 'export const a = 3;\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'change');

    expect((await run('--since=base-ref')).status).toBe(0);
    expect((await run('--since=base-ref', '--strict')).status).toBe(1);
  });
});

/**
 * A package.json is not one atom.
 *
 * The rule used to treat every byte of a manifest as shippable, so a
 * repo-wide script edit (`tsc` -> `tsgo` across 33 manifests) demanded a
 * changeset per package while changing nothing a consumer could observe. A
 * gate that fires on work like that is one people learn to bypass — and a
 * bypassed gate is why a package can merge with no changeset, never get a
 * version bump, and never publish.
 *
 * Both directions are pinned here: the false positive must stay dead, and the
 * real signal must stay alive.
 */
describe('package.json changes are judged per field', () => {
  it('ignores a build-time-only edit (scripts)', async () => {
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.0.0","scripts":{"typecheck":"tsgo -p ."}}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore: tsc -> tsgo');

    const { out, status } = await run('--since=base-ref', '--strict');
    expect(status).toBe(0);
    expect(out).toContain('No changeset needed');
  });

  it('ignores a devDependencies bump', async () => {
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.0.0","devDependencies":{"vitest":"^3.0.0"}}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore(deps): bump vitest');

    expect((await run('--since=base-ref', '--strict')).status).toBe(0);
  });

  for (const [field, manifest] of [
    ['version', '{"name":"eslint-plugin-x","version":"1.1.0"}'],
    [
      'exports',
      '{"name":"eslint-plugin-x","version":"1.0.0","exports":{".":"./dist/index.js"}}',
    ],
    [
      'peerDependencies',
      '{"name":"eslint-plugin-x","version":"1.0.0","peerDependencies":{"eslint":"^9.0.0"}}',
    ],
    [
      'engines',
      '{"name":"eslint-plugin-x","version":"1.0.0","engines":{"node":">=20"}}',
    ],
  ] as const)
    it(`still demands a changeset when ${field} changes`, async () => {
      write('packages/x/package.json', manifest);
      await git('add', '-A');
      await git('commit', '-q', '-m', 'change');

      const { out, status } = await run('--since=base-ref', '--strict');
      expect(status).toBe(1);
      expect(out).toContain('packages/x');
    });

  it('treats an unparseable manifest as shippable rather than passing it', async () => {
    // The question became unanswerable. An unanswerable question must not be
    // reported as "no release needed" — that is the vacuous pass the rest of
    // this file exists to prevent.
    write('packages/x/package.json', '{ this is not json');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'break the manifest');

    expect((await run('--since=base-ref', '--strict')).status).toBe(1);
  });

  it('treats a brand-new package as shippable', async () => {
    write(
      'packages/y/package.json',
      '{"name":"eslint-plugin-y","version":"1.0.0"}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'feat: new package');

    const { out, status } = await run('--since=base-ref', '--strict');
    expect(status).toBe(1);
    expect(out).toContain('packages/y');
  });
});
