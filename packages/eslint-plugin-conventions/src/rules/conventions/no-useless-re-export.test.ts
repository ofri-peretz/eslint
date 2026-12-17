import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessReExport } from '../../rules/conventions/no-useless-re-export';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-useless-re-export', noUselessReExport, {
  valid: [
    {
      name: 'default is not covered by a wildcard',
      code: "export * from 'x'; export { default } from 'x';",
    },
    {
      name: 'a rename adds a name',
      code: "export * from 'x'; export { d as e } from 'x';",
    },
    { name: 'no wildcard', code: "export { f } from 'x';" },
    { name: 'other source', code: "export * from 'x'; export { a } from 'y';" },
    {
      name: 'wildcard with a namespace name is not a wildcard',
      code: "export * as ns from 'x'; export { a } from 'x';",
    },
    {
      name: 'different attributes',
      code: "export * from 'x' with { type: 'json' }; export { a } from 'x';",
    },
    {
      name: 'type wildcard does not carry values',
      code: "export type * from 'x'; export { a } from 'x';",
    },
  ],
  invalid: [
    {
      name: 'value wildcard after a type wildcard',
      code: "export type * from 'x'; export * from 'x'; export { a } from 'x';",
      errors: [{ messageId: 'uselessReExport' }],
    },
    {
      name: 'type wildcard after a value wildcard',
      code: "export * from 'x'; export type * from 'x'; export { a } from 'x';",
      errors: [{ messageId: 'uselessReExport' }],
    },
    {
      name: 'string-named specifier',
      code: "export * from 'x'; export { 'a' as 'a' } from 'x';",
      errors: [{ messageId: 'uselessReExport' }],
    },

    {
      name: 'named after wildcard',
      code: "export * from 'x'; export { a } from 'x';",
      errors: [
        { messageId: 'uselessReExport', data: { name: 'a', source: 'x' } },
      ],
    },
    {
      name: 'same-name alias',
      code: "export * from 'x'; export { c as c } from 'x';",
      errors: [{ messageId: 'uselessReExport' }],
    },
    {
      name: 'every specifier is reported',
      code: "export * from 'x'; export { a, b, d as e } from 'x';",
      errors: [
        { messageId: 'uselessReExport' },
        { messageId: 'uselessReExport' },
      ],
    },
    {
      name: 'wildcard after the named export',
      code: "export { a } from 'x'; export * from 'x';",
      errors: [{ messageId: 'uselessReExport' }],
    },
    {
      name: 'matching attributes',
      code: "export * from 'x' with { type: 'json' }; export { a } from 'x' with { type: 'json' };",
      errors: [{ messageId: 'uselessReExport' }],
    },
    {
      name: 'type specifier under a type wildcard',
      code: "export type * from 'x'; export type { A } from 'x';",
      errors: [{ messageId: 'uselessReExport' }],
    },
  ],
});
