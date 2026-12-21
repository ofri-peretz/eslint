import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, expect, it } from 'vitest';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import * as espree from 'espree';
import { declarationsInGlobalScope } from './declarations-in-global-scope';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run(
  'declarations-in-global-scope (module)',
  declarationsInGlobalScope,
  {
    valid: [
      { name: 'accepts: module var', code: 'var a = 1; function f() {}' },
      {
        name: 'accepts: import in a module',
        code: 'import x from "y"; var z;',
      },
    ],
    invalid: [],
  },
);

const scriptTester = new RuleTester({
  languageOptions: { parser: espree, ecmaVersion: 2025, sourceType: 'script' },
});

scriptTester.run(
  'declarations-in-global-scope (script)',
  declarationsInGlobalScope,
  {
    valid: [
      {
        name: 'accepts: let, const and class',
        code: 'let a = 1; const b = 2; class C {}',
        filename: 'a.js',
      },
      {
        name: 'accepts: var inside a function',
        code: '(function () { var a = 1; })();',
        filename: 'a.js',
      },
      {
        name: 'accepts: function expression',
        code: 'const f = function () {};',
        filename: 'a.js',
      },
    ],
    invalid: [
      {
        name: 'reports: script var',
        code: 'var a = 1;',
        filename: 'a.js',
        errors: 1,
      },
      {
        name: 'reports: script function',
        code: 'function f() {}',
        filename: 'a.js',
        errors: 1,
      },
      {
        name: 'reports: every var and function',
        code: 'var a, b; function f() {}',
        filename: 'a.js',
        errors: 3,
      },
    ],
  },
);

// RuleTester pins sourceType to module for TypeScript files; a script needs the Linter.
const lint = (code: string, sourceType: 'script' | 'module') =>
  new Linter().verify(
    code,
    [
      {
        files: ['**/*.ts'],
        plugins: { c: { rules: { g: declarationsInGlobalScope as never } } },
        languageOptions: { parser, sourceType },
        rules: { 'c/g': 'error' },
      },
    ],
    'a.ts',
  );

describe('declarations-in-global-scope (script)', () => {
  it.each([
    ['accepts: let, const and class', 'let a = 1; const b = 2; class C {}', 0],
    ['accepts: var inside a function', '(function () { var a = 1; })();', 0],
    ['accepts: function expression', 'const f = function () {};', 0],
    ['reports: script var', 'var a = 1;', 1],
    ['reports: script function', 'function f() {}', 1],
    ['reports: every var and function', 'var a, b; function f() {}', 3],
  ])('%s', (_name, code, count) => {
    expect(lint(code, 'script')).toHaveLength(count);
  });

  it('accepts: the same code as a module', () => {
    expect(lint('var a = 1; function f() {}', 'module')).toHaveLength(0);
  });
});
