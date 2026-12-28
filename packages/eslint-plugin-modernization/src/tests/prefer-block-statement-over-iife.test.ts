import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferBlockStatementOverIife } from '../rules/prefer-block-statement-over-iife';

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

ruleTester.run(
  'prefer-block-statement-over-iife',
  preferBlockStatementOverIife,
  {
    valid: [
      { name: 'block already', code: '{ const x = 1; log(x); }' },
      { name: 'a return statement', code: '(function () { return 1; })();' },
      {
        name: 'a var declaration',
        code: '(function () { var x = 1; log(x); })();',
      },
      { name: 'async iife', code: '(async () => { await run(); })();' },
      { name: 'generator iife', code: '(function* () { yield 1; })();' },
      { name: 'with arguments', code: '(function (a) { use(a); })(1);' },
      {
        name: 'with parameters but no arguments',
        code: '(function (a) { use(a); })();',
      },
      {
        name: 'this in a function expression',
        code: '(function () { log(this); })();',
      },
      {
        name: 'arguments in a function expression',
        code: '(function () { log(arguments); })();',
      },
      {
        name: 'new.target in a function expression',
        code: '(function () { log(new.target); })();',
      },
      {
        name: 'this in a nested arrow',
        code: '(function () { const f = () => this; f(); })();',
      },
      { name: 'direct eval inside', code: '(() => { eval("1"); })();' },
      {
        name: 'use strict directive',
        code: '(function () { "use strict"; log(1); })();',
      },
      { name: 'expression bodied arrow', code: '(() => log(1))();' },
      {
        name: 'named function expression',
        code: '(function named() { log(named); })();',
      },
      { name: 'optional call', code: '(() => { log(1); })?.();' },
      { name: 'result is used', code: 'const v = (() => { log(1); })();' },
      {
        name: 'return inside nested function is fine but var in nested is too: still a var at top',
        code: '(() => { var a = 1; })();',
      },
      { name: 'call of a stored function', code: 'run();' },
      { name: 'negated IIFE', code: '!function () { }();' },
    ],
    invalid: [
      {
        name: 'arrow iife',
        code: '(() => { const x = 1; log(x); })();',
        output: '{ const x = 1; log(x); }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'function expression iife',
        code: '(function () { let t = make(); use(t); })();',
        output: '{ let t = make(); use(t); }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'arrow iife using this is fine',
        code: '(() => { this.a = 1; })();',
        output: '{ this.a = 1; }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'empty body',
        code: '(() => {})();',
        output: '{}',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'return in a nested function is allowed',
        code: '(() => { const f = () => { return 1; }; f(); })();',
        output: '{ const f = () => { return 1; }; f(); }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'var in a nested function is allowed',
        code: '(() => { const f = function () { var a = 1; return a; }; f(); })();',
        output: '{ const f = function () { var a = 1; return a; }; f(); }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'class declaration is block scoped',
        code: '(() => { class A {} new A(); })();',
        output: '{ class A {} new A(); }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'comment outside the body blocks the fix',
        code: '(/* why */ () => { log(1); })();',
        output: null,
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'inside a function',
        code: 'function f() { (() => { const x = 1; log(x); })(); }',
        output: 'function f() { { const x = 1; log(x); } }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'function declaration in a module',
        code: '(function () { function f() {} f(); })();',
        output: '{ function f() {} f(); }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'indirect eval',
        code: '(() => { eval?.("1"); })();',
        output: '{ eval?.("1"); }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'eval inside a nested function',
        code: '(() => { const f = () => eval("1"); f(); })();',
        output: '{ const f = () => eval("1"); f(); }',
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'this of a nested function',
        code: '(function () { const f = function () { return this; }; f(); })();',
        output: '{ const f = function () { return this; }; f(); }',
        errors: [{ messageId: 'preferBlock' }],
      },
    ],
  },
);

ruleTester.run(
  'prefer-block-statement-over-iife (branches)',
  preferBlockStatementOverIife,
  {
    valid: [
      {
        name: 'a function declaration in a sloppy script',
        code: '(function () { function g() {} g(); })();',
        languageOptions: {
          sourceType: 'script',
          parserOptions: { sourceType: 'script' },
        },
      },
    ],
    invalid: [
      {
        name: 'a script without declarations',
        code: '(function () { log(1); })();',
        output: '{ log(1); }',
        languageOptions: {
          sourceType: 'script',
          parserOptions: { sourceType: 'script' },
        },
        errors: [{ messageId: 'preferBlock' }],
      },
      {
        name: 'a comment after the body',
        code: '(() => { log(1); } /* why */)();',
        output: null,
        errors: [{ messageId: 'preferBlock' }],
      },
    ],
  },
);
