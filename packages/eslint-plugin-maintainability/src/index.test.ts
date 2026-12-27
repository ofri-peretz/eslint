import { describe, it, expect } from 'vitest';
import { ESLint } from 'eslint';
import plugin, { rules, configs } from './index';

// The unscoped published name + bare plugin key. These packages ship WITHOUT
// the `@interlace` scope (matching `eslint-plugin-*` across the ecosystem and
// package.json `name`); recommended configs register the bare short key. Pinned
// so a scoped name/key can never silently ship again.
const PLUGIN_NAME = 'eslint-plugin-maintainability';
const PLUGIN_KEY = 'maintainability';

/**
 * Mirrors ESLint's flat-config rule-id resolution (ESLint 9/10 —
 * `lib/config/config.js`: `parseRuleId` + `getRuleFromConfig`):
 *
 *   - scoped ids (`@scope/...`)  → plugin name is everything up to the LAST `/`
 *   - unscoped ids               → plugin name is everything up to the FIRST `/`
 *   - the rule then resolves against `plugins[pluginName].rules[ruleName]`
 *
 * This is the exact path that throws `Could not find plugin "<name>"` for a real
 * consumer (`new ESLint(...)` / the CLI) when a recommended config's rule ids
 * don't line up with its registered plugin keys. v3.0.3 shipped doubly
 * namespaced — plugin key `@interlace/maintainability` but rule ids
 * `@interlace/maintainability/maintainability/cognitive-complexity`, which
 * resolves to the (unregistered) plugin `@interlace/maintainability/maintainability`.
 */
function parseRuleId(ruleId: string): { pluginName: string; ruleName: string } {
  if (!ruleId.includes('/')) return { pluginName: '@', ruleName: ruleId };
  const pluginName = ruleId.startsWith('@')
    ? ruleId.slice(0, ruleId.lastIndexOf('/'))
    : ruleId.slice(0, ruleId.indexOf('/'));
  return { pluginName, ruleName: ruleId.slice(pluginName.length + 1) };
}

