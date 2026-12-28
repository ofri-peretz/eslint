/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Tests for the "did the release pipeline actually produce a release?" check.
 *
 * Run against real throwaway git repositories with stubbed `gh` and `npm`,
 * because the question is about a git ref and a registry — a mocked git would
 * only prove the mock agrees with itself.
 *
 * The two failure modes worth pinning are opposite mistakes, and this check
 * made both on its first day:
 *
 *   - crying wolf: counting an empty changeset (`---\n---\n`) as a queued
 *     release, so every internal-only PR reports a stalled pipeline. A 6-hourly
 *     cron that files a bogus issue every run gets muted, and then it is worth
 *     less than nothing.
 *   - staying silent: reading changesets from the working tree rather than
 *     main, so a feature branch's unmerged changeset reads as queued — and,
 *     worse, so that a question it could not answer passes as healthy.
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
  chmodSync,
  cpSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const SCRIPT = resolve(__dirname, '..', 'check-release-liveness.ts');
const REPO_ROOT = resolve(__dirname, '..', '..');
// `node --import <tsx loader>`: one process per run; the `tsx` CLI starts a second one.
const TSX_LOADER = pathToFileURL(
  join(REPO_ROOT, 'node_modules', 'tsx', 'dist', 'loader.mjs'),
).href;

/** Each test's own folders, so the tests can run side by side. */
const store = new AsyncLocalStorage<{ repo: string; stubs: string }>();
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

/** A stub executable earlier on PATH than the real one. */
function stub(name: string, body: string) {
  const p = join(here().stubs, name);
  writeFileSync(p, `#!/bin/sh\n${body}\n`);
  chmodSync(p, 0o755);
}

async function run(
  extraEnv: Record<string, string> = {},
): Promise<{ out: string; status: number }> {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;

  return outcome(['--import', TSX_LOADER, SCRIPT], {
    cwd: here().repo,
    env: {
      ...env,
      // Stubs first, so the script's `npm` and `gh` are the stubbed ones.
      PATH: `${here().stubs}:${env.PATH ?? ''}`,
      // Zero delay: these tests assert the RETRY COUNT and its findings, not
      // the wait between attempts. The production delay (15s) exists to ride
      // out real npm registry propagation lag -- see check-release-liveness.ts.
      RELEASE_LIVENESS_RETRY_DELAY_MS: '0',
      ...extraEnv,
    },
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
  const repo = mkdtempSync(join(tmpdir(), 'liveness-base-'));
  template = repo;
  await store.run({ repo, stubs: '' }, async () => {
    await git('init', '-q', '-b', 'main');
    // Written in one go: every `git config` is a process of its own.
    // A commit starts background maintenance, whose lock file can vanish mid-copy.
    appendFileSync(
      join(repo, '.git', 'config'),
      '[user]\n\temail = test@example.com\n\tname = Test\n[commit]\n\tgpgsign = false\n[maintenance]\n\tauto = false\n',
    );

    mkdirSync(join(repo, '.changeset'), { recursive: true });
    mkdirSync(join(repo, 'packages'), { recursive: true });
    // In sync with the registry, so version drift never confounds a changeset
    // assertion. `npm view <pkg>@latest version` -> 1.0.0.
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.0.0"}',
    );
    // A second healthy package, so a test about ONE unreachable package is not
    // silently also a test about the "this run compared nothing" guard.
    write(
      'packages/y/package.json',
      '{"name":"eslint-plugin-y","version":"1.0.0"}',
    );

    await git('add', '-A');
    await git('commit', '-q', '-m', 'base');
  });
});

afterAll(() => {
  rmSync(template, { recursive: true, force: true });
});

