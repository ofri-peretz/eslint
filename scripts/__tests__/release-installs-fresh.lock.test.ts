/**
 * @provenBy {"file":".github/actions/release-setup/action.yml","find":"package-manager-cache: false","replace":"cache: npm"}
 */

/*
 * Lock: what we publish is built from a fresh `npm ci`, never from a shared cache.
 *
 * `.github/actions/setup` restores node_modules from a cache that other jobs write and runs
 * an action from another repository. Both are fine for a check and wrong for a release.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const GITHUB = join(import.meta.dirname, '..', '..', '.github');
const release = readFileSync(join(GITHUB, 'workflows', 'release.yml'), 'utf8');
const releaseSetup = readFileSync(
  join(GITHUB, 'actions', 'release-setup', 'action.yml'),
  'utf8',
);

describe('release installs', () => {
  it('never go through the shared setup', () => {
    expect(release).toContain('uses: ./.github/actions/release-setup');
    expect(release).not.toMatch(
      /uses: (\.\/\.github\/actions\/setup|ofri-peretz\/ts-monorepo-ci)/,
    );
  });

  it('restore no dependencies and use only GitHub’s own setup-node', () => {
    const uses = [...releaseSetup.matchAll(/uses: (\S+)/g)].map((m) => m[1]);
    expect(uses).toHaveLength(1);
    expect(uses[0]).toMatch(/^actions\/setup-node@[0-9a-f]{40}$/);
    expect(releaseSetup).not.toMatch(/^\s+cache:/m);
    expect(releaseSetup).toContain('run: npm ci');
  });
});
