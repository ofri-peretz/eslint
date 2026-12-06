/**
 * RE2 compiles to an automaton with no backtracking, so a pattern that is
 * catastrophic for the built-in engine cannot blow up inside `new RE2(...)`.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noRedosVulnerableRegex } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-redos-vulnerable-regex: RE2-wrapped patterns', () => {
  ruleTester.run(
    'a-re2-wrapped-pattern-runs-in-linear-time',
    noRedosVulnerableRegex,
    {
      valid: [
        {
          name: 'a literal passed to a default-imported RE2 is linear',
          code: `import RE2 from 're2'; const r = new RE2(/(a+)+$/); r.test(x);`,
        },
        {
          name: 'a literal passed to a required RE2 is linear',
          code: `const RE2 = require('re2'); const r = new RE2(/(a+)+$/); r.test(x);`,
        },
        {
          name: 'RE2 called without new is linear',
          code: `import RE2 from 're2'; const r = RE2(/(a+)+$/); r.test(x);`,
        },
      ],
      invalid: [
        {
          name: 'a literal passed to another constructor still backtracks',
          code: `import Other from 'other'; const r = new Other(/(a+)+$/); r.test(x);`,
          errors: [{ messageId: 'redosVulnerable' }],
        },
        {
          name: 'a literal that is not the first RE2 argument still backtracks',
          code: `import RE2 from 're2'; const r = new RE2('x', /(a+)+$/); r.test(x);`,
          errors: [{ messageId: 'redosVulnerable' }],
        },
        {
          name: 'a literal passed to an unbound constructor still backtracks',
          code: `const r = new Unbound(/(a+)+$/); r.test(x);`,
          errors: [{ messageId: 'redosVulnerable' }],
        },
        {
          name: 'a literal passed to a computed callee still backtracks',
          code: `const r = (0, f)(/(a+)+$/); r.test(x);`,
          errors: [{ messageId: 'redosVulnerable' }],
        },
      ],
    },
  );
});
