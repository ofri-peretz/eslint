/**
 * Merging must not deploy: each Vercel upload bills build minutes, and deploying
 * on every push cost more than the sites changed. The docs ship at 07:00/19:00 Eastern.
 *
 * @provenBy {"file":".github/workflows/scheduled-release.yml","find":"cron: '2 19 * * *'","replace":"cron: '2 20 * * *'"}
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(
  resolve(__dirname, '../../.github/workflows/scheduled-release.yml'),
  'utf8',
);

describe('scheduled-release.yml', () => {
  it('runs just after 07:00 and 19:00 Eastern and by hand, never on push', () => {
    const triggers = workflow.slice(
      workflow.indexOf('\non:'),
      workflow.indexOf('\nconcurrency:'),
    );
    expect(triggers).not.toMatch(/^ {2}(?:push|pull_request|workflow_run):/m);
    expect(triggers).toContain('workflow_dispatch:');
    expect(
      [...triggers.matchAll(/cron: '([^']+)'\n\s+timezone: (\S+)/g)].map(
        (m) => [m[1], m[2]],
      ),
    ).toEqual([
      ['2 7 * * *', 'America/New_York'],
      ['2 19 * * *', 'America/New_York'],
    ]);
  });

  it('deploys only when docs changed since the live commit, from main, outside a dry run', () => {
    expect(workflow).toContain('--filter="...[$LIVE_SHA]"');
    expect(workflow).toContain(
      "if: needs.affected.outputs.docs == 'true' && !inputs.dry_run && github.ref == 'refs/heads/main'",
    );
  });
});
