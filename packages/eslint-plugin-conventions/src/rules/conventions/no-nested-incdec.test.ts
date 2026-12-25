import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noNestedIncdec } from './no-nested-incdec';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-nested-incdec', noNestedIncdec, {
  valid: [
    { name: 'accepts: its own statement', code: 'i++;' },
    { name: 'accepts: a for update', code: 'for (;; i++) {}' },
    {
      name: 'accepts: a comma list in a for update',
      code: 'for (;; i++, j--) {}',
    },
  ],
  invalid: [
    {
      name: 'reports: inside a subscript',
      code: 'a[i++] = 1;',
      errors: [{ messageId: 'nested' }],
    },
    {
      name: 'reports: inside an assignment',
      code: 'x = ++y;',
      errors: [{ messageId: 'nested' }],
    },
    {
      name: 'reports: a for test',
      code: 'for (; i++ < 3; ) {}',
      errors: [{ messageId: 'nested' }],
    },
    {
      name: 'reports: a comma list outside a for',
      code: 'i++, j++;',
      errors: [{ messageId: 'nested' }, { messageId: 'nested' }],
    },
    {
      name: 'reports: a comma list in a for init',
      code: 'for (i++, j = 0; ; ) {}',
      errors: [{ messageId: 'nested' }],
    },
  ],
});
