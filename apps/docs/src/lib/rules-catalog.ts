/**
 * /rules.json: every rule in one flat list, for agents and scripts.
 *
 * A projection of src/data/rules-manifest.json, which build-rules-manifest.mts
 * generates from the built plugins (the same file the site's rule tables read),
 * so the catalog cannot disagree with the pages. Quality measurements stay in
 * the manifest; this keeps the fields a caller picks rules by.
 *
 * src/__tests__/rules-catalog-lock.test.ts validates every entry.
 */
import manifest from '@/data/rules-manifest.json';

export type CatalogRule = {
  plugin: string;
  rule: string;
  id: string;
  description: string | null;
  cwe: string | null;
  autofixable: boolean;
  hasSuggestions: boolean;
  typeAware: 'aware' | 'optional' | 'unaware' | null;
  recommended: 'error' | 'warn' | null;
  deprecated: boolean;
  docUrl: string | null;
  markdownUrl: string | null;
};

export function buildRulesCatalog() {
  const rules: CatalogRule[] = manifest.rules.map((r) => ({
    plugin: r.plugin,
    rule: r.rule,
    id: r.id,
    description: r.description,
    cwe: r.cwe,
    autofixable: r.fixable,
    hasSuggestions: r.hasSuggestions,
    typeAware: r.typeAware as CatalogRule['typeAware'],
    recommended: r.recommended as CatalogRule['recommended'],
    deprecated: r.deprecated,
    docUrl: r.docsUrl,
    markdownUrl: r.docsUrl ? `${r.docsUrl}.md` : null,
  }));
  return {
    $schema: 'https://eslint.interlace.tools/rules.schema.json',
    generatedAt: manifest.generatedAt,
    fields: {
      typeAware:
        'aware: needs parserOptions.project; optional: uses types when present; unaware: no type information; null: not scanned yet',
      recommended:
        'severity in the plugin recommended preset, or null when not in it',
    },
    totals: {
      plugins: new Set(rules.map((r) => r.plugin)).size,
      rules: rules.length,
    },
    rules,
  };
}
