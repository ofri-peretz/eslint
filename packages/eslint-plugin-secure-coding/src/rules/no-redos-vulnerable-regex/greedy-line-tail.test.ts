/**
 * A greedy run to the line end that nothing after it can fail is not a trade.
 *
 * `/^#[ \t]+(.+)$/m` (miurla/morphic lib/draft/draft.ts:258) was reported as a
 * "Cross-quantifier trade". Measured: `'#' + ' \t'.repeat(40000) + '\r'`
 * matches in 0.0 ms. Greedy `.+` stops only at a line terminator or the end of
 * input, `$` under `m` accepts exactly those positions, so the tail cannot
 * fail and `[ \t]+` and `.+` never exchange characters.
 *
 * The boundary is pinned in both directions: the real quadratic pattern
 * (`'[1' + ' '.repeat(40000) + 'x'`, 0.8 s) and the near misses stay reported.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll, beforeAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { resetOracleForTests } from '../../utils/redos-oracle';
import { noRedosVulnerableRegex } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

// The optional `recheck` oracle can retract a finding but never add one, so with
// it installed this suite would pass even without the structural fix. Force it
// absent: that is what a consumer without the peer sees, and it makes the
// analyser's own verdict the thing under test.
beforeAll(() => resetOracleForTests(true));
afterAll(() => resetOracleForTests());

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const REAL =
  '/(?:\\[\\s*\\d+(?:\\s*\\]?(?:\\s*\\(\\s*(?:#[^)]*)?)?)?|\\[[^\\]\\r\\n]+\\]\\(\\s*[^)\\r\\n]*)$/';

ruleTester.run('greedy line tail', noRedosVulnerableRegex, {
  valid: [
    {
      name: 'm flag: greedy .+ to the line end, only $ after it (morphic draft.ts:258)',
      code: 'const r = /^#[ \\t]+(.+)$/m;',
    },
    {
      name: 'm flag: .* variant',
      code: 'const r = /^#[ \\t]+(.*)$/m;',
    },
    {
      name: 'm flag: a [^\\n] run stops only at a terminator',
      code: 'const r = /^#[ \\t]+([^\\n]+)$/m;',
    },
    {
      name: 's flag: . matches everything, so the run ends only at end of input',
      code: 'const r = /^#[ \\t]+(.+)$/s;',
    },
  ],
  invalid: [
    {
      name: 'the real quadratic pattern (0.8 s on 40k spaces) stays reported',
      code: `const r = ${REAL};`,
      errors: [{ messageId: 'redosVulnerable' }],
    },
    {
      name: 'near miss: something after .+ can fail',
      code: 'const r = /^#[ \\t]+(.+)x$/m;',
      errors: [{ messageId: 'redosVulnerable' }],
    },
    {
      name: 'near miss: without m, .+ stops at \\r and $ fails there',
      code: 'const r = /^#[ \\t]+(.+)$/;',
      errors: [{ messageId: 'redosVulnerable' }],
    },
    {
      name: 'near miss: lazy .+? is not a greedy run to the end',
      code: 'const r = /^#[ \\t]+(.+?)$/m;',
      errors: [{ messageId: 'redosVulnerable' }],
    },
  ],
});
