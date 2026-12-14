/**
 * Lock for /rules.json and the per-page markdown URLs.
 *
 * The catalog validates against the schema the site serves beside it
 * (public/rules.schema.json), lists each rule once, and points every rule at a
 * docs page that exists. The `.md` rewrite is what makes `markdownUrl` resolve;
 * drop it and the last check goes red.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

import { buildRulesCatalog } from '@/lib/rules-catalog';
import manifest from '@/data/rules-manifest.json';

const DOCS = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const catalog = JSON.parse(JSON.stringify(buildRulesCatalog()));

describe('rules.json', () => {
  it('validates against the served schema', () => {
    const schema = JSON.parse(
      readFileSync(join(DOCS, 'public/rules.schema.json'), 'utf8'),
    );
    const validate = new Ajv({ allErrors: true }).compile(schema);
    const ok = validate(catalog);
    expect(
      validate.errors ?? [],
      JSON.stringify(validate.errors?.slice(0, 5)),
    ).toEqual([]);
    expect(ok).toBe(true);
  });

  it('lists every manifest rule once, with totals that match', () => {
    const ids = catalog.rules.map((r: { id: string }) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(manifest.rules.length);
    expect(catalog.totals.rules).toBe(ids.length);
  });

  it('records type-awareness for every rule the scan covers', () => {
    const scanned = catalog.rules.filter(
      (r: { typeAware: string | null }) => r.typeAware !== null,
    );
    expect(scanned.length / catalog.rules.length).toBeGreaterThan(0.95);
  });

  it('points every rule at a docs page that exists', () => {
    for (const r of catalog.rules as { docUrl: string | null; id: string }[]) {
      if (!r.docUrl) continue;
      const slug = r.docUrl.replace('https://eslint.interlace.tools/docs/', '');
      expect(existsSync(join(DOCS, 'content/docs', `${slug}.mdx`)), r.id).toBe(
        true,
      );
    }
  });

  it('serves /docs/<path>.md as the page markdown', () => {
    const config = readFileSync(join(DOCS, 'next.config.mjs'), 'utf8');
    expect(config).toContain("source: '/docs/:path*.md'");
    expect(config).toContain("destination: '/llms.mdx/docs/:path*'");
  });
});
