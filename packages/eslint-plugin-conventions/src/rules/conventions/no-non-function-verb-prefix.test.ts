import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noNonFunctionVerbPrefix } from './no-non-function-verb-prefix';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const N = (n: number) =>
  Array.from({ length: n }, () => ({ messageId: 'notAFunction' as const }));

ruleTester.run('no-non-function-verb-prefix', noNonFunctionVerbPrefix, {
  valid: [
    {
      name: 'accepts: a verb not followed by a word boundary (getawayX)',
      code: 'const getawayX = 1',
    },
    {
      name: 'accepts: const getUser = () => 1',
      code: 'const getUser = () => 1',
    },
    {
      name: 'accepts: const getUser = function () {}',
      code: 'const getUser = function () {}',
    },
    { name: 'accepts: const user = {}', code: 'const user = {}' },
    { name: 'accepts: the bare verb', code: 'const get = 1; const set = []' },
    {
      name: 'accepts: verb as a word prefix',
      code: 'const getaway = 1; const settings = {}',
    },
    {
      name: 'accepts: unknown init without types',
      code: 'const getUser = load()',
    },
    { name: 'accepts: no initializer', code: 'let getUser;' },
    { name: 'accepts: destructured binding', code: 'const { getUser } = o' },
    {
      name: 'accepts: class method',
      code: 'class A { getUser() { return 1; } }',
    },
    {
      name: 'accepts: object method',
      code: 'const o = { getUser() { return 1; } }',
    },
    { name: 'accepts: computed key', code: 'const o = { [getUser]: 1 }' },
    {
      name: 'accepts: computed class field',
      code: 'class A { [getUser] = 1 }',
    },
    {
      name: 'accepts: class field holding an arrow',
      code: 'class A { getUser = () => 1 }',
    },
    {
      name: 'accepts: custom verbs leave get alone',
      code: 'const getUser = 1',
      options: [{ verbs: ['fetch'] }],
    },
  ],
  invalid: [
    {
      name: "reports: computed string key ['getUser']",
      code: "const o = { ['getUser']: 1 }; class K { ['setName'] = 'x' }",
      errors: [{ messageId: 'notAFunction' }, { messageId: 'notAFunction' }],
    },
    ...[
      'calculate',
      'compute',
      'delete',
      'parse',
      'remove',
      'render',
      'set',
      'validate',
    ].map((verb) => ({
      name: `reports: default verb ${verb}`,
      code: `const ${verb}Total = 1`,
      errors: N(1),
    })),
    {
      name: 'reports: const getUser = 1',
      code: 'const getUser = 1',
      errors: N(1),
    },
    {
      name: 'reports: string literal',
      code: 'const fetchData = "x"',
      errors: N(1),
    },
    {
      name: 'reports: template literal',
      code: 'const buildPath = `a`',
      errors: N(1),
    },
    { name: 'reports: array', code: 'const createItems = []', errors: N(1) },
    { name: 'reports: object', code: 'const handleMap = {}', errors: N(1) },
    {
      name: 'reports: digits after the verb',
      code: 'const get2 = 1',
      errors: N(1),
    },
    {
      name: 'reports: underscore after the verb',
      code: 'const get_user = 1',
      errors: N(1),
    },
    {
      name: 'reports: class field',
      code: 'class A { getUser = 1 }',
      errors: N(1),
    },
    {
      name: 'reports: object property',
      code: 'const o = { getUser: 1 }',
      errors: N(1),
    },
    {
      name: 'reports: custom verbs',
      code: 'const loadUser = 1',
      options: [{ verbs: ['load'] }],
      errors: N(1),
    },
  ],
});
