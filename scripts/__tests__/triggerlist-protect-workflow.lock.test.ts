/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @provenBy {"file":".github/workflows/quality.yml","find":"uses: ofri-peretz/ts-monorepo-ci/triggerlist-protect@","replace":"uses: ofri-peretz/ts-monorepo-ci/setup@"}
 * @provenBy {"file":".github/workflows/quality.yml","find":"    name: triggerlist protect\n    needs: [oxlint]\n","replace":"    name: triggerlist protect\n    needs: [recall]\n"}
 *
 * Lock: every pull request runs `triggerlist protect` in CI, in observe mode.
 *
 * protect flags a PR that edits a gate file (the `gates` in .sdlc/checklist.yaml) together with
 * the code those gates judge. The pre-push hook runs it too (`npm run hook:triggerlist`), but a
 * clone without hooks never does. It is a step of quality.yml's `oxlint` job, from the shared
 * action in ofri-peretz/ts-monorepo-ci, which reads the PR's base SHA (so the gate list is the
 * base branch's), warns per flagged PR and has no enforce mode. Held:
 *
 *   1. it runs on every PR push, with no `paths` filter (a gate and its code sit anywhere);
 *   2. the action is pinned, and runs even after another check in the job failed;
 *   3. the required name fails whenever the job that runs it did not pass.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

interface Step {
  readonly uses?: string;
  readonly if?: string;
  readonly run?: string;
  readonly with?: Readonly<Record<string, unknown>>;
}
interface Workflow {
  readonly on: { readonly pull_request?: Record<string, unknown> | null };
  readonly jobs: Record<
    string,
    {
      readonly name?: string;
      readonly needs?: readonly string[];
      readonly if?: string;
      readonly steps: readonly Step[];
    }
  >;
}

const workflow = parse(
  readFileSync(
    resolve(__dirname, '..', '..', '.github/workflows/quality.yml'),
    'utf8',
  ),
) as Workflow;

describe('triggerlist protect runs on every pull request', () => {
  it('runs on every PR push, with no paths filter', () => {
    expect(workflow.on).toHaveProperty('pull_request');
    const pr = workflow.on.pull_request ?? {};
    expect(
      pr,
      'fix: drop the paths filter; a gate and its code can sit anywhere',
    ).not.toHaveProperty('paths');
    expect(pr).not.toHaveProperty('paths-ignore');
    expect(pr, 'the default types include every push').not.toHaveProperty(
      'types',
    );
    expect(workflow.jobs['oxlint']?.if).toBeUndefined();
  });

  it('is the pinned shared action, whatever failed before it', () => {
    const steps = workflow.jobs['oxlint']?.steps ?? [];
    const step = steps.find((s) => s.uses?.includes('/triggerlist-protect@'));
    expect(step?.uses).toMatch(
      /^ofri-peretz\/ts-monorepo-ci\/triggerlist-protect@[0-9a-f]{40}$/u,
    );
    expect(step?.if).toBe('${{ !cancelled() }}');
    expect(steps[0]?.with?.['fetch-depth']).toBe(0);
  });

  it('keeps the required name, failing when the shared job did not pass', () => {
    const gate = workflow.jobs['triggerlist-protect'];
    expect(gate?.name).toBe('triggerlist protect');
    expect(gate?.needs).toEqual(['oxlint']);
    expect(gate?.if).toBe(
      "${{ always() && needs.oxlint.result != 'success' }}",
    );
    expect(gate?.steps).toEqual([{ run: 'exit 1' }]);
  });
});
