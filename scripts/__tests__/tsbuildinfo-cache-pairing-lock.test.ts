/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * `.tsbuildinfo` and `dist` are one unit, or they are not cached at all.
 *
 * On 2026-09-01 the setup action cached `packages/<pkg>/.tsbuildinfo` without
 * `packages/<pkg>/dist` — dist having been dropped for size, which was a real
 * concern: it once took this repo's cache store to 36.89 GB against a 10 GB
 * budget, where GitHub LRU-evicts and `restore-keys` has nothing to fall back
 * to.
 *
 * But splitting them is incoherent. `tsgo --build` reads the buildinfo,
 * concludes every project is up to date, and skips emitting — so the `.d.ts`
 * files downstream projects reference are never written:
 *
 *   TS2307: Cannot find module '@interlace/eslint-devkit' or its
 *           corresponding type declarations
 *   TS7006: Parameter 'context' implicitly has an 'any' type
 *
 * That reads as a type error in a file nobody touched, which is what made it
 * expensive: the obvious diagnosis is "someone broke jwt-security", and the
 * actual cause is a cache path list two directories away.
 *
 * This asserts the invariant rather than the current decision: caching neither
 * is fine, caching both is fine, caching exactly one is the bug.
 *
 * The typecheck job of quality-full.yml caches both, for pull requests only.
 *
 * @provenBy {"file":".github/workflows/quality-full.yml","find":"      - name: Restore main's typecheck outputs (pull requests)\n        if: github.event_name == 'pull_request'\n","replace":"      - name: Restore main's typecheck outputs (pull requests)\n        if: always()\n"}
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ACTION = resolve(
  __dirname,
  '..',
  '..',
  '.github/actions/setup/action.yml',
);

describe('tsbuildinfo and dist are cached together or not at all', () => {
  it('never caches one half without the other', () => {
    const yaml = readFileSync(ACTION, 'utf8');

    // Only real path entries count. The rationale comment names both paths on
    // purpose, and a comment-blind scan would read it as a violation — the
    // regression this file exists to prevent would then be undetectable from a
    // green run, which is the failure mode it is guarding against.
    const uncommented = yaml
      .split('\n')
      .filter((line) => !/^\s*#/.test(line))
      .join('\n');

    const cachesBuildinfo = /^\s*packages\/\*\/\.tsbuildinfo\s*$/m.test(
      uncommented,
    );
    const cachesDist = /^\s*packages\/\*\/dist\s*$/m.test(uncommented);

    expect(
      cachesBuildinfo === cachesDist,
      cachesBuildinfo
        ? 'packages/*/.tsbuildinfo is cached without packages/*/dist. tsgo --build will ' +
            'trust the buildinfo, skip emit, and downstream projects will fail to resolve ' +
            'their .d.ts — surfacing as TS2307/TS7006 in files nobody changed.'
        : 'packages/*/dist is cached without packages/*/.tsbuildinfo.',
    ).toBe(true);
  });

  it('does not declare a tsbuildinfo-cache input while caching nothing', () => {
    // A dangling input is how the half-cache came back the first time: the
    // knob still existed, so re-adding a path list looked like a restoration.
    const yaml = readFileSync(ACTION, 'utf8');
    const hasInput = /^\s{2}tsbuildinfo-cache:/m.test(yaml);
    const cachesAnything = /^\s*packages\/\*\/\.tsbuildinfo\s*$/m.test(
      yaml
        .split('\n')
        .filter((l) => !/^\s*#/.test(l))
        .join('\n'),
    );
    expect(hasInput).toBe(cachesAnything);
  });
});

describe('the typecheck job reuses what main checked', () => {
  const job = readFileSync(
    resolve(__dirname, '..', '..', '.github/workflows/quality-full.yml'),
    'utf8',
  )
    .split('\n  typecheck:\n')[1]
    .split(/\n {2}[a-z][\w-]*:\n/)[0];
  const steps = job.split(/\n {6}- /);
  const step = (action: string) =>
    steps.find((s) => s.includes(`actions/cache/${action}@`)) ?? '';

  it('starts with the push, waiting on no other job', () => {
    expect(job).not.toMatch(/^ {4}needs:/m);
  });

  it.each(['restore', 'save'])('%ss build info with its declarations', (a) => {
    expect(step(a)).toContain('packages/*/.tsbuildinfo');
    expect(step(a)).toContain('packages/*/dist/src');
  });

  it('restores on pull requests only, so main checks from nothing', () => {
    expect(step('restore')).toContain(
      "if: github.event_name == 'pull_request'",
    );
    expect(step('save')).toContain("if: github.ref == 'refs/heads/main'");
  });
});
