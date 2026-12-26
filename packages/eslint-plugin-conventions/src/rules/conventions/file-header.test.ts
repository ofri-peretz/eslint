import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { fileHeader } from './file-header';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('file-header', fileHeader, {
  valid: [
    { name: 'accepts: no format configured', code: 'const a = 1;' },
    {
      name: 'accepts: the exact header',
      code: '// (c) ACME\nconst a = 1;',
      options: [{ headerFormat: '(c) ACME' }],
    },
    {
      name: 'accepts: a regular expression header after a shebang',
      code: '#!/usr/bin/env node\n// (c) 2026 ACME\nrun();',
      options: [{ headerFormat: '\\(c\\) \\d{4}', isRegularExpression: true }],
    },
    {
      name: 'accepts: a file that is only the header',
      code: '/* (c) ACME */',
      options: [{ headerFormat: '(c) ACME' }],
    },
  ],
  invalid: [
    {
      name: 'reports: no comment at all',
      code: 'const a = 1;',
      options: [{ headerFormat: 'x' }],
      errors: [{ messageId: 'missing' }],
    },
    {
      name: 'reports: a comment below the first statement is not a header',
      code: 'const a = 1; // x',
      options: [{ headerFormat: 'x' }],
      errors: [{ messageId: 'missing' }],
    },
    {
      name: 'reports: a different header',
      code: '// other\nconst a = 1;',
      options: [{ headerFormat: 'x' }],
      errors: [{ messageId: 'mismatch' }],
    },
    {
      name: 'reports: a header the expression misses',
      code: '// other\nconst a = 1;',
      options: [{ headerFormat: '^x', isRegularExpression: true }],
      errors: [{ messageId: 'mismatch' }],
    },
  ],
});
