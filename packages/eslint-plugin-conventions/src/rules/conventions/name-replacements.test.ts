import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { nameReplacements } from './name-replacements';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('name-replacements', nameReplacements, {
  valid: [
    {
      name: 'accepts: full words',
      code: 'const button = 1; function request(response) {}',
    },
    {
      name: 'accepts: inside a word',
      code: 'const errand = 1;',
    },
    {
      name: 'accepts: property',
      code: 'const x = { btn: 1 };',
    },
    {
      name: 'accepts: destructured',
      code: 'const { btn } = a;',
    },
    {
      name: 'accepts: allowed',
      code: 'const btn = 1;',
      options: [{ allowList: ['btn'] }],
    },
    {
      name: 'accepts: disabled entry',
      code: 'const btn = 1;',
      options: [{ replacements: { btn: false } }],
    },
    {
      name: 'accepts: prototype word',
      code: 'const constructor_ = 1;',
    },
    {
      name: 'accepts: anonymous class',
      code: 'export default class {}',
    },
  ],
  invalid: [
    {
      name: 'reports: arrow parameter',
      code: 'const run = (btn) => 1;',
      errors: [{ messageId: 'replace' }],
    },
    {
      name: 'reports: variable',
      code: 'const btn = 1;',
      errors: [{ messageId: 'replace' }],
    },
    {
      name: 'reports: camel word',
      code: 'const submitBtn = 1;',
      errors: [{ messageId: 'replace' }],
    },
    {
      name: 'reports: parameters',
      code: 'function f(req, res = 1, ...args) {}',
      errors: [
        { messageId: 'replace' },
        { messageId: 'replace' },
        { messageId: 'replace' },
      ],
    },
    {
      name: 'reports: arrow and catch',
      code: '(err) => 1; try {} catch (e) {}',
      errors: [{ messageId: 'replace' }, { messageId: 'replace' }],
    },
    {
      name: 'reports: class name',
      code: 'class MsgBox {}',
      errors: [{ messageId: 'replace' }],
    },
    {
      name: 'reports: custom',
      code: 'const usr = 1;',
      options: [{ replacements: { usr: 'user' } }],
      errors: [{ messageId: 'replace' }],
    },
  ],
});
