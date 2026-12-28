import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentExportDecoratorPosition } from './consistent-export-decorator-position';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run(
  'consistent-export-decorator-position',
  consistentExportDecoratorPosition,
  {
    valid: [
      {
        name: 'accepts: above by default',
        code: '@a\nexport class A {}',
      },
      {
        name: 'accepts: stacked above a default export',
        code: '@a\n@b\nexport default class A {}',
      },
      {
        name: 'accepts: before when required',
        code: '@a export class A {}',
        options: ['before'],
      },
      {
        name: 'accepts: after when required',
        code: 'export @a class A {}',
        options: ['after'],
      },
      {
        name: 'accepts: no decorators',
        code: 'export class A {}',
      },
      {
        name: 'accepts: not an export declaration of the class',
        code: '@a class A {}\nexport { A };',
      },
      {
        name: 'accepts: other declaration',
        code: 'export const a = 1;',
      },
    ],
    invalid: [
      {
        name: 'reports: same line',
        code: '@a export class A {}',
        errors: [{ messageId: 'position' }],
      },
      {
        name: 'reports: after export',
        code: 'export @a class A {}',
        errors: [{ messageId: 'position' }],
      },
      {
        name: 'reports: after export default',
        code: 'export default @a class A {}',
        errors: [{ messageId: 'position' }],
      },
      {
        name: 'reports: above when before is required',
        code: '@a\nexport class A {}',
        options: ['before'],
        errors: [{ messageId: 'position' }],
      },
      {
        name: 'reports: above when after is required',
        code: '@a\nexport class A {}',
        options: ['after'],
        errors: [{ messageId: 'position' }],
      },
      {
        name: 'reports: one of two misplaced',
        code: '@a\n@b export class A {}',
        errors: [{ messageId: 'position' }],
      },
    ],
  },
);
