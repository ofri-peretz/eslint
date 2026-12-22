import { configDefaults, defineConfig } from 'vitest/config';

/**
 * What a bare `vitest run <name>` at the repo root means.
 *
 * Without this file it also collects the agent worktrees under `.claude/worktrees/`:
 * on 2026-12-22 one file name matched 11 files, 10 of them stale copies from other
 * branches. The real entry points keep their own configs (each package's, and
 * `scripts/__tests__/vitest.config.mts` for `npm run test:scripts`).
 */
export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, '.claude/worktrees/**'],
    // Same floor as every other config here; see scripts/__tests__/vitest.config.mts.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
