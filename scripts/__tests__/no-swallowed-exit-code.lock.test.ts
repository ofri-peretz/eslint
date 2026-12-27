/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Workspace lock: a check piped into `tee` still fails its step.
 *
 * GitHub runs a `run:` step with `bash -e`, without `pipefail`, unless the step
 * names `shell: bash`. `check | tee log` then ends with tee's exit code, 0. Four
 * scheduled checks were written that way: on 2026-12-21 the control-band watcher
 * printed a breach and a stale snapshot, and the run was green (run 50805062697).
 *
 * @provenBy {"file":".github/workflows/integration-health.yml","find":"          set -o pipefail\n","replace":""}
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';

const WORKFLOWS = resolve(__dirname, '../../.github/workflows');

type Defaults = { run?: { shell?: string } };
type Step = { name?: string; run?: string; shell?: string };
type Job = { steps?: Step[]; defaults?: Defaults };
type Workflow = { jobs?: Record<string, Job>; defaults?: Defaults };

/** Text a step prints itself cannot fail, so only a command's output counts. */
const PIPED_CHECK = /^(?!\s*(?:echo|printf)\b).*\|\s*tee\b/m;
const PIPEFAIL = /^\s*set\s+-\w*o\s+pipefail\b/m;

function swallowed(source: string): string[] {
  const workflow = parse(source) as Workflow;
  return Object.entries(workflow.jobs ?? {}).flatMap(([id, job]) =>
    (job.steps ?? [])
      .filter((step) => {
        const shell =
          step.shell ??
          job.defaults?.run?.shell ??
          workflow.defaults?.run?.shell;
        const run = step.run ?? '';
        const pipe = run.search(PIPED_CHECK);
        return (
          pipe !== -1 && shell !== 'bash' && !PIPEFAIL.test(run.slice(0, pipe))
        );
      })
      .map((step) => `${id}: ${step.name ?? 'unnamed step'}`),
  );
}

describe('no step loses the exit code of a check it pipes into tee', () => {
  const files = readdirSync(WORKFLOWS).filter((f) => /\.ya?ml$/.test(f));

  it('reads the workflows, and at least one of them pipes into tee', () => {
    const piped = files.filter((f) =>
      PIPED_CHECK.test(readFileSync(join(WORKFLOWS, f), 'utf8')),
    );
    expect(piped.length).toBeGreaterThan(0);
  });

  it('tells a lost exit code from a kept one', () => {
    const step = (run: string, extra = '') =>
      `jobs:\n  a:\n    steps:\n      - name: s\n${extra}        run: |\n${run
        .split('\n')
        .map((line) => `          ${line}`)
        .join('\n')}\n`;
    expect(swallowed(step('check | tee log'))).toEqual(['a: s']);
    expect(swallowed(step('check | tee log\nset -o pipefail'))).toEqual([
      'a: s',
    ]);
    expect(swallowed(step('set -euo pipefail\ncheck | tee log'))).toEqual([]);
    expect(swallowed(step('check | tee log', '        shell: bash\n'))).toEqual(
      [],
    );
    expect(swallowed(step('echo done | tee log'))).toEqual([]);
  });

  it.each(files)('%s keeps every exit code', (file) => {
    expect(
      swallowed(readFileSync(join(WORKFLOWS, file), 'utf8')),
      "Use the shared run-with-summary action, or start the script with 'set -o pipefail'.",
    ).toEqual([]);
  });
});
