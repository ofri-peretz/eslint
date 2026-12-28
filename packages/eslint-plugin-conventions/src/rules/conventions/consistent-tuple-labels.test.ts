import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentTupleLabels } from './consistent-tuple-labels';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('consistent-tuple-labels', consistentTupleLabels, {
  valid: [
    {
      name: 'accepts: all labelled',
      code: 'type T = [a: string, b: number];',
    },
    {
      name: 'accepts: none labelled',
      code: 'type T = [string, number];',
    },
    {
      name: 'accepts: labelled rest',
      code: 'type T = [a: string, ...rest: number[]];',
    },
    {
      name: 'accepts: labelled optionals',
      code: 'type T = [a?: string, b?: number];',
    },
    {
      name: 'accepts: empty tuple',
      code: 'type T = [];',
    },
  ],
  invalid: [
    {
      name: 'reports: one unlabelled',
      code: 'type T = [a: string, number];',
      errors: [{ messageId: 'unlabeled' }],
    },
    {
      name: 'reports: only the rest labelled',
      code: 'type T = [string, ...rest: number[]];',
      errors: [{ messageId: 'unlabeled' }],
    },
    {
      name: 'reports: unlabelled rest',
      code: 'type T = [a: string, ...number[]];',
      errors: [{ messageId: 'unlabeled' }],
    },
    {
      name: 'reports: two unlabelled',
      code: 'type T = [a: string, number, boolean];',
      errors: [{ messageId: 'unlabeled' }, { messageId: 'unlabeled' }],
    },
  ],
});
