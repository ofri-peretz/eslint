import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { consistentOptionalChaining } from '../../rules/conventions/consistent-optional-chaining';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('consistent-optional-chaining', consistentOptionalChaining, {
  valid: [
    { name: 'accepts: a.b && a.c', code: 'a.b && a.c' },
    { name: 'accepts: a?.b || a?.c', code: 'a?.b || a?.c' },
    { name: 'accepts: a.b || a.c', code: 'a.b || a.c' },
    { name: 'accepts: a?.b && a.c', code: 'a?.b && a.c' },
    { name: 'accepts: a.b ?? a?.c', code: 'a.b ?? a?.c' },
    { name: 'accepts: a.b && c?.d', code: 'a.b && c?.d' },
    { name: 'accepts: a.b && a?.c.d', code: 'a.b && a?.c.d' },
    { name: 'accepts: f().b && f()?.c', code: 'f().b && f()?.c' },
    { name: 'accepts: a.b && x', code: 'a.b && x' },
    { name: 'accepts: x && a?.b', code: 'x && a?.b' },
    { name: 'accepts: this.a && this.b', code: 'this.a && this.b' },
    { name: 'accepts: super.a || super.b', code: 'super.a || super.b' },
    { name: 'accepts: a[k].b && a[k]?.c', code: 'a[k].b && a[k]?.c' },
  ],
  invalid: [
    {
      name: 'reports: this.a["b"] && this["a"]?.c (string subscript is a.b)',
      code: 'this.a["b"] && this["a"]?.c',
      errors: [
        {
          messageId: 'unnecessary',
          suggestions: [
            {
              messageId: 'removeOptional',
              output: 'this.a["b"] && this["a"].c',
            },
          ],
        },
      ],
    },
    {
      name: 'reports: a.b && a?.c',
      code: 'a.b && a?.c',
      errors: [
        {
          messageId: 'unnecessary',
          suggestions: [{ messageId: 'removeOptional', output: 'a.b && a.c' }],
        },
      ],
    },
    {
      name: 'reports: a?.b && a?.c',
      code: 'a?.b && a?.c',
      errors: [
        {
          messageId: 'unnecessary',
          suggestions: [{ messageId: 'removeOptional', output: 'a?.b && a.c' }],
        },
      ],
    },
    {
      name: 'reports: a.b || a?.c',
      code: 'a.b || a?.c',
      errors: [
        {
          messageId: 'unnecessary',
          suggestions: [{ messageId: 'removeOptional', output: 'a.b || a.c' }],
        },
      ],
    },
    {
      name: 'reports: a[0] && a?.[1]',
      code: 'a[0] && a?.[1]',
      errors: [
        {
          messageId: 'unnecessary',
          suggestions: [
            { messageId: 'removeOptional', output: 'a[0] && a[1]' },
          ],
        },
      ],
    },
    {
      name: 'reports: this.a.b && this.a?.c',
      code: 'this.a.b && this.a?.c',
      errors: [
        {
          messageId: 'unnecessary',
          suggestions: [
            { messageId: 'removeOptional', output: 'this.a.b && this.a.c' },
          ],
        },
      ],
    },
    {
      name: 'reports: a?.b || a.c',
      code: 'a?.b || a.c',
      errors: [
        {
          messageId: 'inconsistent',
          suggestions: [{ messageId: 'addOptional', output: 'a?.b || a?.c' }],
        },
      ],
    },
    {
      name: 'reports: a?.[0] || a[1]',
      code: 'a?.[0] || a[1]',
      errors: [
        {
          messageId: 'inconsistent',
          suggestions: [
            { messageId: 'addOptional', output: 'a?.[0] || a?.[1]' },
          ],
        },
      ],
    },
  ],
});
