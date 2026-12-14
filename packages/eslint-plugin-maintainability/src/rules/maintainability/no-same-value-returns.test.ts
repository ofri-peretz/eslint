/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSameValueReturns } from '../../rules/maintainability/no-same-value-returns';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-same-value-returns', noSameValueReturns, {
  valid: [
    {
      name: 'a parameter handed back by a pipeline step is the caller contract',
      code: 'const step = (opts) => (formbag) => {\n  if (!opts.on) {\n    return formbag;\n  }\n  run(opts);\n  return formbag;\n};',
    },
    {
      name: 'a local rewritten inside a loop carries a different value per pass',
      code: 'async function poll(poller) {\n  let latest;\n  do {\n    const { value, done } = await poller.next();\n    latest = value;\n    if (done) return latest;\n  } while (more());\n  return latest;\n}',
    },
    {
      name: 'a single return',
      code: 'function f() { return 1; }',
    },
    {
      name: 'different values',
      code: 'function f(p) { if (p) { return 10; } return 11; }',
    },
    {
      name: 'a function that can fall off its end',
      code: 'function f(p) { if (p) { return 2; } else if (!p) { return 2; } }',
    },
    {
      name: 'a bare return is a different value',
      code: 'function f(p) { if (p) { return; } return 1; }',
    },
    {
      name: 'an uncaught throw is another outcome',
      code: 'function f(a, b) { if (a) { throw 1; } if (b) { return 42; } return 42; }',
    },
    {
      name: 'an arrow with an expression body',
      code: 'const f = (p) => (p ? 1 : 1);',
    },
    {
      name: 'a local changed between the returns',
      code: 'function f(a) { const c = {}; if (a) { return c; } c.x = 1; return c; }',
    },
    {
      name: 'a local passed to a call between the returns',
      code: 'function f(a) { const c = {}; if (a) { return c; } use(c); return c; }',
    },
    {
      name: 'a local reassigned between the returns',
      code: 'function f(a) { let c = 1; if (a) { return c; } c = 2; return c; }',
    },
    {
      name: 'an outer variable another function may change',
      code: 'let c = 1; function f(a) { if (a) { return c; } return c; }',
    },
    {
      name: 'every early return does work first',
      code: 'function f(a, b) { if (a) { log(); return true; } if (b) { log(); return true; } run(); return true; }',
    },
    {
      name: 'a branch that only does work beside returning a local',
      code: 'function f(s, cb) { const d = s.d; if (s.e) { return d; } if (s.a) { cb(s.a); } return d; }',
    },
    {
      name: 'a generator',
      code: 'function* g(a) { if (a) { return 1; } return 1; }',
    },
    {
      name: 'a nested function does not add returns to the outer one',
      code: 'function f(a) { const g = () => { return 2; }; if (a) { return 1; } return 3; }',
    },
    {
      name: 'a top-level throw belongs to no function',
      code: 'throw new Error("x");',
    },
    {
      name: 'negative zero differs from zero',
      code: 'function f(a) { if (a) { return -0; } return 0; }',
    },
    {
      name: 'a regex literal is not a constant',
      code: 'function f(a) { if (a) { return /x/; } return /x/; }',
    },
    {
      name: 'a template with an expression is not a constant',
      code: 'function f(a) { if (a) { return `${a}`; } return `${a}`; }',
    },
    {
      name: 'an operator that is not folded',
      code: 'function f(a) { if (a) { return delete a.x; } return delete a.x; }',
    },
    {
      name: 'an undeclared identifier',
      code: 'function f(a) { if (a) { return missing; } return missing; }',
    },
    {
      name: 'a mix of constant and identifier',
      code: 'function f(a) { const c = 1; if (a) { return c; } return 1; }',
    },
    {
      name: 'different identifiers',
      code: 'function f(a, b) { if (a) { return a; } return b; }',
    },
    {
      name: 'a try with a finally that returns',
      code: 'function f(a) { try { if (a) { return 1; } } finally { return 2; } }',
    },
    {
      name: 'a switch without a default can fall through to the end',
      code: 'function f(a) { switch (a) { case 1: return 1; case 2: return 1; } }',
    },
    {
      name: 'a loop makes the end reachable',
      code: 'function f(a) { while (a) { if (a) { return 1; } return 1; } }',
    },
    {
      name: 'a pure body whose returns all follow work',
      code: 'function f(a) { if (a) { run(); return 1; } return 1; }',
    },
  ],
  invalid: [
    {
      name: 'the same number twice',
      code: 'function f(a) { if (a) { return 42; } return 42; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'the same string three times',
      code: 'function f(a) { if (a == 1) { return "foo"; } else if (a > 10) { return "foo"; } return "foo"; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'an arrow function with a block body',
      code: 'const f = (p) => { if (p) { return "foo"; } return "foo"; };',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'a local constant returned twice',
      code: 'function f(a) { const c = "foo"; if (a) { return c; } return c; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'a parameter changed before the first return',
      code: 'function f(n) { n -= 1; if (n <= 0) { return n; } const x = g(); return n; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'a caught throw does not count',
      code: 'function f(a) { try { throw 1; } catch (e) {} if (a) { return 42; } return 42; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'a nested function with the same problem is reported on its own',
      code: 'function f() { const g = (p) => { if (p) { return null; } return null; }; return g; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'constants that fold to the same value',
      code: 'const f = (p) => { if (p) { return !1; } return false; }; const g = (p) => { if (p) { return 2; } return +2; };',
      errors: [
        { messageId: 'sameValueReturns' },
        { messageId: 'sameValueReturns' },
      ],
    },
    {
      name: 'a pure guard return beside a branch that works and returns',
      code: 'function f(a, g) { if (a < 0) { return false; } if (a > 10) { g(a); return false; } return false; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'a switch whose default returns on its own',
      code: 'function f(s, a) { switch (a) { case 1: run(); return s; default: return s; } }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'a literal guard is not exempt by a side-effect branch',
      code: 'function f(a, g) { if (a < 0) { return false; } if (a > 10) { g(a); } return false; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'folded unary operators',
      code: 'const f = (p) => { if (p) { return -1; } return -1; }; const g = (p) => { if (p) { return ~4; } return -5; }; const h = (p) => { if (p) { return "boolean"; } return typeof false; }; const k = (p) => { if (p) { return void 0; } return void 1; };',
      errors: [
        { messageId: 'sameValueReturns' },
        { messageId: 'sameValueReturns' },
        { messageId: 'sameValueReturns' },
        { messageId: 'sameValueReturns' },
      ],
    },
    {
      name: 'a template without expressions',
      code: 'function f(a) { if (a) { return `x`; } return "x"; }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'a try whose handler and block both return',
      code: 'function f(a) { try { if (a) { return 1; } return 1; } catch (e) { return 1; } }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
    {
      name: 'a switch with a default that returns',
      code: 'function f(a) { switch (a) { case 1: return 1; case 2: case 3: return 1; default: return 1; } }',
      errors: [{ messageId: 'sameValueReturns' }],
    },
  ],
});
