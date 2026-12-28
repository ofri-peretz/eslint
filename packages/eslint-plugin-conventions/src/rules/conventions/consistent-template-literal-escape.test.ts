import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentTemplateLiteralEscape } from './consistent-template-literal-escape';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run(
  'consistent-template-literal-escape',
  consistentTemplateLiteralEscape,
  {
    valid: [
      {
        name: 'accepts: dollar escaped',
        code: '`\\${a}`;',
      },
      {
        name: 'accepts: interpolation',
        code: '`${a}`;',
      },
      {
        name: 'accepts: unrelated characters',
        code: '`$a \\{`;',
      },
      {
        name: 'accepts: tagged template',
        code: 'tag`$\\{a}`;',
      },
      {
        name: 'accepts: ordinary string',
        code: "'$\\{a}';",
      },
      {
        name: 'accepts: backslash then escaped dollar',
        code: '`\\\\\\${a}`;',
      },
    ],
    invalid: [
      {
        name: 'reports: brace escaped',
        code: '`$\\{a}`;',
        output: '`\\${a}`;',
        errors: [{ messageId: 'escape' }],
      },
      {
        name: 'reports: both escaped',
        code: '`\\$\\{a}`;',
        output: '`\\${a}`;',
        errors: [{ messageId: 'escape' }],
      },
      {
        name: 'reports: after an escaped backslash',
        code: '`\\\\$\\{a}`;',
        output: '`\\\\\\${a}`;',
        errors: [{ messageId: 'escape' }],
      },
      {
        name: 'reports: in a later chunk',
        code: '`${x} $\\{a}`;',
        output: '`${x} \\${a}`;',
        errors: [{ messageId: 'escape' }],
      },
    ],
  },
);
