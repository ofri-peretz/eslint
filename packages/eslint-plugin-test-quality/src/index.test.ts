import { describe, it, expect } from 'vitest';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import plugin, { rules, configs } from './index';

describe('eslint-plugin-test-quality', () => {
  it('is published under its unscoped name', () => {
    expect(plugin.meta.name).toBe('eslint-plugin-test-quality');
    expect(Object.keys(rules)).toHaveLength(38);
  });

  it('recommended registers the key its rule ids use', () => {
    const messages = new Linter().verify(
      "it.only('a', () => {});",
      [
        { files: ['**/*.ts'], languageOptions: { parser } },
        { files: ['**/*.ts'], ...configs.recommended },
      ],
      { filename: 'a.test.ts' },
    );
    expect(messages.map((m) => m.ruleId)).toContain(
      'test-quality/no-exclusive-tests',
    );
  });
});
