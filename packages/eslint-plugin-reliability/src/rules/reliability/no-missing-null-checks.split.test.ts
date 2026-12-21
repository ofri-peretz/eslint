/**
 * Splitting on a non-empty string yields at least one element, so the first
 * `pop()` / `shift()` of the result cannot be `undefined`.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noMissingNullChecks } from './no-missing-null-checks';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-missing-null-checks — first removal from a split', () => {
  ruleTester.run('split', noMissingNullChecks, {
    valid: [
      {
        name: 'pop after split',
        code: "const parts = str.split('@'); const domain = parts.pop(); domain.toLowerCase();",
      },
      {
        name: 'shift after a length check',
        code: "let data = str.split(','); if (data.length < 2) { go(); } const a = data.shift(); a.trim();",
      },
      {
        name: 'shift chained on split',
        code: "const head = str.split(';').shift(); head.slice(5);",
      },
      {
        name: 'shift assigned to another binding',
        code: "function f(url) { let split = url.split('#'); url = split.shift(); url.substring(1); }",
      },
    ],
    invalid: [
      {
        name: 'second pop',
        code: "const parts = str.split('@'); parts.pop(); const d = parts.pop(); d.trim();",
        errors: [
          {
            messageId: 'missingNullCheck',
          },
        ],
      },
      {
        name: 'pop inside a loop',
        code: "const parts = str.split('@'); while (go()) { const d = parts.pop(); d.trim(); }",
        errors: [
          {
            messageId: 'missingNullCheck',
          },
        ],
      },
      {
        name: 'empty separator',
        code: "const parts = str.split(''); const d = parts.pop(); d.trim();",
        errors: [
          {
            messageId: 'missingNullCheck',
          },
        ],
      },
      {
        name: 'variable separator',
        code: 'const parts = str.split(sep); const d = parts.pop(); d.trim();',
        errors: [
          {
            messageId: 'missingNullCheck',
          },
        ],
      },
      {
        name: 'split with a limit',
        code: "const parts = str.split(',', 0); const d = parts.pop(); d.trim();",
        errors: [
          {
            messageId: 'missingNullCheck',
          },
        ],
      },
      {
        name: 'pop on an unknown array',
        code: 'const parts = load(); const d = parts.pop(); d.trim();',
        errors: [
          {
            messageId: 'missingNullCheck',
          },
        ],
      },
    ],
  });
});
