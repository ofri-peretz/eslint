import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noManuallyWrappedComments } from './no-manually-wrapped-comments';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-manually-wrapped-comments', noManuallyWrappedComments, {
  valid: [
    {
      name: 'accepts: one line',
      code: '// This is a whole sentence.\nf();',
    },
    {
      name: 'accepts: two sentences',
      code: '// This is one.\n// and this is another',
    },
    {
      name: 'accepts: code',
      code: '// const a = b\n// return a',
    },
    {
      name: 'accepts: gap',
      code: '// This is a long\n\n// sentence here',
    },
    {
      name: 'accepts: block',
      code: '/* This is a long\n sentence here */',
    },
    {
      name: 'accepts: mixed',
      code: '/* This is */\n// long sentence',
    },
    {
      name: 'accepts: directive',
      code: '// TypeScript check ts-ignore\n// next line',
    },
  ],
  invalid: [
    {
      name: 'reports: indented wrap',
      code: 'function f() {\n  // This value is read\n  // by the caller.\n}',
      errors: [{ messageId: 'wrapped' }],
    },
    {
      name: 'reports: wrapped',
      code: '// This sentence is split\n// across two lines.\nf();',
      errors: [{ messageId: 'wrapped' }],
    },
    {
      name: 'reports: three lines once',
      code: '// This sentence is split\n// across more than\n// two lines.',
      errors: [{ messageId: 'wrapped' }],
    },
  ],
});
