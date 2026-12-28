/**
 * Lock: no pull request job redoes work it can skip, so each stays near 150s.
 *
 * Measured 2026-12-23 before this: Dogfood rebuilt 12 packages from nothing on
 * every run (98-142s of a 163-212s job), the axe scan prerendered 2461 pages to
 * open four of them (195s), the docs build shard prerendered on 3 of 4 cores
 * (162s), and Publish Metadata ran its npm dry-runs one at a time (110-124s).
 *
 *   npx vitest run --config scripts/__tests__/vitest.config.mts scripts/__tests__/three-minute-jobs-lock.test.ts
 *
 * @provenBy {"file":".github/workflows/quality.yml","find":"          turbo-cache: 'false'\n          turbo-remote-cache: 'true'\n      # The config imports","replace":"          turbo-cache: 'false'\n      # The config imports"}
 * @provenBy {"file":".github/workflows/a11y.yml","find":"          DOCS_PRERENDER: on-demand\n","replace":""}
 * @provenBy {"file":"apps/docs/src/app/og/docs/[...slug]/route.tsx","find":"  if (!prerenderDocsPages()) return [];\n","replace":""}
 * @provenBy {"file":"apps/docs/e2e/a11y.spec.ts","find":".toBe(200)","replace":".toBeDefined()"}
 * @provenBy {"file":".github/workflows/quality-full.yml","find":"          DOCS_BUILD_CPUS: '4'\n","replace":""}
 * @provenBy {"file":"scripts/ci-build.mts","find":"    process.env.DOCS_PRERENDER = 'on-demand';\n","replace":""}
 * @provenBy {"file":"apps/docs/turbo.json","find":", \"DOCS_PRERENDER\"","replace":""}
 * @provenBy {"file":"scripts/lint-publish-warnings.ts","find":"Math.min(limit, items.length)","replace":"1"}
 * @provenBy {"file":"scripts/corpus-scan.ts","find":"availableParallelism(),","replace":"1,"}
 * @provenBy {"file":".github/workflows/evals.yml","find":"      - uses: ./.github/actions/setup\n        with:\n          turbo-cache: 'false'\n","replace":"      - run: npm ci\n"}
 */

import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

import { mapConcurrent } from '../lint-publish-warnings.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

type Step = {
  uses?: string;
  run?: string;
  with?: Record<string, string>;
  env?: Record<string, string>;
};
const stepsOf = (file: string, job: string): Step[] =>
  parse(read(`.github/workflows/${file}`)).jobs[job].steps;

describe('Dogfood replays the builds it did not change', () => {
  it('sets up the Turbo remote cache', () => {
    const setup = stepsOf('quality.yml', 'dogfood').find(
      (s) => s.uses === './.github/actions/setup',
    );
    expect(setup?.with?.['turbo-remote-cache']).toBe('true');
  });
});

