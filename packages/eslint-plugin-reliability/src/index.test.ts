import { describe, it, expect } from 'vitest';
import plugin, { rules, configs } from './index';

describe('eslint-plugin-reliability plugin interface', () => {
  it('should export correct meta information', () => {
    expect(plugin.meta).toBeDefined();
    expect(plugin.meta?.name).toBe('eslint-plugin-reliability');
    expect(plugin.meta?.version).toBeDefined();
    expect(typeof plugin.meta?.version).toBe('string');
  });

  it('should export all reliability rules (both flat and categorized)', () => {
    expect(plugin.rules).toBeDefined();
    const ruleKeys = Object.keys(plugin.rules || {});

    // Flat names
    expect(ruleKeys).toContain('no-unhandled-promise');
    expect(ruleKeys).toContain('no-silent-errors');
    expect(ruleKeys).toContain('no-missing-error-context');
    expect(ruleKeys).toContain('error-message');
    expect(ruleKeys).toContain('no-missing-null-checks');
    expect(ruleKeys).toContain('no-unsafe-type-narrowing');
    expect(ruleKeys).toContain('require-network-timeout');
    expect(ruleKeys).toContain('no-await-in-loop');
    expect(ruleKeys).toContain('no-jsdoc-terminator-in-example');
    expect(ruleKeys).toContain('no-unbounded-cause-recursion');
    expect(ruleKeys).toContain('no-await-in-promise-combinator');
    expect(ruleKeys).toContain('no-single-promise-combinator');
    expect(ruleKeys).toContain('no-inline-listener-removal');
    expect(ruleKeys).toContain('no-identical-operands');
    expect(ruleKeys).toContain('no-combined-case-values');
    expect(ruleKeys).toContain('no-transposed-assignment-operator');
    expect(ruleKeys).toContain('no-overwritten-increment');
    expect(ruleKeys).toContain('no-unthrown-error');
    expect(ruleKeys).toContain('no-all-identical-branches');
    expect(ruleKeys).toContain('no-duplicate-branch-body');
    expect(ruleKeys).toContain('no-overwritten-element');
    expect(ruleKeys).toContain('no-label-in-switch');
    expect(ruleKeys).toContain('no-then-property');
    expect(ruleKeys).toContain('no-write-only-collection');
    expect(ruleKeys).toContain('no-empty-collection-read');
    expect(ruleKeys).toContain('no-mismatched-loop-counter');
    expect(ruleKeys).toContain('no-xor-as-power');
    expect(ruleKeys).toContain('no-negated-equality-operand');
    expect(ruleKeys).toContain('no-repeated-compound-target');
    expect(ruleKeys).toContain('no-always-zero-arithmetic');
    expect(ruleKeys).toContain('no-impossible-length-comparison');
    expect(ruleKeys).toContain('no-loop-counter-reassignment');
    expect(ruleKeys).toContain('no-equality-loop-exit');
    expect(ruleKeys).toContain('no-boolean-sort-comparator');
    expect(ruleKeys).toContain('no-shared-fill-reference');
    expect(ruleKeys).toContain('no-duplicate-set-entry');

    // Categorized names
    expect(ruleKeys).toContain('error-handling/no-unhandled-promise');
    expect(ruleKeys).toContain('error-handling/no-silent-errors');
    expect(ruleKeys).toContain('error-handling/no-missing-error-context');
    expect(ruleKeys).toContain('error-handling/error-message');
    expect(ruleKeys).toContain('reliability/no-missing-null-checks');
    expect(ruleKeys).toContain('reliability/no-unsafe-type-narrowing');
    expect(ruleKeys).toContain('reliability/require-network-timeout');
    expect(ruleKeys).toContain('reliability/no-await-in-loop');
    expect(ruleKeys).toContain('reliability/no-jsdoc-terminator-in-example');
    expect(ruleKeys).toContain('reliability/no-unbounded-cause-recursion');
    expect(ruleKeys).toContain('reliability/no-await-in-promise-combinator');
    expect(ruleKeys).toContain('reliability/no-single-promise-combinator');
    expect(ruleKeys).toContain('reliability/no-inline-listener-removal');
    expect(ruleKeys).toContain('reliability/no-identical-operands');
    expect(ruleKeys).toContain('reliability/no-combined-case-values');
    expect(ruleKeys).toContain('reliability/no-transposed-assignment-operator');
    expect(ruleKeys).toContain('reliability/no-overwritten-increment');
    expect(ruleKeys).toContain('reliability/no-unthrown-error');
    expect(ruleKeys).toContain('reliability/no-all-identical-branches');
    expect(ruleKeys).toContain('reliability/no-duplicate-branch-body');
    expect(ruleKeys).toContain('reliability/no-overwritten-element');
    expect(ruleKeys).toContain('reliability/no-label-in-switch');
    expect(ruleKeys).toContain('reliability/no-then-property');
    expect(ruleKeys).toContain('reliability/no-write-only-collection');
    expect(ruleKeys).toContain('reliability/no-empty-collection-read');
    expect(ruleKeys).toContain('reliability/no-mismatched-loop-counter');
    expect(ruleKeys).toContain('reliability/no-xor-as-power');
    expect(ruleKeys).toContain('reliability/no-negated-equality-operand');
    expect(ruleKeys).toContain('reliability/no-repeated-compound-target');
    expect(ruleKeys).toContain('reliability/no-always-zero-arithmetic');
    expect(ruleKeys).toContain('reliability/no-impossible-length-comparison');
    expect(ruleKeys).toContain('reliability/no-loop-counter-reassignment');
    expect(ruleKeys).toContain('reliability/no-equality-loop-exit');
    expect(ruleKeys).toContain('reliability/no-boolean-sort-comparator');
    expect(ruleKeys).toContain('reliability/no-shared-fill-reference');
    expect(ruleKeys).toContain('reliability/no-duplicate-set-entry');

    expect(ruleKeys).toContain('no-literal-call');
    expect(ruleKeys).toContain('reliability/no-literal-call');
    expect(ruleKeys).toContain('no-void-result-use');
    expect(ruleKeys).toContain('reliability/no-void-result-use');
    expect(ruleKeys).toContain('no-extra-arguments');
    expect(ruleKeys).toContain('reliability/no-extra-arguments');
    expect(ruleKeys).toContain('no-impossible-char-comparison');
    expect(ruleKeys).toContain('reliability/no-impossible-char-comparison');
    expect(ruleKeys).toContain('no-double-promise-settle');
    expect(ruleKeys).toContain('reliability/no-double-promise-settle');
    expect(ruleKeys).toContain('no-accidental-bitwise-operator');
    expect(ruleKeys).toContain('reliability/no-accidental-bitwise-operator');
    expect(ruleKeys).toContain('no-array-push-result');
    expect(ruleKeys).toContain('reliability/no-array-push-result');
    expect(ruleKeys).toContain('no-async-finally-callback');
    expect(ruleKeys).toContain('reliability/no-async-finally-callback');
    expect(ruleKeys).toContain('require-then-return');
    expect(ruleKeys).toContain('reliability/require-then-return');
    expect(ruleKeys).toContain('no-nested-then');
    expect(ruleKeys).toContain('reliability/no-nested-then');
    expect(ruleKeys).toContain('no-callback-in-promise');
    expect(ruleKeys).toContain('reliability/no-callback-in-promise');
    expect(ruleKeys).toContain('no-promise-in-callback');
    expect(ruleKeys).toContain('reliability/no-promise-in-callback');
    expect(ruleKeys).toContain('no-finally-callback-return');
    expect(ruleKeys).toContain('reliability/no-finally-callback-return');
    expect(ruleKeys).toContain('prefer-await-to-callbacks');
    expect(ruleKeys).toContain('reliability/prefer-await-to-callbacks');
    expect(ruleKeys).toContain('prefer-await-to-then');
    expect(ruleKeys).toContain('reliability/prefer-await-to-then');
    expect(ruleKeys).toContain('no-new-promise');
    expect(ruleKeys).toContain('reliability/no-new-promise');
    expect(ruleKeys).toContain('no-new-promise-static');
    expect(ruleKeys).toContain('reliability/no-new-promise-static');
    expect(ruleKeys).toContain('promise-executor-param-names');
    expect(ruleKeys).toContain('reliability/promise-executor-param-names');
    expect(ruleKeys).toContain('no-nonstandard-promise-method');
    expect(ruleKeys).toContain('reliability/no-nonstandard-promise-method');
    expect(ruleKeys).toContain('valid-promise-method-args');
    expect(ruleKeys).toContain('reliability/valid-promise-method-args');
    expect(ruleKeys).toContain('prefer-catch');
    expect(ruleKeys).toContain('reliability/prefer-catch');
    expect(ruleKeys).toContain('require-join-separator');
    expect(ruleKeys).toContain('reliability/require-join-separator');
    expect(ruleKeys).toContain('no-confusing-array-splice');
    expect(ruleKeys).toContain('reliability/no-confusing-array-splice');
    expect(ruleKeys).toContain('no-confusing-array-with');
    expect(ruleKeys).toContain('reliability/no-confusing-array-with');
    expect(ruleKeys).toContain('no-accessor-recursion');
    expect(ruleKeys).toContain('reliability/no-accessor-recursion');
    expect(ruleKeys).toContain('no-array-concat-in-loop');
    expect(ruleKeys).toContain('reliability/no-array-concat-in-loop');
    expect(ruleKeys).toContain('no-ignored-array-this-argument');
    expect(ruleKeys).toContain('reliability/no-ignored-array-this-argument');
    expect(ruleKeys).toContain('no-array-callback-extra-params');
    expect(ruleKeys).toContain('reliability/no-array-callback-extra-params');
    expect(ruleKeys).toContain('no-shared-array-mutation');
    expect(ruleKeys).toContain('reliability/no-shared-array-mutation');
    expect(ruleKeys).toContain('no-combinable-comparison');
    expect(ruleKeys).toContain('reliability/no-combinable-comparison');
    expect(ruleKeys).toContain('require-to-fixed-digits');
    expect(ruleKeys).toContain('reliability/require-to-fixed-digits');
    expect(ruleKeys.length).toBe(212); // 106 flat + 106 categorized
    expect(ruleKeys).toContain('no-unclosed-spawn-log-fd');
    expect(ruleKeys).toContain('reliability/no-unclosed-spawn-log-fd');
  });

  it('should export rules matching plugin.rules', () => {
    expect(rules).toBeDefined();
    expect(Object.keys(rules).length).toBeGreaterThan(0);
    // rules export should contain flat names only
    expect(Object.keys(rules)).toContain('no-unhandled-promise');
  });

  describe('configurations', () => {
    it('should provide recommended configuration', () => {
      expect(configs['recommended']).toBeDefined();
      expect(configs['recommended'].plugins?.['reliability']).toBeDefined();

      const recommendedRules = configs['recommended'].rules || {};
      Object.keys(recommendedRules).forEach((ruleName) => {
        expect(ruleName).toMatch(/^reliability\//);
      });

      // Verify at least one rule is configured
      expect(Object.keys(recommendedRules).length).toBeGreaterThan(0);
    });

    it('should have all recommended rules reference existing rules', () => {
      const recommendedRules = Object.keys(configs['recommended'].rules || {});
      const pluginRules = Object.keys(plugin.rules || {});

      recommendedRules.forEach((ruleName) => {
        const shortName = ruleName.replace('reliability/', '');
        expect(pluginRules).toContain(shortName);
      });
    });
  });
});