/** A test in its own copy of the repository, side by side with the others. */
const it = (name: string, body: () => Promise<void>) =>
  test.concurrent(name, async () => {
    const repo = mkdtempSync(join(tmpdir(), 'liveness-'));
    const stubs = mkdtempSync(join(tmpdir(), 'liveness-bin-'));
    try {
      cpSync(template, repo, { recursive: true });
      await store.run({ repo, stubs }, async () => {
        stub('npm', 'echo 1.0.0');
        stub('gh', 'echo 0'); // no open Version PR
        await body();
      });
    } finally {
      rmSync(repo, { recursive: true, force: true });
      rmSync(stubs, { recursive: true, force: true });
    }
  });

describe('empty changesets are not queued releases', () => {
  it('stays green when the only changeset declares no release', async () => {
    // `---\n---\n` is the repo's deliberate "this diff needs no release"
    // marker. Reporting it as a stall is how a 6-hourly cron earns its mute.
    write('.changeset/internal-only.md', '---\n---\n\nscripts-only change\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore: internal only');

    const { out, status } = await run();
    expect(status).toBe(0);
    expect(out).toContain('0 pending changeset(s)');
    expect(out).not.toContain('no-version-pr');
  });

  it('still reports a stall when a changeset does declare a release', async () => {
    write(
      '.changeset/real-release.md',
      '---\n"eslint-plugin-x": patch\n---\n\na real fix\n',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'fix: something');

    const { out, status } = await run();
    expect(status).toBe(1);
    expect(out).toContain('no-version-pr');
    expect(out).toContain('real-release.md');
  });
});

/**
 * Lock for #1816: this script's own workflow run can sit queued in GitHub
 * Actions for several minutes before a runner starts it (measured: created
 * 06:27:34Z, job started 06:35:05Z — about 7.5 minutes). In that window a
 * second, slightly later push landed, and ITS "version" job was still
 * running when this check sampled "is a Version PR open" at 06:36:12Z and
 * got "no". That job opened PR #1817 nineteen seconds later, at 06:36:33Z,
 * for the exact changeset this check was about to report as stalled.
 * `workflow_run` on `types: [completed]` (the #849 fix, see
 * release-liveness-race-lock.test.ts) only rules out a race with THIS run's
 * own trigger; it says nothing about a different, concurrently in-flight
 * run. Mirrors `releaseInFlight()` below, used for the same reason against
 * `release.yml`.
 */
describe('a version job still running is not reported as a stall', () => {
  it('does not flag a queued changeset while changesets-pr.yml has an in-progress push run on main', async () => {
    write(
      '.changeset/real-release.md',
      '---\n"eslint-plugin-x": patch\n---\n\na real fix\n',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'fix: something');
    // `gh pr list` still answers "no open Version PR" (no PR has landed yet).
    // `gh run list --workflow changesets-pr.yml` reports one non-completed
    // push run on main: the version job that would open it is still working.
    stub(
      'gh',
      `case "$*" in
        *"run list"*"changesets-pr.yml"*) echo 1 ;;
        *) echo 0 ;;
      esac`,
    );

    const { out, status } = await run();
    expect(status).toBe(0);
    // The held-back checked-message legitimately names the finding kind it
    // suppressed ("no-version-pr held back: ..."); the finding itself must
    // not be reported as an `::error::`.
    expect(out).not.toContain('::error::[no-version-pr]');
    expect(out).toContain('still in progress');
  });

  it('still reports the stall once changesets-pr.yml is no longer running', async () => {
    write(
      '.changeset/real-release.md',
      '---\n"eslint-plugin-x": patch\n---\n\na real fix\n',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'fix: something');
    // Default stub answers 0 for every `gh` call: no open PR,
    // and no in-progress version job either. A genuine stall.

    const { out, status } = await run();
    expect(status).toBe(1);
    expect(out).toContain('no-version-pr');
  });
});

describe('changesets are read from main, not the checkout', () => {
  it('ignores a changeset that exists only on a feature branch', async () => {
    // Unmerged is not queued. Reading the working tree reports every in-flight
    // branch as a stalled pipeline.
    await git('checkout', '-q', '-b', 'feature');
    write(
      '.changeset/not-merged-yet.md',
      '---\n"eslint-plugin-x": patch\n---\n\nstill in review\n',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'feat: wip');

    const { out, status } = await run();
    expect(status).toBe(0);
    expect(out).toContain('0 pending changeset(s)');
  });
});

