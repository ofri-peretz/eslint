import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { shorthandPropertyGrouping } from './shorthand-property-grouping';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('shorthand-property-grouping', shorthandPropertyGrouping, {
  valid: [
    { name: 'accepts: grouped at the start', code: '({ a, b, c: 1 });' },
    { name: 'accepts: grouped at the end', code: '({ c: 1, a, b });' },
    {
      name: 'accepts: grouped on each side of a spread',
      code: '({ c: 1, a, ...r, b, d: 1 });',
    },
    {
      name: 'accepts: start required and met',
      code: '({ a, c: 1 });',
      options: [{ location: 'start' }],
    },
    {
      name: 'accepts: end required and met',
      code: '({ c: 1, a });',
      options: [{ location: 'end' }],
    },
  ],
  invalid: [
    {
      name: 'reports: shorthand between longhand',
      code: '({ b: 1, a, c: 2 });',
      errors: [{ messageId: 'ungrouped' }],
    },
    {
      name: 'reports: at the end when the start is required',
      code: '({ c: 1, a });',
      options: [{ location: 'start' }],
      errors: [{ messageId: 'ungrouped' }],
    },
    {
      name: 'reports: at the start when the end is required',
      code: '({ a, c: 1 });',
      options: [{ location: 'end' }],
      errors: [{ messageId: 'ungrouped' }],
    },
  ],
});
