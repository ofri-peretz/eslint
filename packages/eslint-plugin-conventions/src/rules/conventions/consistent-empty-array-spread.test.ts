import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { consistentEmptyArraySpread } from '../../rules/conventions/consistent-empty-array-spread';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('consistent-empty-array-spread', consistentEmptyArraySpread, {
  valid: [
    {
      name: 'accepts: const a = [...(x ? [1] : [])]',
      code: 'const a = [...(x ? [1] : [])]',
    },
    {
      name: "accepts: const a = [...(x ? 'a' : '')]",
      code: "const a = [...(x ? 'a' : '')]",
    },
    {
      name: 'accepts: const a = [...(x ? y : [])]',
      code: 'const a = [...(x ? y : [])]',
    },
    {
      name: "accepts: const a = [...(x ? y : '')]",
      code: "const a = [...(x ? y : '')]",
    },
    {
      name: 'accepts: const a = [...(x ? [1] : [2])]',
      code: 'const a = [...(x ? [1] : [2])]',
    },
    {
      name: "accepts: const a = [...x ? '' : '']",
      code: "const a = [...x ? '' : '']",
    },
    {
      name: "accepts: const a = (x ? [1] : '')",
      code: "const a = (x ? [1] : '')",
    },
    { name: "accepts: foo(...(x ? [1] : ''))", code: "foo(...(x ? [1] : ''))" },
    {
      name: "accepts: const a = [(x ? [1] : '')]",
      code: "const a = [(x ? [1] : '')]",
    },
  ],
  invalid: [
    {
      name: "reports: const a = [...(x ? 'a' : [/* c */])]",
      code: "const a = [...(x ? 'a' : [/* c */])]",
      output: null,
      errors: [{ messageId: 'inconsistentEmpty' }],
    },
    {
      name: "reports: const a = [...(x ? [1] : '')]",
      code: "const a = [...(x ? [1] : '')]",
      output: 'const a = [...(x ? [1] : [])]',
      errors: [{ messageId: 'inconsistentEmpty' }],
    },
    {
      name: "reports: const a = [...(x ? '' : [1])]",
      code: "const a = [...(x ? '' : [1])]",
      output: 'const a = [...(x ? [] : [1])]',
      errors: [{ messageId: 'inconsistentEmpty' }],
    },
    {
      name: "reports: const a = [...(x ? [] : 'abc')]",
      code: "const a = [...(x ? [] : 'abc')]",
      output: "const a = [...(x ? '' : 'abc')]",
      errors: [{ messageId: 'inconsistentEmpty' }],
    },
    {
      name: 'reports: const a = [...(x ? `` : [1])]',
      code: 'const a = [...(x ? `` : [1])]',
      output: 'const a = [...(x ? [] : [1])]',
      errors: [{ messageId: 'inconsistentEmpty' }],
    },
  ],
});
