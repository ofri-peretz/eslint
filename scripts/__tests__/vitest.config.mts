import { configDefaults, defineConfig } from 'vitest/config';
import { resolve } from 'path';
import { existsSync, readdirSync } from 'node:fs';
import {
  changedSince,
  installsChanged,
  proofAffected,
  sourceWithImports,
} from '../lib/changed-since.ts';
import { slowTestLimit } from '../lib/slow-test-limit.ts';

/**
 * Config for the workspace-level lock tests under scripts/__tests__/.
 *
 * Mirrors the per-plugin configs' devkit alias so the oxlint-export lock can
 * import every plugin's src/oxlint.ts without a pre-built
 * @interlace/eslint-devkit dist. Run from the repo root:
 *
 *   npm run test:oxlint-exports
 */

const PACKAGES_DIR = resolve(__dirname, '../../packages');

/**
 * Alias every workspace plugin to its TS source.
 *
 * Each plugin's `package.json#main` points into `dist/`, which only exists
 * after a build; `npm run test:scripts` runs in a job with no build step, so
 * an unaliased `import 'eslint-plugin-x'` fails the whole file at collection.
 * Aliasing to source is also what the locks want semantically — they exist to
 * catch a regression in the source, before it is ever built or published.
 *
 * Derived from the filesystem rather than a hand-kept list: the list this
 * replaces (in the deleted eslint-config-interlace/vitest.config.mts) drifted
 * twice — once when the 7 ORM plugins landed, once for the renamed pg/jwt
 * pair — and each time the symptom was a collection-time failure far from the
 * cause. A new plugin is covered the moment its directory exists. Third-party
 * `eslint-plugin-*` packages (oxlint, unicorn) are untouched: they have no
 * directory here, so they keep resolving through node_modules.
 */
const PLUGIN_ALIASES = Object.fromEntries(
  readdirSync(PACKAGES_DIR)
    .filter((dir) => dir.startsWith('eslint-plugin-'))
    .map((dir) => [dir, resolve(PACKAGES_DIR, dir, 'src/index.ts')] as const)
    .filter(([, source]) => existsSync(source)),
);

const ROOT = resolve(__dirname, '../..');

/**
 * Slow tests that run one script or hook against a temp directory, and that
 * script. Nothing else in the repo can change their result, so a pull request
 * (SCRIPT_TESTS_SINCE) runs them only when it can. `main` runs them all.
 * A test that reads the repo itself does not belong here.
 */
const FIXTURE_TESTS = {
  'check-changeset-coverage': 'scripts/check-changeset-coverage.ts',
  'check-intent': 'scripts/check-intent.ts',
  'check-new-rule-cases': 'scripts/check-new-rule-cases.ts',
  'check-release-liveness': 'scripts/check-release-liveness.ts',
  'guard-bash-hook': '.claude/hooks/guard-bash.mjs',
  'stop-after-3-hook': '.claude/hooks/stop-after-3.mjs',
};

function unaffected(since: string | undefined): string[] {
  if (!since) return [];
  const changed = changedSince(since, ROOT);
  const installsMoved = installsChanged(since, ROOT);
  const skipped = Object.entries(FIXTURE_TESTS)
    .map(([name, subject]) => ({
      rel: `scripts/__tests__/${name}.test.ts`,
      subject,
    }))
    .filter(
      ({ rel, subject }) =>
        !proofAffected(
          {
            rel,
            src: '',
            imports:
              sourceWithImports(rel, ROOT) + sourceWithImports(subject, ROOT),
            subjects: [subject],
          },
          changed,
          installsMoved,
        ),
    )
    .map(({ rel }) => rel);
  if (skipped.length > 0)
    console.log(`::notice::Not run, unchanged: ${skipped.join(' ')}`);
  return skipped;
}

const MAX_MS = Number(process.env.SCRIPT_TESTS_MAX_MS ?? 0);

export default defineConfig({
  resolve: {
    alias: {
      ...PLUGIN_ALIASES,
      '@interlace/eslint-devkit': resolve(
        __dirname,
        '../../packages/eslint-devkit/src/index.ts',
      ),
    },
  },
  root: ROOT,
  test: {
    // Repo-wide floor: pre-push runs 47 turbo tasks concurrently, so I/O-bound
    // tests are routinely starved. Vitest's 5s default is tuned for unit tests on
    // an idle machine and mis-reports contention as failure. A hang still fails,
    // just at 30s instead of 5s.
    testTimeout: 30_000,
    // Same rationale as testTimeout above, for setup/teardown: hookTimeout
    // defaults to 10s and is NOT covered by testTimeout, so a beforeAll/afterEach
    // starved by the parallel turbo fan-out fails as "Hook timed out in 10000ms".
    hookTimeout: 30_000,

    environment: 'node',
    watch: false,
    include: ['scripts/__tests__/**/*.test.ts'],
    exclude: [
      ...configDefaults.exclude,
      ...unaffected(process.env.SCRIPT_TESTS_SINCE),
    ],
    pool: 'vmThreads',
    // Naming a reporter replaces Vitest's defaults, so they are repeated here.
    ...(MAX_MS > 0 && {
      reporters: [
        'default',
        ...(process.env.GITHUB_ACTIONS ? ['github-actions'] : []),
        slowTestLimit(MAX_MS),
      ],
    }),
  },
});
