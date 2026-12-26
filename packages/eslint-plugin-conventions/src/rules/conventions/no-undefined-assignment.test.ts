import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noUndefinedAssignment } from './no-undefined-assignment';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-undefined-assignment', noUndefinedAssignment, {
  valid: [
    { name: 'accepts: no initialiser', code: 'let a;' },
    {
      name: 'accepts: comparing with undefined',
      code: 'if (a === undefined) {}',
    },
    {
      name: 'accepts: a destructuring default',
      code: 'const { a = undefined } = b;',
    },
    { name: 'accepts: a compound assignment', code: 'a ??= undefined;' },
  ],
  invalid: [
    {
      name: 'reports: an assignment',
      code: 'a = undefined;',
      errors: [{ messageId: 'assigned' }],
    },
    {
      name: 'reports: a property assignment',
      code: 'o.a = undefined;',
      errors: [{ messageId: 'assigned' }],
    },
    {
      name: 'reports: an initialiser',
      code: 'const a = undefined;',
      errors: [{ messageId: 'assigned' }],
    },
  ],
});
