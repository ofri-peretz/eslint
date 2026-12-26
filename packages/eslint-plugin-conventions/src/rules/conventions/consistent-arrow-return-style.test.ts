import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentArrowReturnStyle } from './consistent-arrow-return-style';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2025,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const explicit = [{ messageId: 'explicit' as const }];
const implicit = [{ messageId: 'implicit' as const }];

ruleTester.run('consistent-arrow-return-style', consistentArrowReturnStyle, {
  valid: [
    { name: 'accepts: one-line concise', code: 'const f = () => a + b;' },
    { name: 'accepts: array body', code: 'const f = () => [\n  a,\n];' },
    {
      name: 'accepts: curried arrow',
      code: 'const f = (a) => (b) => {\n  go(a, b);\n};',
    },
    {
      name: 'accepts: function body',
      code: 'const f = () => function () {\n};',
    },
    {
      name: 'accepts: JSX element',
      code: 'const f = () => (\n  <a>\n  </a>\n);',
    },
    {
      name: 'accepts: JSX fragment',
      code: 'const f = () => (\n  <>\n  </>\n);',
    },
    { name: 'accepts: object body', code: 'const f = () => ({\n  a,\n});' },
    { name: 'accepts: template body', code: 'const f = () => `\n`;' },
    {
      name: 'accepts: multiline return in a block',
      code: 'const f = () => {\n  return a\n    .b();\n};',
    },
    {
      name: 'accepts: two statements',
      code: 'const f = () => { go(); return a; };',
    },
    { name: 'accepts: bare return', code: 'const f = () => { return; };' },
    { name: 'accepts: not a return', code: 'const f = () => { go(); };' },
    { name: 'accepts: empty block', code: 'const f = () => {};' },
    {
      name: 'accepts: commented block',
      code: 'const f = () => {\n  // why\n  return a;\n};',
    },
    {
      name: 'accepts: multiline ignored',
      code: 'const f = () => a\n  .b();',
      options: [{ multiline: 'ignore' }],
    },
    {
      name: 'accepts: single line ignored',
      code: 'const f = () => { return a; };',
      options: [{ singleLine: 'ignore' }],
    },
  ],
  invalid: [
    {
      name: 'reports: multiline chain',
      code: 'const f = () => a\n  .b();',
      errors: explicit,
    },
    {
      name: 'reports: parenthesized multiline',
      code: 'const f = () => (\n  a && b\n);',
      errors: explicit,
    },
    {
      name: 'reports: one-line return',
      code: 'const f = () => {\n  return a;\n};',
      errors: implicit,
    },
  ],
});
