/**
 * Test harnesses load the repository's own built scripts into `vm` to assert on
 * them: `vm.runInNewContext(readFileSync('dist/app.js'), sandbox)`. The code under
 * evaluation is the project's, written before the run, and no request reaches
 * a test. Skipped by default; `allowInTests: false` checks them again. The same
 * call in a source file keeps reporting.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { detectEvalWithExpression } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const HARNESS = `import vm from 'node:vm';
export function load(source) { return vm.runInNewContext(source, {}); }`;

ruleTester.run('test code is not an attack surface', detectEvalWithExpression, {
  valid: [
    { name: 'a .test file', code: HARNESS, filename: 'src/util/load.test.ts' },
    { name: 'a .spec file', code: HARNESS, filename: 'src/util/load.spec.ts' },
    {
      name: 'a tests directory',
      code: HARNESS,
      filename: 'tests/helpers/load.js',
    },
    {
      name: 'a __tests__ directory',
      code: HARNESS,
      filename: 'src/__tests__/load.ts',
    },
    {
      name: 'eval in a test file',
      code: 'export const run = (src) => eval(src);',
      filename: 'src/run.test.js',
    },
  ],
  invalid: [
    {
      name: 'the same harness in a source file',
      code: HARNESS,
      filename: 'src/util/load.ts',
      errors: [{ messageId: 'vmCodeExecution' }],
    },
    {
      name: 'allowInTests: false checks a test file',
      code: HARNESS,
      filename: 'src/util/load.test.ts',
      options: [{ allowInTests: false }],
      errors: [{ messageId: 'vmCodeExecution' }],
    },
  ],
});
