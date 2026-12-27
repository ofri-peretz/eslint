import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { useTypeAlias } from './use-type-alias';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const three = (t: string) => `let a: ${t}; let b: ${t}; let c: ${t};`;
const errors = [{ messageId: 'violation' as const }];

ruleTester.run('use-type-alias', useTypeAlias, {
  valid: [
    {
      name: 'accepts: written twice',
      code: 'let a: A | B | C; let b: A | B | C;',
    },
    { name: 'accepts: two members', code: three('A | B') },
    {
      name: 'accepts: nullable with null and undefined',
      code: three('A | null | undefined'),
    },
    {
      name: 'accepts: inside a type alias',
      code: 'type X = A | B | C; type Y = A | B | C; type Z = { k: A | B | C };',
    },
    {
      name: 'accepts: union and intersection differ',
      code: 'let a: A | B | C; let b: A | B | C; let c: A & B & C;',
    },
    {
      name: 'accepts: raised minMembers',
      code: three('A | B | C'),
      options: [{ minMembers: 4 }],
    },
    {
      name: 'accepts: raised minOccurrences',
      code: three('A | B | C'),
      options: [{ minOccurrences: 4 }],
    },
  ],
  invalid: [
    { name: 'reports: union three times', code: three('A | B | C'), errors },
    {
      name: 'reports: intersection three times',
      code: three('A & B & C'),
      errors,
    },
    {
      name: 'reports: reordered and reformatted members',
      code: 'let a: A | B | C; let b: C | B | A; let c:\n  | B\n  | A\n  | C;',
      errors,
    },
    {
      name: 'reports: nullable with two real members',
      code: three('A | B | null'),
      errors,
    },
    {
      name: 'reports: intersection with null counts',
      code: three('A & null & undefined'),
      errors,
    },
    {
      name: 'reports: lowered thresholds',
      code: 'let a: A | B; let b: A | B;',
      options: [{ minMembers: 2, minOccurrences: 2 }],
      errors,
    },
    {
      name: 'reports: once per file',
      code: three('A | B | C') + ' let d: A | B | C;',
      errors,
    },
  ],
});