describe('the axe scan builds only what it opens', () => {
  const build = stepsOf('a11y.yml', 'axe').find((s) =>
    s.run?.includes('--workspace=docs'),
  );

  it('builds the docs site with per-page routes on demand', () => {
    expect(build?.env?.DOCS_PRERENDER).toBe('on-demand');
  });

  it('is the only workflow that sets it', () => {
    const others = readdirSync(join(ROOT, '.github/workflows')).filter(
      (f) => f.endsWith('.yml') && f !== 'a11y.yml',
    );
    expect(
      others.filter((f) =>
        /DOCS_PRERENDER/.test(read(`.github/workflows/${f}`)),
      ),
    ).toEqual([]);
  });

  it.each([
    'apps/docs/src/app/docs/[[...slug]]/page.tsx',
    'apps/docs/src/app/og/docs/[...slug]/route.tsx',
    'apps/docs/src/app/llms.mdx/docs/[[...slug]]/route.ts',
  ])('%s honours the switch', (route) => {
    expect(read(route)).toMatch(
      /generateStaticParams\(\) \{\s*(if \(!prerenderDocsPages\(\)\) return \[\];|return prerenderDocsPages\(\) \?)/,
    );
  });

  it('prerenders unless told otherwise', () => {
    expect(read('apps/docs/src/lib/prerender.ts')).toContain(
      "process.env.DOCS_PRERENDER !== 'on-demand'",
    );
  });

  it('fails on a route that no longer answers 200', () => {
    expect(read('apps/docs/e2e/a11y.spec.ts')).toContain(
      'expect(response?.status(), route.path).toBe(200)',
    );
  });
});

describe('the build shard prerenders on every core', () => {
  it('passes the worker count through Turbo to next.config', () => {
    const build = stepsOf('quality-full.yml', 'build').find(
      (s) => s.run === 'node scripts/ci-build.mts',
    );
    expect(build?.env?.DOCS_BUILD_CPUS).toBe('4');
    expect(JSON.parse(read('turbo.json')).tasks.build.passThroughEnv).toContain(
      'DOCS_BUILD_CPUS',
    );
    expect(read('apps/docs/next.config.mjs')).toContain(
      'cpus: Number(process.env.DOCS_BUILD_CPUS)',
    );
  });
});

describe('a pull request does not render every docs page', () => {
  it('skips them only when some packages are rebuilt, never all', () => {
    const script = read('scripts/ci-build.mts');
    expect(script.split('DOCS_PRERENDER')).toHaveLength(2);
    const [everything, some] = script
      .split("if (decision.mode === 'all') {")[1]
      .split('} else {');
    expect(everything).not.toContain('DOCS_PRERENDER');
    expect(some.split('\n  }\n')[0]).toContain(
      "process.env.DOCS_PRERENDER = 'on-demand';",
    );
  });

  it('never replays that build where every page is needed', () => {
    const root = JSON.parse(read('turbo.json')).tasks.build.env;
    const docs = JSON.parse(read('apps/docs/turbo.json')).tasks.build.env;
    // The package's list replaces the root's, so it repeats it.
    expect(docs).toEqual([...root, 'DOCS_PRERENDER']);
  });
});

describe('Publish Metadata runs its dry-runs side by side', () => {
  it('overlaps up to the limit and keeps the input order', async () => {
    const release: Array<() => void> = [];
    const done = mapConcurrent([1, 2, 3, 4, 5], 3, async (n) => {
      await new Promise<void>((r) => release.push(r));
      return n;
    });
    expect(release).toHaveLength(3);
    // Newest first, so completion order differs from input order.
    await vi.waitFor(() => {
      release.pop()?.();
      expect(release).toHaveLength(0);
    });
    await expect(done).resolves.toEqual([1, 2, 3, 4, 5]);
  });

  it('rejects when one item does, so a failed package is not a pass', async () => {
    await expect(
      mapConcurrent([1, 2], 2, async (n) => {
        if (n === 2) throw new Error('boom');
        return n;
      }),
    ).rejects.toThrow('boom');
  });
});

describe('no pull request job installs from nothing', () => {
  // 2026-12-24: six jobs ran a plain `npm ci`, 40-58s of setup against 20-24s
  // in the jobs that restore node_modules through the setup action.
  type Job = { if?: string; steps?: Step[] };

  it('installs through ./.github/actions/setup', () => {
    const offenders = readdirSync(join(ROOT, '.github/workflows'))
      .filter((f) => f.endsWith('.yml'))
      .flatMap((f) => {
        const workflow = parse(read(`.github/workflows/${f}`));
        if (!Object.hasOwn(Object(workflow.on), 'pull_request')) return [];
        return Object.entries(workflow.jobs as Record<string, Job>)
          .filter(
            ([, job]) =>
              !/event_name (!= 'pull_request'|== '(schedule|workflow_dispatch)')/.test(
                job.if ?? '',
              ),
          )
          .filter(([, job]) =>
            job.steps?.some((s) => /^\s*npm ci\b/m.test(s.run ?? '')),
          )
          .map(([name]) => `${f}:${name}`);
      });
    expect(offenders).toEqual([]);
  });
});

describe('the corpus scan lints its repositories side by side', () => {
  it('starts one scan per core', () => {
    expect(read('scripts/corpus-scan.ts')).toMatch(
      /await mapConcurrent\(\s*TARGETS,\s*availableParallelism\(\),/,
    );
  });
});
