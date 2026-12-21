import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, expect, it } from 'vitest';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { commentRegex } from './comment-regex';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const re = (regularExpression: string, extra = {}) => [
  { regularExpression, ...extra },
];

ruleTester.run('comment-regex', commentRegex, {
  valid: [
    { name: 'accepts: no option set', code: '// TODO: x\nconst a = 1' },
    {
      name: 'accepts: empty option',
      code: '// TODO\nconst a = 1',
      options: [{}],
    },
    {
      name: 'accepts: no match',
      code: '// fine\n/* ok */',
      options: re('TODO'),
    },
    {
      name: 'accepts: code that mentions the word',
      code: 'const TODO = 1',
      options: re('TODO'),
    },
    {
      name: 'accepts: case differs without flags',
      code: '// todo',
      options: re('TODO'),
    },
  ],
  invalid: [
    {
      name: 'reports: line comment',
      code: '// TODO: x',
      options: re('TODO'),
      errors: [{ messageId: 'matched' }],
    },
    {
      name: 'reports: block comment',
      code: '/* TODO */',
      options: re('TODO'),
      errors: [{ messageId: 'matched' }],
    },
    {
      name: 'reports: flags make it case-insensitive',
      code: '// todo',
      options: re('TODO', { flags: 'i' }),
      errors: [{ messageId: 'matched' }],
    },
    {
      name: 'reports: global flag does not skip the second comment',
      code: '// a1\n// a2',
      options: re('a\\d', { flags: 'g' }),
      errors: [{ messageId: 'matched' }, { messageId: 'matched' }],
    },
    {
      name: 'reports: custom message',
      code: '// TODO',
      options: re('TODO', { message: 'No TODOs' }),
      errors: [{ messageId: 'matched', data: { message: 'No TODOs' } }],
    },
  ],
});

describe('comment-regex invalid option', () => {
  it('throws a clear error', () => {
    const linter = new Linter();
    expect(() =>
      linter.verify('// a', [
        {
          plugins: { c: { rules: { 'comment-regex': commentRegex } } },
          rules: { 'c/comment-regex': ['error', { regularExpression: '(' }] },
        },
      ]),
    ).toThrow(/invalid "regularExpression"/);
  });
});
