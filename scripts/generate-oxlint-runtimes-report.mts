#!/usr/bin/env -S npx tsx
/**
 * generate-oxlint-runtimes-report.mts — docs/oxlint-runtimes.md: per plugin,
 * how many rules and cases pass on oxlint, and why the rest are ESLint-only.
 *
 * Built only from the evidence — `.agent/oxlint-runtime-survey.json` (each
 * rule's own suite on oxlint's RuleTester) and `.agent/type-awareness-scan.tsv`
 * — the same two inputs `meta.interop.runtimes` is derived from. The page
 * itself is rendered in scripts/lib/oxlint-runtimes.mts (renderReport).
 *
 * Usage:
 *   tsx scripts/generate-oxlint-runtimes-report.mts          # write
 *   tsx scripts/generate-oxlint-runtimes-report.mts --check  # exit 1 on drift
 */
import fs from 'node:fs';
import path from 'node:path';
import { renderReport } from './lib/oxlint-runtimes.mts';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs', 'oxlint-runtimes.md');
const formatted = await renderReport(ROOT);
const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : null;
if (current === formatted) {
  console.log('✅ docs/oxlint-runtimes.md in sync.');
} else if (process.argv.includes('--check')) {
  console.log(
    '❌ docs/oxlint-runtimes.md is stale. Run `npm run oxlint:runtimes`.',
  );
  process.exit(1);
} else {
  fs.writeFileSync(OUT, formatted);
  console.log('📝 wrote docs/oxlint-runtimes.md.');
}
