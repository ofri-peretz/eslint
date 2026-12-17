import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferExportFrom } from '../../rules/conventions/prefer-export-from';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-export-from', preferExportFrom, {
  valid: [
    { name: 'default export of an expression', code: 'export default 1;' },
    { name: 'already export from', code: "export { a } from 'x';" },
    { name: 'a local binding', code: 'const a = 1; export { a };' },
    { name: 'a declaration export', code: 'export const a = 1;' },
    {
      name: 'type-only import',
      code: "import type { A } from 'x'; export type { A };",
    },
    {
      name: 'used elsewhere and option off',
      code: "import { a } from 'x'; use(a); export { a };",
      options: [{ checkUsedVariables: false }],
    },
    {
      name: 'a local declared after an import of another name',
      code: "import { a } from 'x'; const b = a; export { b };",
    },
  ],
  invalid: [
    {
      name: 'named',
      code: "import { a } from 'x'; export { a };",
      errors: [
        { messageId: 'preferExportFrom', data: { name: 'a', source: 'x' } },
      ],
    },
    {
      name: 'default re-exported by name',
      code: "import a from 'x'; export { a };",
      errors: [{ messageId: 'preferExportFrom' }],
    },
    {
      name: 'default re-exported as default',
      code: "import a from 'x'; export default a;",
      errors: [{ messageId: 'preferExportFrom' }],
    },
    {
      name: 'namespace',
      code: "import * as ns from 'x'; export { ns };",
      errors: [{ messageId: 'preferExportFrom' }],
    },
    {
      name: 'renamed on export',
      code: "import { a } from 'x'; export { a as b };",
      errors: [{ messageId: 'preferExportFrom' }],
    },
    {
      name: 'used elsewhere, default option',
      code: "import { a } from 'x'; use(a); export { a };",
      errors: [{ messageId: 'preferExportFrom' }],
    },
    {
      name: 'unused otherwise, option off',
      code: "import { a } from 'x'; export { a };",
      options: [{ checkUsedVariables: false }],
      errors: [{ messageId: 'preferExportFrom' }],
    },
  ],
});
