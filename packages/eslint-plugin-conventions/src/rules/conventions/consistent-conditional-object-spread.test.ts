import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentConditionalObjectSpread } from './consistent-conditional-object-spread';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run(
  'consistent-conditional-object-spread',
  consistentConditionalObjectSpread,
  {
    valid: [
      {
        name: 'accepts: logical form',
        code: '({ ...(c && { a }) });',
      },
      {
        name: 'accepts: two real branches',
        code: '({ ...(c ? { a } : { b }) });',
      },
      {
        name: 'accepts: two empty branches',
        code: '({ ...(c ? {} : undefined) });',
      },
      {
        name: 'accepts: array spread',
        code: '[...(c ? [a] : [])];',
      },
      {
        name: 'accepts: call spread',
        code: 'f(...(c ? a : []));',
      },
      {
        name: 'accepts: the value guards itself',
        code: '({ ...(x ? x : {}) });',
      },
      {
        name: 'accepts: negated guard of itself',
        code: '({ ...(!x ? {} : x) });',
      },
      {
        name: 'accepts: nullish guard of itself',
        code: '({ ...(x != null ? x : {}) });',
      },
      {
        name: 'accepts: inverted nullish guard',
        code: '({ ...(x === undefined ? {} : x) });',
      },
      {
        name: 'accepts: ternary form when required',
        code: '({ ...(c ? { a } : {}) });',
        options: ['ternary'],
      },
      {
        name: 'accepts: self guard under ternary',
        code: '({ ...(x && x) });',
        options: ['ternary'],
      },
      {
        name: 'accepts: nullish guard under ternary',
        code: '({ ...(x !== null && x) });',
        options: ['ternary'],
      },
      {
        name: 'accepts: other operator',
        code: '({ ...(x || y) });',
        options: ['ternary'],
      },
      {
        name: 'accepts: empty right side',
        code: '({ ...(c && undefined) });',
        options: ['ternary'],
      },
      {
        name: 'accepts: plain spread',
        code: '({ ...base });',
        options: ['ternary'],
      },
    ],
    invalid: [
      {
        name: 'reports: empty object branch',
        code: '({ ...(c ? { a } : {}) });',
        errors: [{ messageId: 'logical' }],
      },
      {
        name: 'reports: undefined branch',
        code: '({ ...(c ? { a } : undefined) });',
        errors: [{ messageId: 'logical' }],
      },
      {
        name: 'reports: null branch',
        code: '({ ...(c ? { a } : null) });',
        errors: [{ messageId: 'logical' }],
      },
      {
        name: 'reports: empty consequent',
        code: '({ ...(c ? {} : { a }) });',
        errors: [{ messageId: 'logical' }],
      },
      {
        name: 'reports: negation of the value selects it',
        code: '({ ...(!x ? x : {}) });',
        errors: [{ messageId: 'logical' }],
      },
      {
        name: 'reports: nullish test selects the value',
        code: '({ ...(x == null ? x : {}) });',
        errors: [{ messageId: 'logical' }],
      },
      {
        name: 'reports: relational test',
        code: '({ ...(x > 0 ? x : {}) });',
        errors: [{ messageId: 'logical' }],
      },
      {
        name: 'reports: comparison with a value',
        code: '({ ...(x === 1 ? x : {}) });',
        errors: [{ messageId: 'logical' }],
      },
      {
        name: 'reports: logical form under ternary',
        code: '({ ...(c && { a }) });',
        options: ['ternary'],
        errors: [{ messageId: 'ternary' }],
      },
      {
        name: 'reports: spreads the nullish value',
        code: '({ ...(x == null && x) });',
        options: ['ternary'],
        errors: [{ messageId: 'ternary' }],
      },
    ],
  },
);
