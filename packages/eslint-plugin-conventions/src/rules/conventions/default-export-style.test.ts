import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { defaultExportStyle } from './default-export-style';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('default-export-style', defaultExportStyle, {
  valid: [
    {
      name: 'accepts: inline function',
      code: 'export default function f() {}',
    },
    {
      name: 'accepts: inline class',
      code: 'export default class A {}',
    },
    {
      name: 'accepts: a value',
      code: 'export default 1;',
    },
    {
      name: 'accepts: nothing before it',
      code: 'export default a;',
    },
    {
      name: 'accepts: other statement between',
      code: 'function f() {}\ng();\nexport default f;',
    },
    {
      name: 'accepts: different function',
      code: 'function g() {}\nexport default f;',
    },
    {
      name: 'accepts: different class',
      code: 'class B {}\nexport default A;',
    },
    {
      name: 'accepts: different constant',
      code: 'const g = () => 1;\nexport default f;',
    },
    {
      name: 'accepts: constant that is not a function',
      code: 'const a = 1;\nexport default a;',
    },
    {
      name: 'accepts: let binding',
      code: 'let f = () => 1;\nexport default f;',
    },
    {
      name: 'accepts: shared statement',
      code: 'const f = () => 1, g = 2;\nexport default f;',
    },
    {
      name: 'accepts: pattern',
      code: 'const { f } = o;\nexport default f;',
    },
    {
      name: 'accepts: type annotation',
      code: 'const f: Handler = () => 1;\nexport default f;',
    },
    {
      name: 'accepts: reassigned binding',
      code: 'function f() {}\nexport default f;\nf = null;',
    },
    {
      name: 'accepts: ignored functions',
      code: 'function f() {}\nexport default f;',
      options: [{ functions: 'ignore' }],
    },
    {
      name: 'accepts: ignored classes',
      code: 'class A {}\nexport default A;',
      options: [{ classes: 'ignore' }],
    },
    {
      name: 'accepts: separate function when required',
      code: 'function f() {}\nexport default f;',
      options: [{ functions: 'separate', classes: 'separate' }],
    },
    {
      name: 'accepts: anonymous function',
      code: 'export default function () {}',
      options: [{ functions: 'separate', classes: 'separate' }],
    },
    {
      name: 'accepts: anonymous class',
      code: 'export default class {}',
      options: [{ functions: 'separate', classes: 'separate' }],
    },
  ],
  invalid: [
    {
      name: 'reports: function',
      code: 'function f() {}\nexport default f;',
      errors: [{ messageId: 'inline' }],
    },
    {
      name: 'reports: class',
      code: 'class A {}\nexport default A;',
      errors: [{ messageId: 'inline' }],
    },
    {
      name: 'reports: arrow constant',
      code: 'const f = () => 1;\nexport default f;',
      errors: [{ messageId: 'inline' }],
    },
    {
      name: 'reports: function expression constant',
      code: 'const f = function () {};\nexport default f;',
      errors: [{ messageId: 'inline' }],
    },
    {
      name: 'reports: inline function when separate is required',
      code: 'export default function f() {}',
      options: [{ functions: 'separate', classes: 'separate' }],
      errors: [{ messageId: 'separate' }],
    },
    {
      name: 'reports: inline class when separate is required',
      code: 'export default class A {}',
      options: [{ functions: 'separate', classes: 'separate' }],
      errors: [{ messageId: 'separate' }],
    },
  ],
});
