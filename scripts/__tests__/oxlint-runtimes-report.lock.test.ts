/**
 * @provenBy {"file":".agent/oxlint-runtime-survey.json","find":"    \"eslint-plugin-jwt-security/no-algorithm-none\": {\n      \"cases\": 60,\n      \"failed\": 0,","replace":"    \"eslint-plugin-jwt-security/no-algorithm-none\": {\n      \"cases\": 60,\n      \"failed\": 1,"}
 * docs/oxlint-runtimes.md is what the oxlint survey says, per plugin.
 *
 * The page is the evidence for dropping ESLint as our plugins' engine: its pass
 * rate per plugin and the cause behind each ESLint-only rule. A rule that starts
 * failing on oxlint changes the survey, and the committed page no longer matches.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderReport } from '../lib/oxlint-runtimes.mts';

const ROOT = path.resolve(__dirname, '../..');

describe('docs/oxlint-runtimes.md', () => {
  it('matches the survey (regenerate: npm run oxlint:runtimes)', async () => {
    const committed = fs.readFileSync(
      path.join(ROOT, 'docs/oxlint-runtimes.md'),
      'utf8',
    );
    expect(committed).toBe(await renderReport(ROOT));
  }, 30_000);
});
