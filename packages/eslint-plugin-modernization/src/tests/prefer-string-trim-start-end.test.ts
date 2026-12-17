import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferStringTrimStartEnd } from '../rules/prefer-string-trim-start-end';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-string-trim-start-end', preferStringTrimStartEnd, {
  valid: [
    { name: 'already trimStart', code: 'str.trimStart();' },
    { name: 'already trimEnd', code: 'str.trimEnd();' },
    { name: 'trimLeft with arguments', code: 'str.trimLeft(1);' },
    {
      name: 'trimLeft referenced, not called',
      code: 'const f = str.trimLeft;',
    },
    { name: 'computed access', code: 'str[trimLeft]();' },
    { name: 'bare function named trimLeft', code: 'trimLeft();' },
    { name: 'unrelated method', code: 'str.trim();' },
  ],
  invalid: [
    {
      name: 'computed trimLeft is reported without a fix',
      code: "str['trimLeft']();",
      output: null,
      errors: [{ messageId: 'preferTrimStartEnd' }],
    },
    {
      name: 'trimLeft call',
      code: 'str.trimLeft();',
      output: 'str.trimStart();',
      errors: [{ messageId: 'preferTrimStartEnd' }],
    },
    {
      name: 'trimRight call',
      code: 'str.trimRight();',
      output: 'str.trimEnd();',
      errors: [{ messageId: 'preferTrimStartEnd' }],
    },
    {
      name: 'chained',
      code: 'str.trim().trimLeft().trimRight();',
      output: 'str.trim().trimStart().trimEnd();',
      errors: [
        { messageId: 'preferTrimStartEnd' },
        { messageId: 'preferTrimStartEnd' },
      ],
    },
    {
      name: 'optional call',
      code: 'str?.trimLeft();',
      output: 'str?.trimStart();',
      errors: [{ messageId: 'preferTrimStartEnd' }],
    },
  ],
});
