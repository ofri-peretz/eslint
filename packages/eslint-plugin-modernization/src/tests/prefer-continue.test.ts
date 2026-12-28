import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferContinue } from '../rules/prefer-continue';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2025,
    sourceType: 'module',
  },
});

ruleTester.run('prefer-continue', preferContinue, {
  valid: [
    {
      name: 'already continues',
      code: 'for (const x of xs) { if (!x.ok) continue; a(x); b(x); }',
    },
    {
      name: 'one statement body',
      code: 'for (const x of xs) { if (x.ok) { a(x); } }',
    },
    {
      name: 'has else',
      code: 'for (const x of xs) { if (x.ok) { a(x); b(x); } else { c(x); } }',
    },
    {
      name: 'if is not last',
      code: 'for (const x of xs) { if (x.ok) { a(x); b(x); } log(x); }',
    },
    {
      name: 'ends with a break',
      code: 'for (const x of xs) { if (x.ok) { a(x); break; } }',
    },
    {
      name: 'ends with a return',
      code: 'function f() { for (const x of xs) { if (x.ok) { a(x); return x; } } }',
    },
    { name: 'not a loop', code: 'function f() { if (a) { b(); c(); } }' },
    {
      name: 'braceless loop body',
      code: 'for (const x of xs) if (x.ok) { a(x); b(x); }',
    },
    {
      name: 'statements under the option limit',
      code: 'for (const x of xs) { if (x.ok) { a(x); b(x); } }',
      options: [{ maximumStatements: 2 }],
    },
    {
      name: 'guard with a short body by default',
      code: 'for (const x of xs) { if (!x) continue; a(x); }',
    },
    {
      name: 'guard chain',
      code: 'for (const x of xs) { if (!x) continue; if (!y) continue; a(x); }',
      options: [{ checkShortBodies: true }],
    },
    {
      name: 'long remainder after a guard',
      code: 'for (const x of xs) { if (!x) continue; a(x); b(x); }',
      options: [{ checkShortBodies: true }],
    },
    {
      name: 'consequent ends in an exit before an empty statement',
      code: 'for (const x of xs) { if (x.ok) { a(x); break;; } }',
    },
  ],
  invalid: [
    {
      name: 'for of',
      code: 'for (const x of xs) { setup(x); if (x.ok) { a(x); b(x); } }',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'while',
      code: 'while (more()) { if (ready()) { a(); b(); } }',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'for in',
      code: 'for (const k in o) { if (o[k]) { a(k); b(k); } }',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'classic for',
      code: 'for (let i = 0; i < n; i++) { if (ok(i)) { a(i); b(i); c(i); } }',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'do while',
      code: 'do { if (ok()) { a(); b(); } } while (more());',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'option lowers the limit',
      code: 'for (const x of xs) { if (x.ok) { a(x); } }',
      options: [{ maximumStatements: 0 }],
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'option raises the limit',
      code: 'for (const x of xs) { if (x.ok) { a(x); b(x); c(x); } }',
      options: [{ maximumStatements: 2 }],
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'block over several lines is rewritten',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    a(x);\n    b(x);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (!x.ok) {\n    continue;\n  }\n\n  a(x);\n  b(x);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'equality is flipped',
      code: 'while (m()) {\n  if (a === b) {\n    c();\n    d();\n  }\n}',
      output:
        'while (m()) {\n  if (a !== b) {\n    continue;\n  }\n\n  c();\n  d();\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'braceless consequent counts as one',
      code: 'for (const x of xs) { if (x.ok) a(x); }',
      options: [{ maximumStatements: 0 }],
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'short body after a guard',
      code: 'for (const x of xs) { if (!x.ok) continue; a(x); }',
      options: [{ checkShortBodies: true }],
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
  ],
});

ruleTester.run('prefer-continue (branches)', preferContinue, {
  valid: [
    {
      name: 'short bodies without any guard',
      code: 'for (const x of xs) { a(x); }',
      options: [{ checkShortBodies: true }],
    },
    {
      name: 'a guard with else that is not last',
      code: 'for (const x of xs) { if (!x) continue; else a(x); b(x); }',
      options: [{ checkShortBodies: true }],
    },
  ],
  invalid: [
    {
      name: 'a braced guard before a short body',
      code: 'for (const x of xs) { if (!x) { continue; } a(x); }',
      output: null,
      options: [{ checkShortBodies: true }],
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a let the test does not use',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    let y = x.v;\n    a(y);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (!x.ok) {\n    continue;\n  }\n\n  let y = x.v;\n  a(y);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'negation is removed',
      code: 'for (const x of xs) {\n  if (!x.ok) {\n    a(x);\n    b(x);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (x.ok) {\n    continue;\n  }\n\n  a(x);\n  b(x);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a comparison without a flip is wrapped',
      code: 'for (const x of xs) {\n  if (x < 1) {\n    a(x);\n    b(x);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (!(x < 1)) {\n    continue;\n  }\n\n  a(x);\n  b(x);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a logical test is wrapped',
      code: 'for (const x of xs) {\n  if (x && y) {\n    a(x);\n    b(x);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (!(x && y)) {\n    continue;\n  }\n\n  a(x);\n  b(x);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a call is negated directly',
      code: 'for (const x of xs) {\n  if (ok(x)) {\n    a(x);\n    b(x);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (!ok(x)) {\n    continue;\n  }\n\n  a(x);\n  b(x);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a comment inside the block moves with it',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    // first\n    a(x);\n    b(x);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (!x.ok) {\n    continue;\n  }\n\n  // first\n  a(x);\n  b(x);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a blank line stays blank',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    a(x);\n\n    b(x);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (!x.ok) {\n    continue;\n  }\n\n  a(x);\n\n  b(x);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a const the test does not use',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    const y = x.v;\n    a(y);\n  }\n}',
      output:
        'for (const x of xs) {\n  if (!x.ok) {\n    continue;\n  }\n\n  const y = x.v;\n  a(y);\n}',
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a const the test uses',
      code: 'for (const x of xs) {\n  if (y) {\n    const y = x.v;\n    a(y);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a const next to eval in the test',
      code: 'for (const x of xs) {\n  if (eval(s)) {\n    const y = x.v;\n    a(y);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a const beside another loop statement',
      code: 'for (const x of xs) {\n  setup();\n  if (x.ok) {\n    const y = x.v;\n    a(y);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a destructuring declaration',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    const { y } = x;\n    a(y);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a function declaration',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    function g() {}\n    g(x);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a comment in the test',
      code: 'for (const x of xs) {\n  if (x.ok /* why */) {\n    a(x);\n    b(x);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a comment after the if',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    a(x);\n    b(x);\n  } // done\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a multiline template',
      code: 'for (const x of xs) {\n  if (x.ok) {\n    a(`1\n    2`);\n    b(x);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'an if that shares its line',
      code: 'for (const x of xs) { setup(); if (x.ok) {\n    a(x);\n    b(x);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a body that is not indented',
      code: 'for (const x of xs) {\n  if (x.ok) {\na(x);\nb(x);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a body indented like the if',
      code: 'for (const x of xs) {\n  if (x.ok) {\n  a(x);\n  b(x);\n  }\n}',
      output: null,
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a braceless guard before a short body',
      code: 'for (const x of xs) { if (!x) continue; a(x); }',
      output: null,
      options: [{ checkShortBodies: true }],
      errors: [{ messageId: 'preferContinue' }],
    },
    {
      name: 'a guard with else',
      code: 'for (const x of xs) { if (!x) continue; else a(x); }',
      output: null,
      options: [{ checkShortBodies: true }],
      errors: [{ messageId: 'preferContinue' }],
    },
  ],
});
