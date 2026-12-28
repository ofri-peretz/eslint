import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noTypeofUndefined } from './no-typeof-undefined';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-typeof-undefined', noTypeofUndefined, {
  valid: [
    {
      name: 'accepts: direct',
      code: 'a === undefined;',
    },
    {
      name: 'accepts: global',
      code: 'typeof window === "undefined";',
    },
    {
      name: 'accepts: other type',
      code: 'let a; typeof a === "string";',
    },
    {
      name: 'accepts: not typeof',
      code: '!a === "undefined";',
    },
    {
      name: 'accepts: relational',
      code: 'let a; typeof a > "undefined";',
    },
    {
      name: 'accepts: variable right',
      code: 'let a; typeof a === b;',
    },
  ],
  invalid: [
    {
      name: 'reports: local',
      code: 'let a; typeof a === "undefined";',
      errors: [{ messageId: 'typeof' }],
    },
    {
      name: 'reports: member',
      code: 'typeof a.b !== "undefined";',
      errors: [{ messageId: 'typeof' }],
    },
    {
      name: 'reports: parameter from outer scope',
      code: '(a) => () => typeof a == "undefined";',
      errors: [{ messageId: 'typeof' }],
    },
    {
      name: 'reports: global opt-in',
      code: 'typeof window === "undefined";',
      options: [{ checkGlobalVariables: true }],
      errors: [{ messageId: 'typeof' }],
    },
  ],
});
