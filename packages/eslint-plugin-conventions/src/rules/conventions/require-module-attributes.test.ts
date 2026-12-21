import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireModuleAttributes } from '../../rules/conventions/require-module-attributes';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('require-module-attributes', requireModuleAttributes, {
  valid: [
    { name: 'local export', code: 'const a = 1; export { a };' },

    {
      name: 'a json attribute',
      code: "import a from 'x' with { type: 'json' };",
    },
    { name: 'no clause', code: "import a from 'x';" },
    { name: 'dynamic import', code: "import('x');" },
    {
      name: 'dynamic import with attributes',
      code: "import('x', { with: { type: 'json' } });",
    },
    { name: 'dynamic import with other options', code: "import('x', {});" },
    {
      name: 'export with attributes',
      code: "export * from 'x' with { type: 'json' };",
    },
  ],
  invalid: [
    {
      name: 'import',
      code: "import a from 'x' with {};",
      output: "import a from 'x';",
      errors: [
        { messageId: 'emptyAttributes', data: { type: 'import statement' } },
      ],
    },
    {
      name: 'export all',
      code: "export * from 'x' with {};",
      output: "export * from 'x';",
      errors: [
        { messageId: 'emptyAttributes', data: { type: 'export statement' } },
      ],
    },
    {
      name: 'export named',
      code: "export { a } from 'x' with {};",
      output: "export { a } from 'x';",
      errors: [{ messageId: 'emptyAttributes' }],
    },
    {
      name: 'comment inside the braces',
      code: "import a from 'x' with { /* none */ };",
      output: null,
      errors: [{ messageId: 'emptyAttributes' }],
    },
    {
      name: 'dynamic import',
      code: "import('x', { with: {} });",
      output: null,
      errors: [
        { messageId: 'emptyAttributes', data: { type: 'import expression' } },
      ],
    },
  ],
});
