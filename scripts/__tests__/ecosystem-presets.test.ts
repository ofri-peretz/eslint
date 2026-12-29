/**
 * Lock tests for the ecosystem preset composition
 * (`./fixtures/ecosystem-presets`).
 *
 * These assert a property of the PLUGINS, not of any shipped meta-config:
 * every plugin still exports the `flagship` / `recommended` preset the
 * ecosystem claims it does, and the flagship array still matches the 10-rule
 * list in `.agent/flagship-rules.md` that `/scorecard` publishes numbers for.
 * Composing them into one array is just the cheapest way to check all 19 at
 * once — the array itself is a fixture and ships nowhere.
 *
 * Silent drift is the risk: a plugin dropping its `flagship` preset, a new
 * flagship rule never getting wired up, or a rename landing on one side only
 * produces no compile error anywhere. Every preset has a structural lock that
 * fails closed.
 *
 * (The header this replaces called the old `@interlace/eslint-config` package
 * "the public shareable surface … thousands of downstream `extends` calls".
 * That was never true — the package was `private: true` and unpublished.)
 */

import { describe, it, expect } from 'vitest';

import presets, { flagship, security, quality, react, componentApi, recommended } from './fixtures/ecosystem-presets';

import type { TSESLint } from '@interlace/eslint-devkit';

type FlatConfig = TSESLint.FlatConfig.Config;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const pluginKeysOf = (config: FlatConfig): readonly string[] =>
  Object.keys(config.plugins ?? {});

// Mutable return: several callers `.sort()` the result in place.
const allPluginKeysOf = (configs: readonly FlatConfig[]): string[] =>
  configs.flatMap(pluginKeysOf);

const allRuleEntriesOf = (configs: readonly FlatConfig[]): readonly [string, unknown][] =>
  configs.flatMap((c) => Object.entries(c.rules ?? {}));

// ---------------------------------------------------------------------------
// Flagship — pinned to .agent/flagship-rules.md
// ---------------------------------------------------------------------------

