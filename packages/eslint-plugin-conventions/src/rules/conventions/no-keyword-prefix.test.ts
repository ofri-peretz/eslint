import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noKeywordPrefix } from './no-keyword-prefix';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-keyword-prefix', noKeywordPrefix, {
  valid: [
    {
      name: 'accepts: plain word',
      code: 'const newspaper = 1;',
    },
    {
      name: 'accepts: keyword alone',
      code: 'const klass = 1;',
    },
    {
      name: 'accepts: className',
      code: 'const className = "a";',
    },
    {
      name: 'accepts: property',
      code: 'a.newValue = 1;',
    },
    {
      name: 'accepts: pattern',
      code: 'const { newA } = b;',
    },
    {
      name: 'accepts: custom list',
      code: 'const newA = 1;',
      options: [{ disallowedPrefixes: ['old'] }],
    },
  ],
  invalid: [
    {
      name: 'reports: arrow parameter',
      code: 'const run = (newFoo) => 1;',
      errors: [{ messageId: 'prefix' }],
    },
    {
      name: 'reports: variable',
      code: 'const newValue = 1;',
      errors: [{ messageId: 'prefix' }],
    },
    {
      name: 'reports: parameter',
      code: '(classList) => 1;',
      errors: [{ messageId: 'prefix' }],
    },
    {
      name: 'reports: function and class',
      code: 'function newThing() {} class classHelper {}',
      errors: [{ messageId: 'prefix' }, { messageId: 'prefix' }],
    },
    {
      name: 'reports: snake',
      code: 'const new_value = 1;',
      errors: [{ messageId: 'prefix' }],
    },
  ],
});
