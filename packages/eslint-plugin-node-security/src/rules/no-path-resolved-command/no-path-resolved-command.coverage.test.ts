/**
 * Coverage-gap tests for no-path-resolved-command: first-word grammar.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noPathResolvedCommand } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-path-resolved-command coverage gaps', () => {
  ruleTester.run('no-path-resolved-command', noPathResolvedCommand, {
    valid: [
      {
        name: 'a program word with a path separator inside the line is a path',
        code: "import { exec } from 'child_process'; exec('./run.sh --fast');",
      },
      {
        name: 'a template with no static text before the interpolation',
        code: 'import { execSync } from "child_process"; execSync(`${bin}`);',
      },
    ],
    invalid: [
      {
        name: 'leading whitespace before the program',
        code: "import { exec } from 'child_process'; exec('  git status');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
      {
        name: 'a program word with dots, digits and dashes',
        code: "import { spawn } from 'child_process'; spawn('python3.12');",
        errors: [{ messageId: 'pathResolvedCommand' }],
      },
    ],
  });
});
