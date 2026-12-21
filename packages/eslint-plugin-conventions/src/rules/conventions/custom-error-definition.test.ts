import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { customErrorDefinition } from '../../rules/conventions/custom-error-definition';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('custom-error-definition', customErrorDefinition, {
  valid: [
    {
      name: 'message passed to super()',
      code: "class FooError extends Error { name = 'FooError'; constructor(message) { super(message); } }",
    },
    {
      name: 'super() inside a branch',
      code: "class BarError extends Error { name = 'BarError'; constructor(t) { if (t) super('a'); else super('b'); } }",
    },
    {
      name: 'string-keyed name field',
      code: "class FooError extends Error { 'name' = 'FooError'; }",
    },
    {
      name: 'computed field key',
      code: 'class FooError extends Error { [k] = 1; name = "FooError"; }',
    },
    { name: 'anonymous class', code: 'const A = class extends Error {};' },
    {
      name: 'other statements in the constructor',
      code: 'class FooError extends Error { name = "FooError"; constructor() { if (a) { b(); } super(); } }',
    },
    {
      name: 'constructor overload',
      code: 'class FooError extends Error { name = "FooError"; constructor(a: string); constructor(a: string) { super(a); } }',
    },

    {
      name: 'a class field name',
      code: "class FooError extends Error { name = 'FooError'; }",
    },
    {
      name: 'constructor assignment',
      code: "class FooError extends Error { constructor(m) { super(m); this.name = 'FooError'; } }",
    },
    { name: 'not an error', code: 'class Foo extends Bar {}' },
    { name: 'no superclass', code: 'class Foo {}' },
    {
      name: 'a derived error base',
      code: "class FooError extends TypeError { name = 'FooError'; }",
    },
    {
      name: 'a computed name is left alone',
      code: 'class FooError extends Error { name = compute(); }',
    },
  ],
  invalid: [
    {
      name: 'super() without the message',
      code: "class FooError extends Error { name = 'FooError'; constructor(message) { super(); } }",
      errors: [{ messageId: 'passMessage' }],
    },
    {
      name: 'super() only inside a nested function',
      code: "class BarError extends Error { name = 'BarError'; constructor() { function f() { super(); } } }",
      errors: [{ messageId: 'missingSuper' }],
    },
    {
      name: 'name that is only Errors',
      code: 'class Errors extends Error { name = "Errors"; }',
      errors: [{ messageId: 'className' }],
    },

    {
      name: 'name does not end in Error',
      code: "class FooErr extends Error { name = 'FooErr'; }",
      errors: [
        {
          messageId: 'className',
          data: { name: 'FooErr', expected: 'FooErrError' },
        },
      ],
    },
    {
      name: 'no name at all',
      code: 'class FooError extends Error {}',
      errors: [{ messageId: 'missingName' }],
    },
    {
      name: 'wrong name',
      code: "class FooError extends Error { name = 'Other'; }",
      errors: [
        { messageId: 'wrongName', data: { name: 'FooError', actual: 'Other' } },
      ],
    },
    {
      name: 'constructor never calls super',
      code: "class FooError extends Error { constructor() { this.name = 'FooError'; } }",
      errors: [{ messageId: 'missingSuper' }],
    },
    {
      name: 'wrong assigned name',
      code: "class FooError extends Error { constructor(m) { super(m); this.name = 'Bar'; } }",
      errors: [{ messageId: 'wrongName' }],
    },
    {
      name: 'class expression',
      code: 'const X = class FooError extends Error {};',
      errors: [{ messageId: 'missingName' }],
    },
  ],
});
