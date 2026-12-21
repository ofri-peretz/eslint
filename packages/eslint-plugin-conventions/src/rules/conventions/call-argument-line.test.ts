import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { callArgumentLine } from './call-argument-line';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('call-argument-line', callArgumentLine, {
  valid: [
    { name: 'accepts: f(a)', code: 'f(a)' },
    { name: 'accepts: args on following lines', code: 'f(\n  a,\n  b,\n)' },
    { name: 'accepts: chained call', code: 'a\n  .b()\n  .c(1)' },
    { name: 'accepts: new Foo(a)', code: 'new Foo(a)' },
    { name: 'accepts: new Foo without parentheses', code: 'new Foo;\nnew Foo' },
    { name: 'accepts: typed call', code: 'f<string>(a)' },
    { name: 'accepts: multi-line type arguments', code: 'f<\n  string\n>(a)' },
    { name: 'accepts: optional call', code: 'f?.(a)' },
    { name: 'accepts: multi-line callee', code: '(function () {\n})(a)' },
  ],
  invalid: [
    {
      name: 'reports: f\\n(a)',
      code: 'f\n(a)',
      errors: [{ messageId: 'sameLine', line: 2 }],
    },
    {
      name: 'reports: new Foo\\n()',
      code: 'new Foo\n()',
      errors: [{ messageId: 'sameLine' }],
    },
    {
      name: 'reports: member callee',
      code: 'a.b\n(c)',
      errors: [{ messageId: 'sameLine' }],
    },
    {
      name: 'reports: typed call on a new line',
      code: 'f<string>\n(a)',
      errors: [{ messageId: 'sameLine' }],
    },
  ],
});
