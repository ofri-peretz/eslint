import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireModuleSpecifiers } from '../../rules/conventions/require-module-specifiers';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('require-module-specifiers', requireModuleSpecifiers, {
  valid: [
    { name: 'side-effect import', code: "import 'x';" },
    { name: 'named import', code: "import { a } from 'x';" },
    { name: 'default import', code: "import a from 'x';" },
    { name: 'namespace import', code: "import * as a from 'x';" },
    { name: 'named re-export', code: "export { a } from 'x';" },
    { name: 'bare export marks a module', code: 'export {};' },
    { name: 'type import', code: "import type { A } from 'x';" },
  ],
  invalid: [
    {
      name: 'empty named import',
      code: "import {} from 'x';",
      errors: [
        { messageId: 'emptySpecifiers', data: { kind: 'import', source: 'x' } },
      ],
    },
    {
      name: 'default plus empty braces',
      code: "import a, {} from 'x';",
      errors: [{ messageId: 'emptySpecifiers' }],
    },
    {
      name: 'braces with a comment inside',
      code: "import { /* none */ } from 'x';",
      errors: [{ messageId: 'emptySpecifiers' }],
    },
    {
      name: 'empty re-export',
      code: "export {} from 'x';",
      errors: [
        { messageId: 'emptySpecifiers', data: { kind: 'export', source: 'x' } },
      ],
    },
  ],
});