describe('eslint-plugin-maintainability plugin interface', () => {
  it('should export correct, UNSCOPED meta information (no @interlace scope)', () => {
    expect(plugin.meta).toBeDefined();
    expect(plugin.meta?.name).toBe(PLUGIN_NAME);
    // Fail closed on ANY scope. Published v3.0.3 carried a scoped
    // `@interlace/eslint-plugin-maintainability` meta.name that drifted from the
    // unscoped package.json `name` and the rest of the ecosystem.
    expect(plugin.meta?.name?.startsWith('@')).toBe(false);
    expect(plugin.meta?.version).toBeDefined();
    expect(typeof plugin.meta?.version).toBe('string');
    expect(plugin.meta?.version).toBeTruthy();
  });

  it('should export all maintainability rules (both flat and categorized)', () => {
    expect(plugin.rules).toBeDefined();
    const ruleKeys = Object.keys(plugin.rules || {});

    // Flat names
    expect(ruleKeys).toContain('cognitive-complexity');
    expect(ruleKeys).toContain('no-outer-scope-in-isolated-function');
    expect(ruleKeys).toContain('no-redundant-assignment');
    expect(ruleKeys).toContain('no-intermediate-array-in-for-of');
    expect(ruleKeys).toContain('max-nested-calls');
    expect(ruleKeys).toContain('max-switch-cases');
    expect(ruleKeys).toContain('nested-complexity-hotspots');
    expect(ruleKeys).toContain('identical-functions');
    expect(ruleKeys).toContain('max-parameters');
    expect(ruleKeys).toContain('no-lonely-if');
    expect(ruleKeys).toContain('no-nested-ternary');
    expect(ruleKeys).toContain('consistent-function-scoping');
    expect(ruleKeys).toContain('no-unreadable-iife');
    expect(ruleKeys).toContain('no-redundant-promise-wrap');
    expect(ruleKeys).toContain('prefer-merged-if');
    expect(ruleKeys).toContain('prefer-direct-boolean-return');
    expect(ruleKeys).toContain('no-redundant-jump');
    expect(ruleKeys).toContain('no-negated-comparison');
    expect(ruleKeys).toContain('no-same-line-if');
    expect(ruleKeys).toContain('no-redundant-boolean');
    expect(ruleKeys).toContain('no-nested-template-literals');
    expect(ruleKeys).toContain('no-nested-switch');
    expect(ruleKeys).toContain('no-nested-functions');
    expect(ruleKeys).toContain('no-nested-assignment');
    expect(ruleKeys).toContain('no-duplicate-string');
    expect(ruleKeys).toContain('expression-complexity');
    expect(ruleKeys).toContain('no-misleading-unbraced-body');
    expect(ruleKeys).toContain('no-same-value-returns');

    // Categorized names
    expect(ruleKeys).toContain('maintainability/cognitive-complexity');
    expect(ruleKeys).toContain('maintainability/nested-complexity-hotspots');
    expect(ruleKeys).toContain('maintainability/identical-functions');
    expect(ruleKeys).toContain('maintainability/max-parameters');
    expect(ruleKeys).toContain('maintainability/no-lonely-if');
    expect(ruleKeys).toContain('maintainability/no-nested-ternary');
    expect(ruleKeys).toContain('maintainability/consistent-function-scoping');
    expect(ruleKeys).toContain('maintainability/no-unreadable-iife');
    expect(ruleKeys).toContain('maintainability/no-redundant-promise-wrap');
    expect(ruleKeys).toContain('maintainability/prefer-merged-if');
    expect(ruleKeys).toContain('maintainability/prefer-direct-boolean-return');
    expect(ruleKeys).toContain('maintainability/no-redundant-jump');
    expect(ruleKeys).toContain('maintainability/no-negated-comparison');
    expect(ruleKeys).toContain('maintainability/no-same-line-if');
    expect(ruleKeys).toContain('maintainability/no-redundant-boolean');
    expect(ruleKeys).toContain('maintainability/no-nested-template-literals');
    expect(ruleKeys).toContain('maintainability/no-nested-switch');
    expect(ruleKeys).toContain('maintainability/no-nested-functions');
    expect(ruleKeys).toContain('maintainability/no-nested-assignment');
    expect(ruleKeys).toContain('maintainability/no-duplicate-string');
    expect(ruleKeys).toContain('maintainability/max-switch-cases');
    expect(ruleKeys).toContain('maintainability/expression-complexity');
    expect(ruleKeys).toContain('maintainability/no-misleading-unbraced-body');
    expect(ruleKeys).toContain('maintainability/no-same-value-returns');
    expect(ruleKeys).toContain('maintainability/max-nested-calls');
    expect(ruleKeys).toContain(
      'maintainability/no-intermediate-array-in-for-of',
    );
    expect(ruleKeys).toContain('maintainability/no-redundant-assignment');
    expect(ruleKeys).toContain(
      'maintainability/no-outer-scope-in-isolated-function',
    );

    // Error-handling rules wired 2026-05-09 — implementations + docs both
    // existed but the plugin index didn't register them. Dual-exported
    // also by `eslint-plugin-reliability` under the same names; the dual
    // export is intentional (concerns overlap maintainability + reliability).
    expect(ruleKeys).toContain('error-message');
    expect(ruleKeys).toContain('no-missing-error-context');
    expect(ruleKeys).toContain('no-silent-errors');
    expect(ruleKeys).toContain('no-unhandled-promise');
    expect(ruleKeys).toContain('maintainability/error-message');
    expect(ruleKeys).toContain('maintainability/no-missing-error-context');
    expect(ruleKeys).toContain('maintainability/no-silent-errors');
    expect(ruleKeys).toContain('maintainability/no-unhandled-promise');

    expect(ruleKeys.length).toBe(124); // 62 flat + 62 categorized
  });

  it('should export rules matching plugin.rules', () => {
    expect(rules).toBeDefined();
    expect(Object.keys(rules).length).toBeGreaterThan(0);
    // rules export should contain flat names only
    expect(Object.keys(rules)).toContain('cognitive-complexity');
    expect(Object.keys(rules)).toContain('identical-functions');
  });

  describe('configurations', () => {
    it('should provide recommended configuration', () => {
      expect(configs['recommended']).toBeDefined();
      expect(configs['recommended'].plugins?.['maintainability']).toBeDefined();

      const recommendedRules = configs['recommended'].rules || {};
      Object.keys(recommendedRules).forEach((ruleName) => {
        expect(ruleName).toMatch(/^maintainability\//);
      });

      expect(recommendedRules['maintainability/cognitive-complexity']).toBe(
        'warn',
      );

      // Verify at least one rule is configured
      expect(Object.keys(recommendedRules).length).toBeGreaterThan(0);
    });

    it('should have all recommended rules reference existing rules', () => {
      const recommendedRules = Object.keys(configs['recommended'].rules || {});
      const pluginRules = Object.keys(plugin.rules || {});

      recommendedRules.forEach((ruleName) => {
        const shortName = ruleName.replace('maintainability/', '');
        expect(pluginRules).toContain(shortName);
      });
    });

    // Regression lock for the v3.0.3 doubly-namespaced recommended config.
    // The published build registered `plugins: { '@interlace/maintainability' }`
    // but keyed rules `@interlace/maintainability/maintainability/<rule>`, so any
    // consumer enabling this preset alongside another config hit
    // `Could not find plugin "@interlace/maintainability/maintainability"`.
    // This reproduces ESLint's own resolution and fails closed on any rule id
    // whose plugin segment isn't a registered plugin key (or whose rule is
    // missing from that plugin). It would have caught the bug pre-publish.
    it('every recommended rule id resolves to a registered plugin + existing rule', () => {
      const recommended = configs['recommended'];
      const registeredPlugins = recommended.plugins ?? {};
      const ruleIds = Object.keys(recommended.rules ?? {});

      expect(ruleIds.length).toBeGreaterThan(0);

      for (const ruleId of ruleIds) {
        const { pluginName, ruleName } = parseRuleId(ruleId);

        expect(
          Object.prototype.hasOwnProperty.call(registeredPlugins, pluginName),
          `rule "${ruleId}" → plugin "${pluginName}" is not registered in ` +
            `configs.recommended.plugins (keys: ${Object.keys(registeredPlugins).join(', ')})`,
        ).toBe(true);

        const resolvedRules = (
          registeredPlugins[pluginName] as { rules?: Record<string, unknown> }
        )?.rules;
        expect(
          resolvedRules?.[ruleName],
          `rule "${ruleId}" → "${ruleName}" not found in plugin "${pluginName}"`,
        ).toBeDefined();
      }
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Barrel-file integrity.
  //
  // The barrel (`src/index.ts`) IS the published artifact: a straight tsc of it
  // becomes `dist/src/index.js`, so locking the barrel's shape locks what ships.
  // v3.0.3 proved how this breaks silently — a scoped plugin key + a doubled
  // rule namespace passed in isolation but made every real consumer throw at
  // config load. These tests fail closed on that whole class.
  // ─────────────────────────────────────────────────────────────────────────
  describe('barrel-file integrity', () => {
    it('exports a well-formed barrel (rules, plugin, configs) with real rule modules', () => {
      expect(plugin).toBeDefined();
      expect(rules).toBe(plugin.rules);
      expect(configs['recommended']).toBeDefined();

      // Every exported rule is a real RuleModule (has a `create` function), so
      // the barrel can never export a dangling/undefined rule reference.
      for (const [name, rule] of Object.entries(plugin.rules ?? {})) {
        expect(
          typeof (rule as { create?: unknown })?.create,
          `rule "${name}" has no create()`,
        ).toBe('function');
      }
    });

    it('registers only the UNSCOPED bare plugin key (no @interlace, no eslint-plugin- prefix)', () => {
      for (const config of Object.values(configs)) {
        for (const key of Object.keys(config.plugins ?? {})) {
          expect(key.startsWith('@'), `plugin key "${key}" is @-scoped`).toBe(
            false,
          );
          expect(
            key.startsWith('eslint-plugin-'),
            `plugin key "${key}" carries the eslint-plugin- prefix`,
          ).toBe(false);
        }
      }
      expect(Object.keys(configs['recommended'].plugins ?? {})).toEqual([
        PLUGIN_KEY,
      ]);
    });

    it('recommended config LOADS in real ESLint when enabled alongside another config', async () => {
      // The exact v3.0.3 failure mode: enabling the preset with a second config
      // object and running ESLint threw
      //   Could not find plugin "@interlace/maintainability/maintainability".
      // Load it for real — plugin/rule resolution errors throw inside lintText.
      const overrideConfig = [configs['recommended'], { rules: {} }] as never;
      const eslint = new ESLint({ overrideConfigFile: true, overrideConfig });
      const results = await eslint.lintText('const x = 1;\n', {
        filePath: 'smoke.js',
      });
      expect(results).toHaveLength(1);
      expect(results[0]?.messages).toBeDefined();
    });
  });
});
