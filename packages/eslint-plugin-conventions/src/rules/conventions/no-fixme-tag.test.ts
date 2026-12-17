import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noFixmeTag } from '../../rules/conventions/no-fixme-tag';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-fixme-tag', noFixmeTag, {
  valid: [
    { name: 'letter adjacent', code: '// fixmes' },
    { name: 'a directive', code: '// eslint-enable fixme' },
    { name: 'plain comment', code: '// all good' },
    { name: 'no comment', code: 'x();' },
  ],
  invalid: [
    {
      name: 'upper case',
      code: '// FIXME: broken',
      errors: [{ messageId: 'fixmeTag' }],
    },
    {
      name: 'lower case',
      code: '// fixme',
      errors: [{ messageId: 'fixmeTag' }],
    },
    {
      name: 'a ticket does not excuse it',
      code: '// FIXME PROJ-1',
      errors: [{ messageId: 'fixmeTag' }],
    },
    {
      name: 'block comment',
      code: '/* FIXME */',
      errors: [{ messageId: 'fixmeTag' }],
    },
  ],
});
