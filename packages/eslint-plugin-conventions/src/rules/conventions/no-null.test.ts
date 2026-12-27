import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noNull } from './no-null';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-null', noNull, {
  valid: [
    {
      name: 'accepts: undefined',
      code: 'const a = undefined;',
    },
    {
      name: 'accepts: loose',
      code: 'a == null;',
    },
    {
      name: 'accepts: strict by default',
      code: 'a !== null;',
    },
    {
      name: 'accepts: Object.create',
      code: 'Object.create(null);',
    },
    {
      name: 'accepts: useRef',
      code: 'useRef(null);',
    },
    {
      name: 'accepts: insertBefore',
      code: 'el.insertBefore(n, null);',
    },
    {
      name: 'accepts: arguments off',
      code: 'f(null);',
      options: [{ checkArguments: false }],
    },
    {
      name: 'accepts: string',
      code: 'const a = "null";',
    },
  ],
  invalid: [
    {
      name: 'reports: assignment',
      code: 'const a = null;',
      errors: [{ messageId: 'null' }],
    },
    {
      name: 'reports: return',
      code: 'function f() { return null; }',
      errors: [{ messageId: 'null' }],
    },
    {
      name: 'reports: argument',
      code: 'f(null);',
      errors: [{ messageId: 'null' }],
    },
    {
      name: 'reports: strict opt-in',
      code: 'a === null;',
      options: [{ checkStrictEquality: true }],
      errors: [{ messageId: 'null' }],
    },
  ],
});
