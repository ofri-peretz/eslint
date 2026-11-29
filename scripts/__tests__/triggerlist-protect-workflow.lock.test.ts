/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @provenBy {"file":".github/workflows/triggerlist-protect.yml","find":"BASE_SHA: ${{ github.event.pull_request.base.sha }}","replace":"BASE_SHA: origin/main"}
 * @provenBy {"file":".github/workflows/triggerlist-protect.yml","find":"    types: [opened, synchronize, reopened]\n","replace":"    types: [opened, synchronize, reopened]\n    paths: ['lefthook.yml']\n"}
 *
 * Lock: every pull request runs `triggerlist protect` in CI, in observe mode.
 *
 * protect flags a PR that edits a gate file (the `gates` in .sdlc/checklist.yaml) together with
 * the code those gates judge. Until this workflow it ran only in the hookset pre-push preset
 * (`npm run hook:triggerlist`), which a clone without hooks never runs and which leaves no record
 * an enforce decision can be read from. Held:
 *
 *   1. it runs on every PR push, with no `paths` filter (a gate and its code sit anywhere);
 *   2. it protects against the PR's base SHA, so the gate list is the base branch's;
 *   3. it is observe mode: no `--enforce`, and a flagged PR leaves a `::warning`.
 *
 * Sabotage proof: set BASE_SHA to `origin/main`, or add a `paths` filter, and this fails.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const WORKFLOW = resolve(
  __dirname,
  '..',
  '..',
  '.github/workflows/triggerlist-protect.yml',
);

interface Workflow {
  readonly on: {
    readonly pull_request?: {
      readonly types?: readonly string[];
      readonly paths?: unknown;
    };
  };
  readonly jobs: Record<
    string,
    { readonly steps: readonly { readonly run?: string }[] }
  >;
}

const workflow = (): Workflow =>
  parse(readFileSync(WORKFLOW, 'utf8')) as Workflow;
const runs = (): string =>
  Object.values(workflow().jobs)
    .flatMap((job) => job.steps.map((step) => step.run ?? ''))
    .join('\n');

describe('triggerlist protect runs on every pull request', () => {
  it('exists and runs on every PR push, with no paths filter', () => {
    expect(
      existsSync(WORKFLOW),
      `${WORKFLOW} is missing: protect would run only where hooks are installed`,
    ).toBe(true);
    const pr = workflow().on.pull_request;
    expect(pr?.types).toEqual(
      expect.arrayContaining(['opened', 'synchronize', 'reopened']),
    );
    expect(
      pr?.paths,
      'fix: drop the paths filter; a gate and its code can sit anywhere',
    ).toBeUndefined();
  });

  it('protects against the base SHA, read from the event', () => {
    expect(runs()).toMatch(/triggerlist@\d+ protect "\$BASE_SHA"/u);
    expect(JSON.stringify(workflow().jobs)).toContain(
      'github.event.pull_request.base.sha',
    );
  });

  it('stays in observe mode and leaves a warning to count', () => {
    expect(
      runs(),
      'fix: moving protect to --enforce takes a decision first',
    ).not.toContain('--enforce');
    expect(runs()).toContain('::warning title=triggerlist protect::');
  });
});
