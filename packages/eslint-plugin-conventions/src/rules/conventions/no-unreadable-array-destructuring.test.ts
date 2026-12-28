import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noUnreadableArrayDestructuring } from './no-unreadable-array-destructuring';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run(
  'no-unreadable-array-destructuring',
  noUnreadableArrayDestructuring,
  {
    valid: [
      {
        name: 'accepts: one hole',
        code: 'const [, a] = b;',
      },
      {
        name: 'accepts: spread out holes',
        code: 'const [, a, , c] = b;',
      },
      {
        name: 'accepts: limit raised',
        code: 'const [, , a] = b;',
        options: [{ maximumIgnoredElements: 2 }],
      },
    ],
    invalid: [
      {
        name: 'reports: two holes',
        code: 'const [, , a] = b;',
        errors: [{ messageId: 'ignored' }],
      },
      {
        name: 'reports: property',
        code: '[a.b] = c;',
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'reports: zero allowed',
        code: 'const [, a] = b;',
        options: [{ maximumIgnoredElements: 0 }],
        errors: [{ messageId: 'ignored' }],
      },
    ],
  },
);
