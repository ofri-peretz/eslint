import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { fileNameDifferFromClass } from './file-name-differ-from-class';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('file-name-differ-from-class', fileNameDifferFromClass, {
  valid: [
    {
      name: 'accepts: kebab file for a Pascal class',
      code: 'export default class UserService {}',
      filename: 'user.service.ts',
    },
    {
      name: 'accepts: index files',
      code: 'export default class Store {}',
      filename: 'store/index.ts',
    },
    {
      name: 'accepts: a framework route file',
      code: 'export default function Page() {}',
      filename: 'blog/[id].tsx',
    },
    {
      name: 'accepts: a plus-prefixed route file',
      code: 'export default function Page() {}',
      filename: '+page.ts',
    },
    {
      name: 'accepts: a config file',
      code: 'const config = {}; export default config;',
      filename: 'vite.config.ts',
    },
    {
      name: 'accepts: an anonymous default class',
      code: 'export default class {}',
      filename: 'a.ts',
    },
    {
      name: 'accepts: a default expression',
      code: 'export default { a: 1 };',
      filename: 'a.ts',
    },
    {
      name: 'accepts: text linted from stdin',
      code: 'export default class Foo {}',
      filename: '<input>',
    },
  ],
  invalid: [
    {
      name: 'reports: a class named differently',
      code: 'export default class Foo {}',
      filename: 'bar.ts',
      errors: [{ messageId: 'differ' }],
    },
    {
      name: 'reports: a function named differently',
      code: 'export default function foo() {}',
      filename: 'bar.ts',
      errors: [{ messageId: 'differ' }],
    },
    {
      name: 'reports: an exported identifier named differently',
      code: 'const foo = 1; export default foo;',
      filename: 'src/bar.ts',
      errors: [{ messageId: 'differ' }],
    },
  ],
});
