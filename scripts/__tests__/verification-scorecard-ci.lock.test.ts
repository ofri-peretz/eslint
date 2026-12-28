/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @provenBy {"file":".github/workflows/verification-scorecard.yml","find":" --ci ","replace":" "}
 * @provenBy {"file":".github/workflows/verification-scorecard.yml","find":"      actions: read\n","replace":""}
 *
 * Lock: the weekly scorecard scores pass^3 per CI check, and a band holds it.
 *
 * `replz scorecard --ci` (replz 1.3.0, burgee#1936) reads the window's workflow runs through gh
 * and scores, per workflow, the chance three runs in a row pass on code that passes. A check
 * that needed re-runs to go green is a flaky instrument; `minPassK` in the band file fails the
 * weekly run when the least reliable check drops below it. Held:
 *
 *   1. the score step passes `--ci` and the band file to `--ratchet`;
 *   2. gh can read the runs: GH_TOKEN is set and the job may read actions;
 *   3. the band file carries a `minPassK` between 0 and 1.
 *
 * Sabotage proof: drop `--ci`, or the `actions: read` permission, and this fails.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const ROOT = resolve(__dirname, '..', '..');
const WORKFLOW = resolve(ROOT, '.github/workflows/verification-scorecard.yml');
const BANDS = resolve(ROOT, '.sdlc/bands/verification-scorecard.json');

interface Step {
  readonly name?: string;
  readonly run?: string;
  readonly with?: { readonly run?: string };
  readonly env?: Record<string, string>;
}
interface Job {
  readonly permissions?: Record<string, string>;
  readonly steps: readonly Step[];
}
interface Workflow {
  readonly permissions?: Record<string, string>;
  readonly jobs: Record<string, Job>;
}

const workflow = (): Workflow =>
  parse(readFileSync(WORKFLOW, 'utf8')) as Workflow;
/** The command a step runs, directly or through the shared run-with-summary action. */
const commandOf = (step: Step): string => step.run ?? step.with?.run ?? '';
const scoreStep = (): { job: Job; step: Step } => {
  const job = workflow().jobs.score;
  const step = job.steps.find((s) => commandOf(s).includes('scorecard'));
  if (!step) throw new Error('no step runs replz scorecard');
  return { job, step };
};

describe('the weekly scorecard scores pass^3 per CI check', () => {
  it('passes --ci and the band file', () => {
    const { step } = scoreStep();
    expect(commandOf(step)).toMatch(/replz@1 scorecard\b[^\n]* --ci\b/);
    expect(commandOf(step)).toContain(
      '--ratchet .sdlc/bands/verification-scorecard.json',
    );
  });

  it('lets gh read the workflow runs', () => {
    const { job, step } = scoreStep();
    expect(step.env?.GH_TOKEN).toBe('${{ github.token }}');
    const permissions = job.permissions ?? workflow().permissions ?? {};
    expect(permissions.actions).toBe('read');
  });

  it('holds pass^3 with a minPassK band', () => {
    const bands = JSON.parse(readFileSync(BANDS, 'utf8')) as {
      minPassK?: unknown;
    };
    expect(typeof bands.minPassK).toBe('number');
    expect(bands.minPassK).toBeGreaterThan(0);
    expect(bands.minPassK).toBeLessThanOrEqual(1);
  });
});
