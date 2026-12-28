import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noForEach } from './no-for-each';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-for-each', noForEach, {
  valid: [
    {
      name: 'accepts: loop',
      code: 'for (const a of b) f(a);',
    },
    {
      name: 'accepts: no callback',
      code: 'b.forEach();',
    },
    {
      name: 'accepts: literal',
      code: 'b.forEach("x");',
    },
    {
      name: 'accepts: three',
      code: 'b.forEach(f, 1, 2);',
    },
    {
      name: 'accepts: React children',
      code: 'React.Children.forEach(c, f);',
    },
    {
      name: 'accepts: ignored',
      code: 'pool.forEach(f);',
      options: [{ ignore: ['pool'] }],
    },
  ],
  invalid: [
    {
      name: 'reports: computed spelling',
      code: "items['forEach']((item) => use(item));",
      errors: [{ messageId: 'forEach' }],
    },
    {
      name: 'reports: array',
      code: 'items.forEach(f);',
      errors: [{ messageId: 'forEach' }],
    },
    {
      name: 'reports: optional',
      code: 'items?.forEach((x) => x);',
      errors: [{ messageId: 'forEach' }],
    },
    {
      name: 'reports: custom ignore replaces default',
      code: 'Children.forEach(c, f);',
      options: [{ ignore: [] }],
      errors: [{ messageId: 'forEach' }],
    },
  ],
});
