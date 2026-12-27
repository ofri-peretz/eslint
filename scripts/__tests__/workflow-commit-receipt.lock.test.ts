/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @provenBy {"file":".github/workflows/docs-data.yml","find":"-m \"Verified-by: none (generated data written by this workflow; no test covers it)\"","replace":""}
 *
 * Lock: every commit a workflow or composite action writes carries a provedone receipt.
 *
 * The data workflows open their PRs with RELEASE_BOT_PAT, so the PR author is the owner and
 * hookset's `provedone receipts` check reads every commit. `commit-via-pr` committed with
 * `git commit -m "$MESSAGE"` alone, so every PR it opened (cve-latency, peer-health,
 * resource-profile, real-source-scan, comparison-refresh, control-bands) went red with no
 * `Verified-by:` line (#1836). docs-data.yml already carried one (#1797); this holds them all.
 * `commit-via-pr` now runs the shared ts-monorepo-ci action, whose own test checks its receipt.
 *
 * For each `git commit`, the `Verified-by:` line is read from the command (its next few lines,
 * for a multi-line `-m`) or, for `git commit -F`, from the lines that write the file, and
 * provedone's own `verdict` must accept it.
 *
 * Sabotage proof: drop the second `-m` from docs-data.yml and this fails naming it.
 */

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { verdict } from 'provedone';
import { describe, expect, it } from 'vitest';

const GITHUB = resolve(__dirname, '..', '..', '.github');

const files = [
  ...readdirSync(resolve(GITHUB, 'workflows'))
    .filter((f) => /\.ya?ml$/u.test(f))
    .map((f) => `workflows/${f}`),
  ...readdirSync(resolve(GITHUB, 'actions'))
    .map((d) => `actions/${d}/action.yml`)
    .filter((f) => existsSync(resolve(GITHUB, f))),
];

/** The receipt line a commit command writes, or '' when it writes none. */
const receiptOf = (lines: readonly string[], at: number): string => {
  const line = lines[at] ?? '';
  const window = /\s-F\s/u.test(line)
    ? lines.slice(Math.max(0, at - 20), at)
    : lines.slice(at, at + 5);
  const found = window.join('\n').match(/Verified-by:[^"\n]*/u);
  return found ? found[0].replaceAll(/\$\{?GITHUB_RUN_ID\}?/gu, '123') : '';
};

const commits = files.flatMap((file) => {
  const lines = readFileSync(resolve(GITHUB, file), 'utf-8').split('\n');
  return lines.flatMap((line, at) =>
    /^\s*git commit\b/u.test(line)
      ? [{ file, line: line.trim(), receipt: receiptOf(lines, at) }]
      : [],
  );
});

describe('workflow commits carry a receipt', () => {
  it('finds the commits it guards', () => {
    expect(commits.map((c) => c.file)).toEqual(
      expect.arrayContaining(['workflows/docs-data.yml']),
    );
  });

  it.each(commits)('$file: $line', ({ receipt }) => {
    const v = verdict(`chore(workspace): data\n\n${receipt}\n`);
    expect(
      v.ok,
      `${v.reason}. fix: add -m "Verified-by: none (data a workflow recorded: run $GITHUB_RUN_ID)"`,
    ).toBe(true);
  });

  it('refuses a commit with no receipt, so the lock still bites', () => {
    expect(
      verdict(
        `chore(workspace): data\n\n${receiptOf(['git commit -m "$MESSAGE"'], 0)}\n`,
      ).ok,
    ).toBe(false);
  });
});
