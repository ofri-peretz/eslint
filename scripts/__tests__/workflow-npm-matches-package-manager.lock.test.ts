/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @provenBy {"file":".github/workflows/node-version-matrix.yml","find":"      - name: Use the npm package.json pins\n","replace":"      - name: Use the bundled npm\n        if: false\n"}
 *
 * Lock: a job that installs on a Node other than .nvmrc's first switches to the npm that
 * `package.json#packageManager` pins.
 *
 * Each Node bundles its own npm. Node 22.13 ships npm 10, which refuses a lockfile npm 11 wrote
 * when a nested override (`@verdaccio/core: { minimatch: ^11.0.10 }`) resolves past the version
 * the dependency declares: "lock file's minimatch@11.0.10 does not satisfy minimatch@11.0.3".
 * The nightly Node Version Matrix went red that way on 2026-12-06, the first night after eslint#1972
 * added those overrides; every PR check installs on .nvmrc's Node 24 and stayed green.
 *
 * Held: in every workflow, a job whose `actions/setup-node` step names a `node-version` (not
 * `node-version-file`) and that runs `npm ci` has, before that `npm ci`, a step that runs
 * `npm install -g` of the packageManager pin, read from package.json rather than copied.
 *
 * Sabotage proof: drop the step (or move it after `npm ci`) and this fails.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const ROOT = resolve(__dirname, '..', '..');
const WORKFLOWS = resolve(ROOT, '.github/workflows');

interface Step {
  readonly uses?: string;
  readonly run?: string;
  readonly if?: unknown;
  readonly with?: Record<string, unknown>;
}

interface Workflow {
  readonly jobs?: Record<string, { readonly steps?: readonly Step[] }>;
}

const PIN_STEP =
  /npm install -g "\$\(node -p "require\('\.\/package\.json'\)\.packageManager"\)"/;

/** `file:job` for each job that runs `npm ci` on an explicit Node without the pin first. */
const unpinnedInstalls = (): string[] => {
  const found: string[] = [];
  for (const file of readdirSync(WORKFLOWS).filter((name) =>
    /\.ya?ml$/.test(name),
  )) {
    const workflow = parse(
      readFileSync(resolve(WORKFLOWS, file), 'utf8'),
    ) as Workflow;
    for (const [id, job] of Object.entries(workflow.jobs ?? {})) {
      let explicitNode = false;
      let pinned = false;
      for (const step of job.steps ?? []) {
        if (step.uses?.startsWith('actions/setup-node')) {
          explicitNode = step.with?.['node-version'] !== undefined;
          pinned = false;
        }
        if (step.if === undefined && PIN_STEP.test(step.run ?? ''))
          pinned = true;
        if (/\bnpm ci\b/.test(step.run ?? '') && explicitNode && !pinned) {
          found.push(`${file}:${id}`);
        }
      }
    }
  }
  return found;
};

describe('npm ci on a non-.nvmrc Node uses the pinned npm', () => {
  it('package.json pins npm through packageManager', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(ROOT, 'package.json'), 'utf8'),
    ) as {
      packageManager?: string;
    };
    expect(manifest.packageManager).toMatch(/^npm@\d+\.\d+\.\d+$/);
  });

  it('every such job installs the packageManager npm before npm ci', () => {
    expect(unpinnedInstalls()).toEqual([]);
  });
});
