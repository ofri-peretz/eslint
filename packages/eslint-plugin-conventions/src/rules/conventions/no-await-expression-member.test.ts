import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noAwaitExpressionMember } from './no-await-expression-member';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-await-expression-member', noAwaitExpressionMember, {
  valid: [
    {
      name: 'accepts: named first',
      code: 'async () => { const a = await f(); a.b; };',
    },
    {
      name: 'accepts: await of member',
      code: 'async () => await a.b;',
    },
    {
      name: 'accepts: call result',
      code: 'async () => { f(await g()); };',
    },
  ],
  invalid: [
    {
      name: 'reports: property',
      code: 'async () => (await f()).b;',
      errors: [{ messageId: 'member' }],
    },
    {
      name: 'reports: index',
      code: 'async () => (await f())[0];',
      errors: [{ messageId: 'member' }],
    },
    {
      name: 'reports: method',
      code: 'async () => (await f()).g();',
      errors: [{ messageId: 'member' }],
    },
  ],
});
