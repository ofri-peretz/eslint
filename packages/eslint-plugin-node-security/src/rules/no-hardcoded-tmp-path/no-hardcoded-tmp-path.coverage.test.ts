/**
 * Coverage-gap tests for no-hardcoded-tmp-path: path boundary.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noHardcodedTmpPath } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-hardcoded-tmp-path coverage gaps', () => {
  ruleTester.run('no-hardcoded-tmp-path', noHardcodedTmpPath, {
    valid: [
      {
        name: 'a relative tmp directory is the working directory, not the shared one',
        code: "import fs from 'fs'; fs.writeFileSync('tmp/a', d); fs.writeFileSync('./tmp/a', d);",
      },
      {
        name: 'a template with an interpolation is not a fixed name',
        code: 'import fs from "fs"; fs.writeFileSync(`/tmp/${id}.json`, d);',
      },
    ],
    invalid: [
      {
        name: 'a deep path under /dev/shm',
        code: "import fs from 'fs'; fs.writeFile('/dev/shm/a/b/c.sock', d, cb);",
        errors: [{ messageId: 'hardcodedTmpPath' }],
      },
    ],
  });
});