describe('flagship preset', () => {
  // The canonical 10 rules from .agent/flagship-rules.md, all at error level.
  // Plugin keys are bare (no `@eslint/` or `@interlace/` scoping) — the
  // 2026-05-16 cleanup normalized the three drifted plugins (react-features,
  // maintainability, operability) and dropped the doubly-namespaced
  // `react/hooks-exhaustive-deps` form. Spec + code are now in lockstep.
  const EXPECTED_FLAGSHIP_RULES = [
    'import-next/no-cycle',
    'postgresql-security/no-unsafe-query',
    'secure-coding/no-hardcoded-credentials',
    'secure-coding/no-redos-vulnerable-regex',
    'mongodb-security/no-unsafe-query',
    'jwt-security/no-algorithm-none',
    'browser-security/no-postmessage-wildcard-origin',
    'react-features/hooks-exhaustive-deps',
    'react-a11y/alt-text',
    'vercel-ai-security/no-unsafe-output-handling',
  ] as const;

  // Eleven keys for nine plugins. `eslint-plugin-jwt-security` and
  // `eslint-plugin-postgresql-security` each register their own name AND the
  // pre-rename key (`jwt`, `pg`) for a deprecation window, so a config that
  // already writes the old rule ids alongside these presets keeps resolving.
  // Both aliases are removed in the next major, which will take this list back
  // to nine. See the plugin-prefix-identity lock in benchmarks/__tests__.
  const EXPECTED_FLAGSHIP_PLUGIN_KEYS = [
    'import-next',
    'postgresql-security',
    'pg', // deprecated alias
    'secure-coding',
    'mongodb-security',
    'jwt-security',
    'jwt', // deprecated alias
    'browser-security',
    'react-features',
    'react-a11y',
    'vercel-ai-security',
  ] as const;

  it('is an array of 9 flat-config objects (one per flagship-hosting plugin)', () => {
    expect(Array.isArray(flagship)).toBe(true);
    expect(flagship).toHaveLength(9);
  });

  it('contains exactly the 10 rules in .agent/flagship-rules.md, all at "error"', () => {
    const entries = allRuleEntriesOf(flagship);

    // .agent/flagship-rules.md is the source of truth — every flagship rule
    // is error-level (criterion: "CI-gate shippable without recommended noise").
    for (const [, severity] of entries) {
      expect(severity).toBe('error');
    }

    const ruleNames = entries.map(([name]) => name).sort();
    expect(ruleNames).toEqual([...EXPECTED_FLAGSHIP_RULES].sort());
  });

  it('wires up exactly the 11 expected plugin keys (no missing, no extras)', () => {
    const keys = allPluginKeysOf(flagship).sort();
    expect(keys).toEqual([...EXPECTED_FLAGSHIP_PLUGIN_KEYS].sort());
  });

  it('every plugin entry is non-null (catches a plugin dropping its `flagship` export)', () => {
    for (const config of flagship) {
      expect(config).toBeDefined();
      expect(config.plugins).toBeDefined();
      for (const [key, value] of Object.entries(config.plugins ?? {})) {
        expect(value, `plugin "${key}" is null/undefined`).toBeTruthy();
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Security — every security plugin appears exactly once
// ---------------------------------------------------------------------------

describe('security preset', () => {
  // Twelve keys for ten plugins — see the deprecation note on
  // EXPECTED_FLAGSHIP_PLUGIN_KEYS above.
  const EXPECTED_SECURITY_PLUGINS = [
    'secure-coding',
    'node-security',
    'browser-security',
    'jwt-security',
    'jwt', // deprecated alias
    'postgresql-security',
    'pg', // deprecated alias
    'mongodb-security',
    'express-security',
    'lambda-security',
    'nestjs-security',
    'vercel-ai-security',
  ] as const;

  it('composes recommended preset from all 10 security plugins (12 keys)', () => {
    const keys = allPluginKeysOf(security).sort();
    expect(keys).toEqual([...EXPECTED_SECURITY_PLUGINS].sort());
  });

  it('each entry actually carries rules (a plugin shipping an empty recommended preset is a bug)', () => {
    for (const config of security) {
      const ruleCount = Object.keys(config.rules ?? {}).length;
      expect(
        ruleCount,
        `plugin "${pluginKeysOf(config)[0]}" recommended has zero rules`,
      ).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// Quality — every code-quality plugin appears exactly once
// ---------------------------------------------------------------------------

describe('quality preset', () => {
  const EXPECTED_QUALITY_PLUGINS = [
    'import-next',
    'conventions',
    'maintainability',
    'reliability',
    'operability',
    'modularity',
    'modernization',
    'test-quality',
  ] as const;

  it('composes recommended preset from all 8 quality plugins', () => {
    const keys = allPluginKeysOf(quality).sort();
    expect(keys).toEqual([...EXPECTED_QUALITY_PLUGINS].sort());
  });

  it('each entry actually carries rules', () => {
    for (const config of quality) {
      const ruleCount = Object.keys(config.rules ?? {}).length;
      expect(
        ruleCount,
        `plugin "${pluginKeysOf(config)[0]}" recommended has zero rules`,
      ).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// React — exactly the 2 React plugins
// ---------------------------------------------------------------------------

describe('react preset', () => {
  it('composes recommended preset from react-features and react-a11y', () => {
    const keys = allPluginKeysOf(react).sort();
    expect(keys).toEqual(['react-a11y', 'react-features']);
  });
});

// ---------------------------------------------------------------------------
// Recommended — the full default
// ---------------------------------------------------------------------------

describe('recommended preset', () => {
  it('is the concatenation of security + quality + react (22 keys, no duplicates)', () => {
    expect(recommended).toHaveLength(security.length + quality.length + react.length);

    const keys = allPluginKeysOf(recommended);
    const unique = new Set(keys);
    expect(unique.size, 'a plugin appears twice in recommended').toBe(keys.length);
    // 20 plugins + the `jwt` and `pg` deprecated aliases.
    expect(unique.size).toBe(22);
  });
});

// ---------------------------------------------------------------------------
// Component-API — opt-in for component-shipping packages
// ---------------------------------------------------------------------------

describe('componentApi preset', () => {
  // R5/R6/R8/R18/R19 from the `interlace-component` skill. Severities are
  // pinned: `no-default-test-id` is the only hard-fail (R5 — a runtime
  // default contradicts the type-level requirement); the rest are warnings
  // during migration. Drift here means consumer apps either start failing
  // unexpectedly or stop catching real violations.
  const EXPECTED_COMPONENT_API_RULES = {
    'react-features/component-api/no-default-test-id': 'error',
    'react-features/component-api/require-data-slot': 'warn',
    'react-features/component-api/no-is-prefix-prop': 'warn',
    'react-features/component-api/no-inline-style': 'warn',
    'react-features/component-api/no-raw-color-literal': 'warn',
    'react-features/component-api/no-arbitrary-token-class': 'warn',
    'react-features/component-api/no-kind-prop-discriminator': 'warn',
    'react-features/component-api/no-wrapper-sub-component': 'warn',
  } as const;

  it('is an array with the react-features plugin only', () => {
    expect(Array.isArray(componentApi)).toBe(true);
    expect(componentApi).toHaveLength(1);
    expect(pluginKeysOf(componentApi[0]!)).toEqual(['react-features']);
  });

  it('enables every component-api rule at its locked severity', () => {
    const entries = Object.fromEntries(allRuleEntriesOf(componentApi));
    expect(entries).toEqual(EXPECTED_COMPONENT_API_RULES);
  });

  it('is NOT included in `recommended` (opt-in for component-shipping packages only)', () => {
    const recommendedRules = new Set(allRuleEntriesOf(recommended).map(([k]) => k));
    for (const ruleId of Object.keys(EXPECTED_COMPONENT_API_RULES)) {
      expect(recommendedRules.has(ruleId)).toBe(false);
    }
  });
});

// ---------------------------------------------------------------------------
// Default export sanity
// ---------------------------------------------------------------------------

describe('default export', () => {
  it('exposes every named preset', () => {
    expect(presets.flagship).toBe(flagship);
    expect(presets.security).toBe(security);
    expect(presets.quality).toBe(quality);
    expect(presets.react).toBe(react);
    expect(presets.componentApi).toBe(componentApi);
    expect(presets.recommended).toBe(recommended);
  });
});
