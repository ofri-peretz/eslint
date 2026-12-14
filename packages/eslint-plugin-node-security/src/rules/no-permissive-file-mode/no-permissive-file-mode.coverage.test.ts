/**
 * Coverage-gap tests for no-permissive-file-mode: a deeper export path is not the function.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noPermissiveFileMode } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-permissive-file-mode coverage gaps', () => {
  ruleTester.run('no-permissive-file-mode', noPermissiveFileMode, {
    valid: [
      {
        name: 'fs.constants.chmodSync is a constant bag, not the function',
        code: "import fs from 'fs'; fs.constants.chmodSync('/srv/a', 0o777);",
      },
      {
        name: 'a call on a module root with no member is not an fs function',
        code: "import fs from 'fs'; fs('/srv/a', 0o777);",
      },
      {
        name: 'a permissive mode under a non-mode key is not the mode',
        code: "import fs from 'fs'; fs.writeFileSync('/srv/a', d, { flag: 'w', encoding: 'utf8', mode: 0o600 });",
      },
    ],
    invalid: [
      {
        name: 'mode stated with a template literal',
        code: 'import fs from "fs"; fs.chmodSync("/srv/a", `777`);',
        errors: [{ messageId: 'permissiveMode' }],
      },
      {
        name: 'the last of repeated mode keys wins',
        code: "import fs from 'fs'; fs.mkdirSync('/srv/a', { mode: 0o700, mode: 0o777 });",
        errors: [{ messageId: 'permissiveMode' }],
      },
    ],
  });
});