describe('an unpublished bump is reported', () => {
  it('flags a package whose version on main is ahead of npm', async () => {
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.1.0"}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore: version packages');

    const { out, status } = await run();
    expect(status).toBe(1);
    expect(out).toContain('unpublished-bump');
    expect(out).toContain('1.1.0');
  });
});

/**
 * Lock for #973: a scheduled run landed seconds after `release.yml` finished
 * publishing `eslint-plugin-maintainability@3.2.6`, read npm before the
 * registry's own metadata caught up (npm recorded the write at 15:56:08Z; the
 * check asked around 15:55:20Z), and filed "Release pipeline is stalled"
 * against a pipeline that had, in fact, just delivered. A single npm query
 * cannot tell registry propagation lag apart from a real stall -- both look
 * identical as one snapshot. Only asking again does.
 */
describe('registry propagation lag is retried before it becomes a finding', () => {
  it('does not flag a package that catches up to npm within the retry budget', async () => {
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.1.0"}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore: version packages');

    // First call (the initial check) still reads the stale version, as npm's
    // read replicas would for a few seconds after a real publish. By the
    // second call -- the first retry -- it has propagated.
    stub(
      'npm',
      `case "$*" in
        *eslint-plugin-x*)
          n=$(cat "${here().stubs}/x-calls" 2>/dev/null || echo 0)
          n=$((n + 1))
          echo "$n" > "${here().stubs}/x-calls"
          if [ "$n" -lt 2 ]; then echo 1.0.0; else echo 1.1.0; fi
          ;;
        *) echo 1.0.0 ;;
      esac`,
    );

    const { out, status } = await run();
    expect(status).toBe(0);
    expect(out).not.toContain('unpublished-bump');
    expect(out).toContain('caught up on retry');
  });

  it('still flags a package that stays ahead of npm through every retry', async () => {
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.1.0"}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore: version packages');
    // Default stub always answers 1.0.0 -- a genuine stall,
    // never resolved by asking again.

    const { out, status } = await run();
    expect(status).toBe(1);
    expect(out).toContain('unpublished-bump');
    expect(out).not.toContain('caught up on retry');
  });
});

/**
 * Lock for #1162: a `schedule` run asked npm about
 * `eslint-plugin-secure-coding` at 04:17Z, npm still answered 5.4.15, and the
 * check filed "Release pipeline is stalled" -- against a `release.yml` run
 * from the very same push whose publish step for that exact package did not
 * start until 04:52Z. The 2-retry/15s budget rides out npm's own replication
 * lag (seconds); it was never going to ride out a still-running release
 * pipeline (over an hour, end to end, once Actions is queuing runners). npm
 * had 5.4.16 within the hour -- this was never a stall.
 */
