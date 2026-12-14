import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noTodoTag } from '../../rules/conventions/no-todo-tag';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-todo-tag', noTodoTag, {
  valid: [
    { name: 'tracked by a ticket', code: '// PROJ-123 TODO: fix' },
    { name: 'ticket after the tag', code: '// TODO PROJ-9: later' },
    { name: 'a word containing todo', code: '// mastodon' },
    { name: 'a directive', code: '// eslint-enable todo' },
    { name: 'no comment', code: 'x();' },
    { name: 'tracked block comment', code: '/* TODO ABC-1 */' },
  ],
  invalid: [
    {
      name: 'upper case',
      code: '// TODO: fix this',
      errors: [{ messageId: 'todoTag' }],
    },
    {
      name: 'lower case',
      code: '// todo later',
      errors: [{ messageId: 'todoTag' }],
    },
    {
      name: 'block comment',
      code: '/* TODO */ x();',
      errors: [{ messageId: 'todoTag' }],
    },
    {
      name: 'second line of a block',
      code: '/*\n a\n TODO b\n*/',
      errors: [{ messageId: 'todoTag' }],
    },
    {
      name: 'ticket on another line does not track it',
      code: '/*\n TODO b\n PROJ-1\n*/',
      errors: [{ messageId: 'todoTag' }],
    },
  ],
});
