import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { plugin } from './index';

describe('eslint-plugin-test-quality/oxlint sub-export', () => {
  it('declares the sub-export', () => {
    const pkg = createRequire(import.meta.url)('../package.json');
    expect(pkg.exports['./oxlint'].default).toBe('./dist/src/oxlint.js');
  });

  it('exports the plugin object itself', async () => {
    const oxlint = await import('./oxlint');
    expect((oxlint as unknown as { default: unknown }).default).toBe(plugin);
  });
});