describe('a release still running is not reported as a stall', () => {
  it('does not flag a package ahead of npm while release.yml has an in-progress run', async () => {
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.1.0"}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore: version packages');
    // npm never catches up within the retry budget -- the publish job simply
    // has not run yet, which no amount of short-interval retrying fixes.
    // `gh run list --workflow release.yml` reports one non-completed run.
    stub(
      'gh',
      `case "$*" in
        *"run list"*"release.yml"*) echo 1 ;;
        *) echo 0 ;;
      esac`,
    );

    const { out, status } = await run();
    expect(status).toBe(0);
    expect(out).not.toContain('unpublished-bump');
    expect(out).toContain('release.yml is currently running');
  });

  it('still flags the same package once release.yml is no longer running', async () => {
    write(
      'packages/x/package.json',
      '{"name":"eslint-plugin-x","version":"1.1.0"}',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore: version packages');
    // Default stub reports 0 in-progress runs for every `gh`
    // call, release.yml included -- a genuine stall, not a race.

    const { out, status } = await run();
    expect(status).toBe(1);
    expect(out).toContain('unpublished-bump');
  });
});

/**
 * A question this check could not ask must never read as a clean answer.
 *
 * The original version caught any `npm view` failure and `continue`d. With one
 * package unreachable and thirty fine, `compared` stayed above zero, no finding
 * was recorded, and the run exited 0 having never looked at the one that
 * mattered — the same shape as the stalled pipeline it was written to detect,
 * reproduced inside the detector. Found in review, not by these tests, so they
 * are here now.
 */
describe('npm query failures fail closed', () => {
  it('treats a 404 as a pending first release, not a stall', async () => {
    // release.yml prints "🆕 first release" for this and publishes.
    // 404 for x only; y still answers, so `compared` stays above zero and this
    // asserts the 404 path rather than the nothing-checked guard.
    stub(
      'npm',
      'case "$*" in *eslint-plugin-x*) echo "npm error code E404" >&2; exit 1 ;; esac; echo 1.0.0',
    );

    const { out, status } = await run();
    expect(status).toBe(0);
    expect(out).toContain('never published');
    expect(out).not.toContain('query-failed');
  });

  it('reports a non-404 failure instead of skipping the package', async () => {
    stub(
      'npm',
      'case "$*" in *eslint-plugin-x*) echo "npm error network ETIMEDOUT" >&2; exit 1 ;; esac; echo 1.0.0',
    );

    const { out, status } = await run();
    expect(status).toBe(1);
    expect(out).toContain('query-failed');
    expect(out).toContain('eslint-plugin-x');
  });

  it('reports an empty version rather than accepting it', async () => {
    stub('npm', 'echo ""');

    expect((await run()).status).toBe(1);
  });
});

describe('only a version ahead of the registry is a stall', () => {
  it('does not flag a registry that is ahead of main', async () => {
    // A hotfix published out-of-band, or a revert on main. Worth knowing —
    // but calling it an unpublished bump would be false.
    stub('npm', 'echo 2.0.0');

    const { out, status } = await run();
    expect(out).not.toContain('unpublished-bump');
    expect(out).toContain('registry-ahead');
    expect(status).toBe(1);
  });

  it('treats a stable release as newer than its own prerelease', async () => {
    // main 1.0.0 vs npm 1.0.0-rc.1: main is ahead, so this IS an unpublished
    // bump. A naive string compare would call 1.0.0 < 1.0.0-rc.1.
    stub('npm', 'echo 1.0.0-rc.1');

    const { out, status } = await run();
    expect(status).toBe(1);
    expect(out).toContain('unpublished-bump');
  });
});

/**
 * The working-tree fallback is the path that runs when everything else has
 * already gone wrong — a shallow CI checkout with no `main` ref to read. It
 * must obey the same empty-changeset rule as the git path, or the cry-wolf
 * failure survives in exactly the situation where a false alarm is least
 * affordable.
 */
describe('the working-tree fallback applies the same rules', () => {
  const loseMain = async () => {
    // Detach and delete every ref named main, so neither `origin/main` nor
    // `main` resolves and `pendingChangesets()` must fall back.
    await git('checkout', '-q', '--detach');
    await git('branch', '-q', '-D', 'main');
  };

  it('ignores an empty changeset even with no main ref to read', async () => {
    await loseMain();
    write('.changeset/internal-only.md', '---\n---\n\nscripts-only change\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'chore: internal only');

    const { out, status } = await run();
    expect(out).toContain('working tree');
    expect(out).toContain('0 pending changeset(s)');
    expect(out).not.toContain('no-version-pr');
    expect(status).toBe(0);
  });

  it('still counts a real changeset in the fallback', async () => {
    await loseMain();
    write(
      '.changeset/real.md',
      '---\n"eslint-plugin-x": patch\n---\n\na real fix\n',
    );
    await git('add', '-A');
    await git('commit', '-q', '-m', 'fix: something');

    const { out, status } = await run();
    expect(out).toContain('working tree');
    expect(out).toContain('no-version-pr');
    expect(status).toBe(1);
  });
});
