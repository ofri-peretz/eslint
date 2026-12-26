import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { preferObjectLiteral } from './prefer-object-literal';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-object-literal', preferObjectLiteral, {
  valid: [
    { name: 'accepts: a literal', code: 'const o = { a: 1 };' },
    {
      name: 'accepts: a value that reads the object',
      code: 'const o = {}; o.self = o;',
    },
    {
      name: 'accepts: a statement in between',
      code: 'const o = {}; run(); o.a = 1;',
    },
    {
      name: 'accepts: another object is filled',
      code: 'const o = {}; p.a = 1;',
    },
    {
      name: 'accepts: setting the prototype',
      code: 'const o = {}; o.__proto__ = p;',
    },
    {
      name: 'accepts: setting the prototype by string',
      code: 'const o = {}; o["__proto__"] = p;',
    },
    {
      name: 'accepts: a compound assignment',
      code: 'const o = {}; o.a ||= 1;',
    },
    { name: 'accepts: a plain call next', code: 'const o = {}; fill(o);' },
    { name: 'accepts: two declarators', code: 'const o = {}, p = 1; o.a = 1;' },
    {
      name: 'accepts: a nested member target',
      code: 'const o = {}; o.a.b = 1;',
    },
    { name: 'accepts: not an object', code: 'const o = []; o.a = 1;' },
  ],
  invalid: [
    {
      name: 'reports: a string key added at once',
      code: 'let o = {}; o["a"] = 1;',
      errors: [{ messageId: 'literal' }],
    },
    {
      name: 'reports: a property added at once',
      code: 'const o = {}; o.a = 1;',
      errors: [{ messageId: 'literal' }],
    },
    {
      name: 'reports: inside a block, computed key',
      code: '{ let o = { a: 1 }; o[k] = 2; }',
      errors: [{ messageId: 'literal' }],
    },
  ],
});
