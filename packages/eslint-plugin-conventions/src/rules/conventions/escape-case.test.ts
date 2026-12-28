import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { escapeCase } from './escape-case';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('escape-case', escapeCase, {
  valid: [
    {
      name: 'accepts: uppercase values',
      code: "'\\xAF \\uABCD \\u{1F600}';",
    },
    {
      name: 'accepts: escaped backslash',
      code: "'\\\\xaf';",
    },
    {
      name: 'accepts: no control escape in a string',
      code: "'\\cj';",
    },
    {
      name: 'accepts: no control escape in a template',
      code: '`\\cj`;',
    },
    {
      name: 'accepts: tagged template',
      code: 'String.raw`\\xaf`;',
    },
    {
      name: 'accepts: brace form without the u flag',
      code: '/\\u{abc}/;',
    },
    {
      name: 'accepts: JSX attribute',
      code: '<a title="\\xaf" />;',
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    },
    {
      name: 'accepts: number literal',
      code: 'const a = 0xaf;',
    },
    {
      name: 'accepts: lowercase when required',
      code: "'\\xaf';",
      options: ['lowercase'],
    },
  ],
  invalid: [
    {
      name: 'reports: hex escape',
      code: "'\\xaf';",
      output: "'\\xAF';",
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: unicode escape',
      code: "'\\uabcd';",
      output: "'\\uABCD';",
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: code point escape',
      code: "'\\u{1f600}';",
      output: "'\\u{1F600}';",
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: after an escaped backslash',
      code: "'\\\\\\xaf';",
      output: "'\\\\\\xAF';",
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: control escape in a regex',
      code: '/\\cj/;',
      output: '/\\cJ/;',
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: brace form with the u flag',
      code: '/\\u{abc}/u;',
      output: '/\\u{ABC}/u;',
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: brace form with the v flag',
      code: '/[\\u{abc}]/v;',
      output: '/[\\u{ABC}]/v;',
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: hex escape in a regex',
      code: '/\\xaf/;',
      output: '/\\xAF/;',
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: template chunk',
      code: '`a${b}\\xaf`;',
      output: '`a${b}\\xAF`;',
      errors: [{ messageId: 'escapeCase' }],
    },
    {
      name: 'reports: uppercase when lowercase is required',
      code: "'\\xAF';",
      options: ['lowercase'],
      output: "'\\xaf';",
      errors: [{ messageId: 'escapeCase' }],
    },
  ],
});
