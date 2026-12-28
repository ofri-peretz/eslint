import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { explicitLengthCheck } from './explicit-length-check';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('explicit-length-check', explicitLengthCheck, {
  valid: [
    {
      name: 'accepts: compared',
      code: 'if (a.length > 0) {}',
    },
    {
      name: 'accepts: value fallback',
      code: 'const n = a.length || 1;',
    },
    {
      name: 'accepts: other property',
      code: 'if (a.count) {}',
    },
    {
      name: 'accepts: computed',
      code: 'if (a[length]) {}',
    },
    {
      name: 'accepts: no test',
      code: 'for (;;) {}',
    },
    {
      name: 'accepts: empty Boolean',
      code: 'Boolean();',
    },
    {
      name: 'accepts: minus',
      code: '-a.length;',
    },
  ],
  invalid: [
    {
      name: 'reports: computed spelling',
      code: "if (items['length']) use(items);",
      errors: [{ messageId: 'implicit' }],
    },
    {
      name: 'reports: if',
      code: 'if (a.length) {}',
      errors: [{ messageId: 'implicit' }],
    },
    {
      name: 'reports: negated',
      code: 'const e = !a.size;',
      errors: [{ messageId: 'implicit' }],
    },
    {
      name: 'reports: ternary',
      code: 'a.length ? 1 : 2;',
      errors: [{ messageId: 'implicit' }],
    },
    {
      name: 'reports: logical',
      code: 'if (x && a.length) {}',
      errors: [{ messageId: 'implicit' }],
    },
    {
      name: 'reports: optional',
      code: 'while (a?.length) {}',
      errors: [{ messageId: 'implicit' }],
    },
    {
      name: 'reports: Boolean',
      code: 'Boolean(a.length);',
      errors: [{ messageId: 'implicit' }],
    },
    {
      name: 'reports: do and for',
      code: 'do {} while (a.length); for (; a.size;) {}',
      errors: [{ messageId: 'implicit' }, { messageId: 'implicit' }],
    },
  ],
});
