import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noUnreadableForOfExpression } from './no-unreadable-for-of-expression';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-unreadable-for-of-expression', noUnreadableForOfExpression, {
  valid: [
    {
      name: 'accepts: zero-argument call two calls deep',
      code: 'for (const a of f(g(h()))) {}',
    },
    {
      name: 'accepts: name',
      code: 'for (const a of b) {}',
    },
    {
      name: 'accepts: member',
      code: 'for (const a of this.b.c) {}',
    },
    {
      name: 'accepts: call',
      code: 'for (const a of Object.keys(b)) {}',
    },
    {
      name: 'accepts: await',
      code: 'async () => { for (const a of await f()) {} };',
    },
    {
      name: 'accepts: literal array',
      code: 'for (const a of [1, 2]) {}',
    },
    {
      name: 'accepts: array argument',
      code: 'for (const a of f([b, c])) {}',
    },
    {
      name: 'accepts: nested zero-arg',
      code: 'for (const a of f(g())) {}',
    },
    {
      name: 'accepts: cast',
      code: 'for (const a of b as C) {}',
    },
    {
      name: 'accepts: string and template',
      code: 'for (const a of "ab") {} for (const a of `c`) {}',
    },
  ],
  invalid: [
    {
      name: 'reports: array nested two calls deep',
      code: 'for (const a of f(g([b]))) {}',
      errors: [{ messageId: 'complex' }],
    },
    {
      name: 'reports: chain',
      code: 'for (const a of b.filter((x) => x).map(f)) {}',
      errors: [{ messageId: 'complex' }],
    },
    {
      name: 'reports: ternary',
      code: 'for (const a of b ? c : d) {}',
      errors: [{ messageId: 'complex' }],
    },
    {
      name: 'reports: computed',
      code: 'for (const a of b[c]) {}',
      errors: [{ messageId: 'complex' }],
    },
    {
      name: 'reports: callback argument',
      code: 'for (const a of f((x) => x)) {}',
      errors: [{ messageId: 'complex' }],
    },
    {
      name: 'reports: optional call',
      code: 'for (const a of f?.()) {}',
      errors: [{ messageId: 'complex' }],
    },
  ],
});
