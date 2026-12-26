import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentClassMemberOrder } from './consistent-class-member-order';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const errors = [{ messageId: 'violation' as const }];
const said = (current: string, previous: string) => [
  { messageId: 'violation' as const, data: { current, previous } },
];

ruleTester.run('consistent-class-member-order', consistentClassMemberOrder, {
  valid: [
    {
      name: 'accepts: default order',
      code: 'class A { static a; static {} static b() {} #c; d; constructor() {} #e() {} f() {} }',
    },
    {
      name: 'accepts: index signature anywhere',
      code: 'class A { f() {} [k: string]: unknown; }',
    },
    {
      name: 'accepts: field that depends on a static block',
      code: 'class A { static {} static a = this.x; }',
    },
    {
      name: 'accepts: unlisted group',
      code: 'class A { f() {} d; }',
      options: [{ order: ['public-method'] }],
    },
    {
      name: 'accepts: custom order',
      code: 'class A { f() {} d; }',
      options: [{ order: ['public-method', 'public-field'] }],
    },
  ],
  invalid: [
    {
      name: 'reports: static-block before static-field',
      code: 'class A { static {} static a; }',
      errors,
    },
    {
      name: 'reports: static-method before static-block',
      code: 'class A { static b() {} static {} }',
      errors,
    },
    {
      name: 'reports: private-field before static-method',
      code: 'class A { #c; static b() {} }',
      errors,
    },
    {
      name: 'reports: public-field before private-field',
      code: 'class A { d; #c; }',
      errors,
    },
    {
      name: 'reports: constructor before public-field',
      code: 'class A { constructor() {} d; }',
      errors,
    },
    {
      name: 'reports: private-method before constructor',
      code: 'class A { #e() {} constructor() {} }',
      errors,
    },
    {
      name: 'reports: public-method before private-method',
      code: 'class A { f() {} #e() {} }',
      errors,
    },
    {
      name: 'reports: property definition',
      code: 'class A { f() {} d = 1; }',
      errors,
    },
    {
      name: 'reports: auto accessor',
      code: 'class A { f() {} accessor d = 1; }',
      errors,
    },
    {
      name: 'reports: abstract property',
      code: 'abstract class A { f() {} abstract d: string; }',
      errors,
    },
    {
      name: 'reports: abstract accessor',
      code: 'abstract class A { f() {} abstract accessor d: string; }',
      errors,
    },
    {
      name: 'reports: abstract method is a method',
      code: 'abstract class A { abstract f(): void; d; }',
      errors,
    },
    {
      name: 'reports: private keyword field',
      code: 'class A { d; private c; }',
      errors: said('private field `c`', 'public field `d`'),
    },
    {
      name: 'reports: literal static field after a block',
      code: 'class A { static {} static a = 1; }',
      errors,
    },
    {
      name: 'reports: valueless static field after a block',
      code: 'class A { static {} static a; }',
      errors: said('static field `a`', 'static block'),
    },
    {
      name: 'reports: computed string key by name',
      code: "class A { f() {} ['d'] = 1; }",
      errors: said('public field `d`', 'public method `f`'),
    },
    {
      name: 'reports: dynamic key without a name',
      code: 'class A { f() {} [k] = 1; }',
      errors: said('public field', 'public method `f`'),
    },
    {
      name: 'reports: private name and constructor',
      code: 'class A { constructor() {} #c; }',
      errors: said('private field `#c`', 'constructor'),
    },
    {
      name: 'reports: once per class',
      code: 'class A { f() {} d; e; }',
      errors,
    },
  ],
});
