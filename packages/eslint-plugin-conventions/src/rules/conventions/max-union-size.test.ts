import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { maxUnionSize } from './max-union-size';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('max-union-size', maxUnionSize, {
  valid: [
    { name: 'accepts: three members', code: 'let a: 1 | 2 | 3;' },
    {
      name: 'accepts: a large union declared as an alias',
      code: 'type A = 1 | 2 | 3 | 4;',
    },
    {
      name: 'accepts: the key list of Omit',
      code: "type B = Omit<T, 'a' | 'b' | 'c' | 'd'>;",
    },
    {
      name: 'accepts: the key list of Pick',
      code: "let b: Pick<T, 'a' | 'b' | 'c' | 'd'>;",
    },
    {
      name: 'accepts: a raised limit',
      code: 'let a: 1 | 2 | 3 | 4;',
      options: [{ max: 4 }],
    },
  ],
  invalid: [
    {
      name: 'reports: four members inline',
      code: 'let a: 1 | 2 | 3 | 4;',
      errors: [{ messageId: 'tooMany' }],
    },
    {
      name: 'reports: the first argument of Omit',
      code: "let b: Omit<A | B | C | D, 'a'>;",
      errors: [{ messageId: 'tooMany' }],
    },
    {
      name: 'reports: an argument of another generic',
      code: 'let b: Map<string, 1 | 2 | 3 | 4>;',
      errors: [{ messageId: 'tooMany' }],
    },
    {
      name: 'reports: an argument of a qualified generic',
      code: 'let b: N.Omit<T, 1 | 2 | 3 | 4>;',
      errors: [{ messageId: 'tooMany' }],
    },
    {
      name: 'reports: an argument of a call type',
      code: 'f<T, 1 | 2 | 3 | 4>();',
      errors: [{ messageId: 'tooMany' }],
    },
  ],
});
