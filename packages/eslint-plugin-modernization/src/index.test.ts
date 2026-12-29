import { describe, it, expect } from 'vitest';
import plugin from './index';
import { rules, configs } from './index';

describe('eslint-plugin-modernization plugin interface', () => {
  it('should export correct meta information', () => {
    expect(plugin.meta).toBeDefined();
    expect(plugin.meta?.name).toBe('eslint-plugin-modernization');
    expect(plugin.meta?.version).toBeDefined();
  });

  it('should export all modernization rules', () => {
    expect(plugin.rules).toBeDefined();
    const ruleKeys = Object.keys(plugin.rules || {});

    expect(ruleKeys).toEqual([
      'no-instanceof-array',
      'prefer-at',
      'prefer-event-target',
      'prefer-template-literal',
      'no-global-this',
      'prefer-promise-shorthand',
      'prefer-while',
      'prefer-type-guard',
      'prefer-abort-signal-any',
      'prefer-abort-signal-timeout',
      'prefer-add-event-listener',
      'prefer-add-event-listener-options',
      'prefer-aggregate-error',
      'prefer-array-find',
      'prefer-await',
      'prefer-direct-iteration',
      'prefer-default-parameters',
      'prefer-continue',
      'prefer-combined-guards',
      'prefer-classlist-toggle',
      'prefer-boolean-return',
      'prefer-block-statement-over-iife',
      'prefer-blob-reading-methods',
      'prefer-array-some',
      'prefer-array-slice',
      'prefer-array-last-methods',
      'prefer-array-iterable-methods',
      'prefer-array-index-of',
      'prefer-array-from-range',
      'prefer-array-from-map',
      'prefer-array-from-async',
      'prefer-array-flat-map',
      'prefer-array-flat',
      'prefer-string-trim-start-end',
      'prefer-date-now',
      'prefer-string-slice',
      'throw-new-error',
      'prefer-bigint-literals',
      'prefer-reflect-apply',
      'prefer-regexp-test',
      'new-for-builtins',
      'no-new-array',
      'prefer-math-trunc',
    ]);
    expect(ruleKeys.length).toBe(43);
  });

  describe('configurations', () => {
    it('should provide recommended configuration', () => {
      expect(configs['recommended']).toBeDefined();
      expect(configs['recommended'].plugins?.['modernization']).toBeDefined();

      const recommendedRules = configs['recommended'].rules || {};
      Object.keys(recommendedRules).forEach((ruleName) => {
        expect(ruleName).toMatch(/^modernization\//);
      });
    });

    it('should provide strict configuration', () => {
      expect(configs['strict']).toBeDefined();
      expect(configs['strict'].plugins?.['modernization']).toBeDefined();

      const strictRules = configs['strict'].rules || {};
      Object.keys(strictRules).forEach((ruleName) => {
        expect(ruleName).toMatch(/^modernization\//);
      });

      expect(Object.keys(strictRules).length).toBe(Object.keys(rules).length);
    });
  });
});
