/**
 * Every rule doc carries the same core `##` sections, so a reader (or an agent)
 * can jump straight to "## Options" or "## When Not To Use It" in any plugin.
 *
 * Ratchet: scripts/rule-doc-sections-baseline.json records the gaps that existed
 * when this check landed. A new doc must have every section; a baselined doc may
 * not lose one, and a gap that gets filled must leave the baseline (`--update`).
 *
 *   npx tsx scripts/check-rule-doc-sections.ts           # check
 *   npx tsx scripts/check-rule-doc-sections.ts --update  # rewrite the baseline
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASELINE = path.join(ROOT, 'scripts/rule-doc-sections-baseline.json');

// Accepted heading spellings per section; the first is the canonical name.
export const SECTIONS: Record<string, RegExp> = {
  'Rule Details':
    /^## (rule details|quick summary|what this rule detects|what the rule checks)\b/im,
  Examples: /^##+ (examples|❌|incorrect)/im,
  Options: /^## (options|configuration)\b/im,
  'When Not To Use It': /^## when not to use/im,
  'Known False Negatives': /^## (known false negatives|known limitations)\b/im,
};

export function missingSections(markdown: string): string[] {
  return Object.keys(SECTIONS).filter((name) => !SECTIONS[name].test(markdown));
}

function scan(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const rel of fs
    .globSync('packages/*/docs/rules/*.md', { cwd: ROOT })
    .sort()) {
    const missing = missingSections(
      fs.readFileSync(path.join(ROOT, rel), 'utf8'),
    );
    if (missing.length) out[rel] = missing;
  }
  return out;
}

function main(): void {
  const now = scan();
  if (process.argv.includes('--update')) {
    fs.writeFileSync(BASELINE, JSON.stringify(now, null, 2) + '\n');
    console.log(`baseline: ${Object.keys(now).length} docs with gaps`);
    return;
  }
  const base: Record<string, string[]> = JSON.parse(
    fs.readFileSync(BASELINE, 'utf8'),
  );
  const errors: string[] = [];
  for (const [file, missing] of Object.entries(now)) {
    const allowed = new Set(base[file] ?? []);
    const fresh = missing.filter((s) => !allowed.has(s));
    if (fresh.length)
      errors.push(`${file}: add ${fresh.map((s) => `"## ${s}"`).join(', ')}`);
  }
  const filled = Object.entries(base).filter(([file, gaps]) =>
    gaps.some((s) => !(now[file] ?? []).includes(s)),
  );
  for (const [file] of filled)
    errors.push(
      `${file}: a gap was filled; run with --update to shrink the baseline`,
    );
  if (errors.length) {
    console.error(
      `Rule docs need the core sections (${Object.keys(SECTIONS).join(', ')}):`,
    );
    for (const e of errors) console.error(`  ✗ ${e}`);
    console.error(
      'Template and accepted spellings: docs/RULE_AUTHORING.md#rule-doc-sections',
    );
    process.exit(1);
  }
  console.log(
    `✓ rule-doc sections: ${Object.keys(now).length} baselined docs, no new gaps`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) main();
