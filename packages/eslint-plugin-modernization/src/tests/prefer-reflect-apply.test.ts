import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferReflectApply } from '../rules/prefer-reflect-apply';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-reflect-apply', preferReflectApply, {
  valid: [
    { name: 'Reflect.apply', code: 'Reflect.apply(fn, null, args);' },
    { name: 'one argument', code: 'fn.apply(null);' },
    { name: 'three arguments', code: 'fn.apply(a, b, c);' },
    { name: 'spread argument', code: 'fn.apply(...args);' },
    { name: 'dynamic key', code: 'fn[name](null, args);' },
    { name: 'bare apply', code: 'apply(null, args);' },
    { name: 'call not apply', code: 'fn.call(null, a);' },
    {
      name: 'prototype method other than apply',
      code: 'Function.prototype.bind.call(fn, a, b);',
    },
    {
      name: 'prototype of another class',
      code: 'Foo.prototype.apply.call(fn, a, b);',
    },
    {
      name: 'computed prototype property',
      code: 'Function[prototype].apply.call(fn, a, b);',
    },
    {
      name: 'call with three arguments on a plain function',
      code: 'fn.call(a, b, c);',
    },
    {
      name: 'Function.prototype.apply called directly',
      code: 'Function.prototype.apply(a, b);',
    },
    { name: 'optional call', code: 'fn?.apply(null, args);' },
  ],
  invalid: [
    {
      name: 'string-keyed apply',
      code: 'fn["apply"](null, args);',
      output: null,
      errors: [
        {
          messageId: 'preferReflectApply',
          suggestions: [
            {
              messageId: 'useReflectApply',
              output: 'Reflect.apply(fn, null, args);',
            },
          ],
        },
      ],
    },
    {
      name: 'null this',
      code: 'fn.apply(null, args);',
      output: null,
      errors: [
        {
          messageId: 'preferReflectApply',
          suggestions: [
            {
              messageId: 'useReflectApply',
              output: 'Reflect.apply(fn, null, args);',
            },
          ],
        },
      ],
    },
    {
      name: 'object this',
      code: 'obj.method.apply(obj, [1, 2]);',
      output: null,
      errors: [
        {
          messageId: 'preferReflectApply',
          suggestions: [
            {
              messageId: 'useReflectApply',
              output: 'Reflect.apply(obj.method, obj, [1, 2]);',
            },
          ],
        },
      ],
    },
    {
      name: 'this',
      code: 'fn.apply(this, arguments);',
      output: null,
      errors: [
        {
          messageId: 'preferReflectApply',
          suggestions: [
            {
              messageId: 'useReflectApply',
              output: 'Reflect.apply(fn, this, arguments);',
            },
          ],
        },
      ],
    },
    {
      name: 'Function.prototype.apply.call',
      code: 'Function.prototype.apply.call(fn, null, args);',
      output: 'Reflect.apply(fn, null, args);',
      errors: [{ messageId: 'preferReflectApply' }],
    },
    {
      name: 'object with its own apply method gets a suggestion, not a fix',
      code: 'const o = { apply(ctx, opts) {} }; o.apply(a, b);',
      output: null,
      errors: [
        {
          messageId: 'preferReflectApply',
          suggestions: [
            {
              messageId: 'useReflectApply',
              output:
                'const o = { apply(ctx, opts) {} }; Reflect.apply(o, a, b);',
            },
          ],
        },
      ],
    },
  ],
});
