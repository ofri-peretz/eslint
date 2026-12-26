import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * In lefthook's default matcher a single star crosses folders, and a double star followed by a
 * slash demands one more folder. The rule audits were globbed that second way, so they skipped
 * the 128 rule files directly under a plugin's `src/rules` (found 2026-12-25).
 *
 * @provenBy {"file":"lefthook.yml","find":"      glob: 'apps/docs/src/data/*.json'\n","replace":"      glob: 'apps/docs/src/**\/*.json'\n"}
 */
const globs = readFileSync(
  path.resolve(import.meta.dirname, '../../lefthook.yml'),
  'utf8',
)
  .split('\n')
  .filter((line) => /^\s*(glob|exclude):/.test(line));

describe('lefthook globs', () => {
  it('found the globs', () => {
    expect(globs.length).toBeGreaterThan(10);
  });

  it('never use a double star before a slash: use one star', () => {
    expect(globs.filter((line) => line.includes('**/'))).toEqual([]);
  });
});
