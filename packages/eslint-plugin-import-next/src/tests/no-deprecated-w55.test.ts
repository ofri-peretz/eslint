import * as path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noDeprecated } from '../rules/no-deprecated';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = (text, callback) => it(text, callback, 120_000);

const typed = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      tsconfigRootDir: path.resolve(__dirname, '../../'),
      projectService: {
        allowDefaultProject: ['src/*.ts'],
        defaultProject: 'tsconfig.json',
      },
    },
  },
});
const filename = 'src/deprecated_usages.ts';
const checkUsages = [{ checkUsages: true }] as const;
const api = `export class Api {
  /** @deprecated */ old() {}
  /** @deprecated */ legacy = 1;
  run() {}
}
declare const api: Api;
`;

typed.run('no-deprecated checkUsages', noDeprecated, {
  valid: [
    {
      name: 'says nothing about members without checkUsages',
      filename,
      code: `${api}api.old();`,
    },
    {
      name: 'allows a member that is not deprecated',
      filename,
      code: `${api}api.run();`,
      options: checkUsages,
    },
    {
      name: 'allows a deprecated member named in allow',
      filename,
      code: `${api}api.old();`,
      options: [{ checkUsages: true, allow: ['old'] }],
    },
    {
      name: 'allows the overload that is not deprecated',
      filename,
      code: `declare function f(a: string): void;
/** @deprecated */ declare function f(a: number): void;
f('a');`,
      options: checkUsages,
    },
    {
      name: 'says nothing about a use when checkJSDoc is off',
      filename,
      code: "import { oldApi } from './files/deprecated-api';\noldApi();",
      options: [{ checkUsages: true, checkJSDoc: false }],
    },
    {
      name: 'allows an allowed import under a local alias',
      filename,
      code: "import { oldApi as api2 } from './files/deprecated-api';\napi2();",
      options: [{ checkUsages: true, allow: ['oldApi'] }],
    },
    {
      name: 'says nothing about a re-export without checkUsages',
      filename,
      code: "export { oldApi } from './files/deprecated-api';",
    },
    {
      name: 'allows a re-export named in allow',
      filename,
      code: "export { oldApi } from './files/deprecated-api';",
      options: [{ checkUsages: true, allow: ['oldApi'] }],
    },
  ],
  invalid: [
    {
      name: 'reports a re-export of a deprecated name',
      filename,
      code: "export { oldApi } from './files/deprecated-api';",
      options: checkUsages,
      errors: [{ messageId: 'deprecatedUsage' }],
    },
    {
      name: 'reports a deprecated method call',
      filename,
      code: `${api}api.old();`,
      options: checkUsages,
      errors: [{ messageId: 'deprecatedUsage', data: { name: 'old' } }],
    },
    {
      name: 'reports a deprecated property read',
      filename,
      code: `${api}const x = api.legacy;`,
      options: checkUsages,
      errors: [{ messageId: 'deprecatedUsage', data: { name: 'legacy' } }],
    },
    {
      name: 'reports the deprecated overload',
      filename,
      code: `declare function f(a: string): void;
/** @deprecated */ declare function f(a: number): void;
f(1);`,
      options: checkUsages,
      errors: [{ messageId: 'deprecatedUsage' }],
    },
    {
      name: 'reports a deprecated import once and its use once',
      filename,
      code: "import { oldApi } from './files/deprecated-api';\noldApi();",
      options: checkUsages,
      errors: [
        { messageId: 'deprecatedImport', line: 1 },
        { messageId: 'deprecatedUsage', line: 2 },
      ],
    },
    {
      name: 'reports a namespace member once',
      filename,
      code: "import * as ns from './files/deprecated-api';\nns.oldApi();",
      options: checkUsages,
      errors: [{ messageId: 'deprecatedExport', line: 2 }],
    },
    {
      name: 'reports a local deprecated class once per use',
      filename,
      code: '/** @deprecated */\nclass Old {}\nnew Old();',
      options: checkUsages,
      errors: [{ messageId: 'deprecatedUsage', line: 3 }],
    },
  ],
});
