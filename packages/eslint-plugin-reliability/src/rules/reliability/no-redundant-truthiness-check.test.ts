/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noRedundantTruthinessCheck } from './no-redundant-truthiness-check';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2024,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const truthy = [
  { messageId: 'redundantCheck' as const, data: { value: 'truthy' } },
];
const falsy = [
  { messageId: 'redundantCheck' as const, data: { value: 'falsy' } },
];

ruleTester.run('no-redundant-truthiness-check', noRedundantTruthinessCheck, {
  valid: [
    {
      name: 'a configured global has no declaration to trust',
      code: 'if (flag) { if (flag) { run(); } }',
      languageOptions: { globals: { flag: 'writable' } },
    },
    {
      name: 'the else branch of a && condition is undecided',
      code: 'function bar(x: boolean) { if (x && y) {} else { if (x) {} } }',
    },
    {
      name: 'reassigned inside the branch',
      code: 'function bar(x: boolean) { if (x) { x = bar(); if (x) {} } }',
    },
    {
      name: 'reassigned inside a loop in the branch',
      code: 'function bar(x: boolean) { if (x) { while (cond) { x = bar(); if (x) {} } } }',
    },
    {
      name: 'reassigned by a nested function',
      code: 'function bar(x: boolean) { if (x) { nested(); if (x) {} } function nested() { x = bar(); } }',
    },
    {
      name: 'reassigned inside the condition',
      code: 'function bar(x) { if (x && (x = f())) { if (x) {} } }',
    },
    {
      name: 'a value, not a condition (JSX)',
      code: 'function render(children, right) { if (children) { return (<div>{right && children}</div>); } }',
    },
    {
      name: 'a value on the right of ||',
      code: 'function bar(x) { if (x) { return foo() || x; } }',
    },
    {
      name: 'nullish left side is not a truthiness test',
      code: 'function bar(x) { if (x) { return x ?? 1; } }',
    },
    {
      name: 'a right side of ?? inside a condition',
      code: 'function bar(x, y) { if (x) { if (y ?? x) {} } }',
    },
    {
      name: 'a different variable',
      code: 'function bar(x, y) { if (x) { if (y) {} } }',
    },
    {
      name: 'a global, not declared here',
      code: 'if (x) { if (x) {} }',
    },
    {
      name: 'a member access is not tracked',
      code: 'if (a.x) { if (a.x) {} }',
    },
    {
      name: 'a property key named like the variable',
      code: 'function bar(x) { if (x) { foo({ x: 1 }); a.x; } }',
    },
    {
      name: 'a closure over a variable that is reassigned later',
      code: 'function bar(x) { if (x) { setTimeout(() => { if (x) {} }); } x = false; }',
    },
    {
      name: 'a call result in a condition',
      code: 'function bar(x) { if (x) { if (foo()) {} } }',
    },
    {
      name: 'the test of a loop is not a condition we judge',
      code: 'function bar(x) { if (x) { while (x) { x = f(); } } }',
    },
    {
      name: 'a while loop that is intentionally endless',
      code: 'while (true) { work(); }',
    },
    {
      name: 'a for loop that is intentionally endless',
      code: 'for (;;) { work(); }',
    },
    {
      name: 'a non-boolean constant test',
      code: 'if (1) {} if ("a") {}',
    },
    {
      name: 'a variable only tested once',
      code: 'function bar(x) { if (x) { work(); } }',
    },
    {
      name: 'or condition proves nothing when true',
      code: 'function bar(x, y) { if (x || y) { if (x) {} } }',
    },
    {
      name: 'and condition proves nothing when false',
      code: 'function bar(x, y) { if (!(x && y)) { if (x) {} } }',
    },
    {
      name: 'a ternary with a different variable',
      code: 'function bar(x, y) { return x ? (y ? 1 : 2) : 3; }',
    },
    {
      name: 'a ternary test is not inside a branch of itself',
      code: 'function bar(x) { return x ? 1 : 2; }',
    },
    {
      name: 'a logical right side where the left decides nothing',
      code: 'function bar(x, y) { return y && (x ? 1 : 2); }',
    },
    {
      name: 'the left side of a nullish chain decides nothing',
      code: 'function bar(x) { return (x ?? y) && x; }',
    },
  ],
  invalid: [
    {
      name: 'the literal tests',
      code: 'if (true) {}\nif (false) {}',
      errors: [
        { messageId: 'constantCondition', data: { value: 'true' } },
        { messageId: 'constantCondition', data: { value: 'false' } },
      ],
    },
    {
      name: 'both operands of an && condition decide the inner ones',
      code: 'function bar(x: boolean, z) { if (x && z) { if (y && x) {} if (y && z) {} } }',
      errors: [...truthy, ...truthy],
    },
    {
      name: 'the same test nested',
      code: 'function bar(x: boolean) { if (x) { if (x) {} } }',
      errors: truthy,
    },
    {
      name: 'writes after the branch do not matter',
      code: 'function bar(x: boolean) { x++; if (x) { if (x) {} } x = foo(); }',
      errors: truthy,
    },
    {
      name: 'a negation of a known truthy value',
      code: 'function bar(x: boolean) { if (x) { if (!x) {} } }',
      errors: truthy,
    },
    {
      name: 'a negated test makes the branch falsy',
      code: 'function bar(x: boolean) { if (!x) { foo(!x); } }',
      errors: falsy,
    },
    {
      name: 'the else branch makes it falsy',
      code: 'function bar(x: boolean) { if (x) { x = 42; } else { foo(!x); } }',
      errors: falsy,
    },
    {
      name: 'an else-if repeating the test',
      code: 'function bar(x) { if (x) { a(); } else if (x) { b(); } }',
      errors: falsy,
    },
    {
      name: 'or in the else branch',
      code: 'function bar(x: boolean) { if (x) { return foo() || x; } else { x || bar(); x || bar() || bar(); bar() || x || bar(); } }',
      errors: [...falsy, ...falsy, ...falsy],
    },
    {
      name: 'a double negation test',
      code: 'function bar(x: boolean) { if (!!x) { x && foo(); } }',
      errors: truthy,
    },
    {
      name: 'a || condition that is false',
      code: 'function bar(x, y) { if (!(x || y)) { if (x) {} if (y) {} } }',
      errors: [...falsy, ...falsy],
    },
    {
      name: 'a negated && condition in the else branch',
      code: 'function bar(x, y) { if (!(x && y)) { a(); } else { if (x) {} } }',
      errors: truthy,
    },
    {
      name: 'JSX repeating the test of its guard',
      code: 'function render(children, right) { if (right) { return (<div>{right && children}</div>); } }',
      errors: truthy,
    },
    {
      name: 'a ternary branch',
      code: 'function bar(x) { return x ? (x ? 1 : 2) : 3; }',
      errors: truthy,
    },
    {
      name: 'a ternary alternate',
      code: 'function bar(x) { return x ? 1 : (x ? 2 : 3); }',
      errors: falsy,
    },
    {
      name: 'the right side of &&',
      code: 'function bar(x) { return x && (x ? 1 : 2); }',
      errors: truthy,
    },
    {
      name: 'the right side of ||',
      code: 'function bar(x) { return x || (x ? 1 : 2); }',
      errors: falsy,
    },
    {
      name: 'a stable const seen through a closure',
      code: 'function bar() { const x = get(); if (x) { run(() => { if (x) {} }); } }',
      errors: truthy,
    },
    {
      name: 'a parameter seen through a closure',
      code: 'function bar(x) { if (x) { run(function () { if (!x) {} }); } }',
      errors: truthy,
    },
    {
      name: 'a closure with a reassigned variable stops the search',
      code: 'function bar(x) { if (x) { run(() => { if (x) {} }); } x = 1; if (x) { if (x) {} } }',
      errors: truthy,
    },
    {
      name: 'a variable reassigned in another place of the same function',
      code: 'function bar(x) { let y = 1; y = 2; if (y) { if (y) {} } }',
      errors: truthy,
    },
    {
      name: 'a var from an outer function that is never reassigned',
      code: 'const flag = get(); function bar() { if (flag) { if (flag) {} } }',
      errors: truthy,
    },
  ],
});
