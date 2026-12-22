/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noLoopCounterReassignment } from './no-loop-counter-reassignment';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-loop-counter-reassignment', noLoopCounterReassignment, {
  valid: [
    {
      name: 'skip ahead to a scan result computed in the body',
      code: 'for (let i = 0; i < s.length; i++) { const end = scan(s, i); tokens.push(s.slice(i, end)); i = end; }',
    },
    {
      name: 'another variable',
      code: 'for (let i = 0; i < 3; i++) { let j = 0; j = 2; }',
    },
    { name: 'for-of variable', code: 'for (let x of xs) { x = 1; }' },
    { name: 'for-in variable', code: 'for (const k in o) { k2 = k; }' },
    {
      name: 'step ahead with ++',
      code: 'for (let i = 0; i < n; i++) { if (a[i]) i++; }',
    },
    {
      name: 'step ahead with +=',
      code: 'for (let i = 0; i < n; i++) { i += 2; }',
    },
    {
      name: 'splice compensation',
      code: 'for (let i = 0; i < a.length; i++) { if (f(a[i])) { a.splice(i, 1); i = i - 1; } }',
    },
    {
      name: 'splice result kept',
      code: 'for (let i = 0; i < a.length; i++) { if (f(a[i])) { const r = a.splice(i, 1); g(r); i = i - 1; } }',
    },
    {
      name: 'after the loop',
      code: 'let i; for (i = 0; i < 3; i++) {} i = 0;',
    },
    {
      name: 'inside a nested function',
      code: 'for (let i = 0; i < 3; i++) { fns.push(() => { i = 5; }); }',
    },
    {
      name: 'init-only variable',
      code: 'for (let i = 0, len = a.length; i < len; i++) { len = 2; }',
    },
    {
      name: 'update calls a function',
      code: 'for (let i = 0; i < 3; step()) { i = 2; }',
    },
    {
      name: 'member update',
      code: 'for (let i = 0; i < 3; o.i++) { i2 = 2; }',
    },
    {
      name: 'no update clause',
      code: 'for (let i = 0; i < 3;) { for (let j = 0; j < 3;) {} }',
    },
    {
      name: 'inner loop declares its own counter of the same name',
      code: 'for (let i = 0; i < a.length; i++) { for (let i = 0; i < b.length; i++) {} }',
    },
    {
      name: 'assignment to a block variable shadowing the counter',
      code: 'for (let i = 0; i < 3; i++) { let i = 0; i = 2; }',
    },
  ],
  invalid: [
    {
      name: 'inner loop reuses the outer counter',
      code: 'for (let i = 0; i < a.length; i++) { for (i = 0; i < b.length; i++) {} }',
      errors: [
        { messageId: 'counterReassigned' },
        { messageId: 'counterReassigned' },
      ],
    },
    {
      name: 'var redeclared by the inner loop is the same variable',
      code: 'for (var i = 0; i < a.length; i++) { for (var i = 0; i < b.length; i++) {} }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'shadowing inner loop assigning its own counter reports once',
      code: 'for (let i = 0; i < 9; i++) { for (let i = 0; i < 3; i++) { i = 9; } }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'undeclared counter',
      code: 'for (i = 0; i < 9; i++) { i = 0; }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'assigned in the body',
      code: 'for (let i = 0; i < n; i++) { if (!a[i]) i = n; }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'assigned from an update call',
      code: 'for (let x = first(); x; x = next()) { x = null; }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'inner update steps the outer counter',
      code: 'for (let i = 0; i < 10; i++) { for (let j = 0; j < 5; j++, i++) {} }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'assigned inside a nested loop',
      code: 'for (let i = 0; i < 9; i++) { for (let j = 0; j < 3; j++) { i = j; } }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'splice only in a branch above',
      code: 'for (let i = 0; i < a.length; i++) { if (f(a[i])) { a.splice(i, 1); } i = i - 1; }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'assignment in the update',
      code: 'for (let i = 0; i < 9; i = i + 2) { i = 0; }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'inner update assigns the outer counter once',
      code: 'for (let i = 0; i < 9; i++) { for (let j = 0; j < 3; j++, i = 0) {} }',
      errors: [{ messageId: 'counterReassigned' }],
    },
    {
      name: 'inner update assigns alone',
      code: 'for (let i = 0; i < 9; i++) { for (let j = 0; j < 3; i = j) {} }',
      errors: [{ messageId: 'counterReassigned' }],
    },
  ],
});
