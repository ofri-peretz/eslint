/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noDeadStore } from './no-dead-store';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const dead = (name: string) => ({
  messageId: 'deadStore' as const,
  data: { name },
});

ruleTester.run('no-dead-store', noDeadStore, {
  valid: [
    {
      name: 'silent: undefined is a placeholder',
      code: 'function h() { let a = undefined; a = f(); return a; }',
    },
    {
      name: 'silent: a negative number is a placeholder',
      code: 'function h() { let a = -1; a = f(); return a; }',
    },
    {
      name: 'silent: an empty object is a placeholder',
      code: 'function h() { let a = {}; a = f(); return a; }',
    },
    {
      name: 'silent: a member write is not a variable',
      code: 'function h(o) { o.x = f(); }',
    },
    {
      name: 'silent: a hole in an array pattern',
      code: 'function h() { const [, b] = f(); return b; }',
    },
    {
      name: 'silent: a finally write read on one way out',
      code: 'function h() { let a; try { g(); } finally { a = f(); } return a; }',
    },
    {
      name: 'allows an overwritten binding at module level',
      code: 'let a = f(); a = g();',
    },
    {
      name: 'allows a binding that is returned',
      code: 'function h() { let a = f(); return a; }',
    },
    {
      name: 'allows zero as a placeholder initial value',
      code: 'function h() { let a = 0; a = f(); return a; }',
    },
    {
      name: 'allows an empty array as a placeholder initial value',
      code: 'function h() { let a = []; a = f(); return a; }',
    },
    {
      name: 'allows a value that survives when the condition skips the second write',
      code: 'function h() { let a = f(); if (x) a = g(); return a; }',
    },
    {
      name: 'allows a value read in a loop before being replaced',
      code: 'function h() { let a = f(); while (x) { use(a); a = g(); } }',
    },
    {
      name: 'allows a value read by the expression that replaces it',
      code: 'function h() { let a = f(); a = a + 1; return a; }',
    },
    {
      name: 'allows both values of a destructured swap',
      code: 'function h() { let a = f(), b = g(); [a, b] = [b, a]; return a + b; }',
    },
    {
      name: 'allows a value captured by a returned closure',
      code: 'function h() { let a = f(); return () => a; }',
    },
    {
      name: 'allows a write in a try block that the handler path may observe',
      code: 'function h() { let a; try { a = f(); a = g(); } catch (e) {} return a; }',
    },
    {
      name: 'allows a value read in a finally block',
      code: 'function h() { let a = f(); try { g(); } finally { use(a); } }',
    },
    {
      name: 'allows an unread binding prefixed with an underscore',
      code: 'function h() { const _a = f(); }',
    },
    {
      name: 'allows a trailing null write that releases a used value',
      code: 'function h() { let a = f(); use(a); a = null; }',
    },
    {
      name: 'allows a property pulled out to omit it from a rest object',
      code: 'function h() { const { a, ...rest } = o; return rest; }',
    },
    {
      name: 'allows a postfix increment whose old value is returned',
      code: 'function h() { let n = f(); return n++; }',
    },
    {
      name: 'allows a parameter write observed through arguments',
      code: 'function h(a) { a = f(); return arguments[0]; }',
    },
    {
      name: 'allows an unread write in a scope that calls eval',
      code: 'function h() { let a = f(); eval(code); }',
    },
    {
      name: 'allows a binding used as a JSX element name',
      code: 'function h() { const C = f(); return <C />; }',
      filename: 'a.tsx',
    },
  ],
  invalid: [
    {
      name: 'reports: a negated variable is not a placeholder',
      code: 'function h() { let a = -x; a = f(); return a; }',
      errors: [dead('a')],
    },
    {
      name: 'reports: a filled array is not a placeholder',
      code: 'function h() { let a = [1]; a = f(); return a; }',
      errors: [dead('a')],
    },
    {
      name: 'reports: a filled object is not a placeholder',
      code: 'function h() { let a = { x: 1 }; a = f(); return a; }',
      errors: [dead('a')],
    },
    {
      name: 'reports: an unread object pattern binding',
      code: 'function h() { const { a, b } = f(); return b; }',
      errors: [dead('a')],
    },
    {
      name: 'reports: a JSX member property is not a use',
      code: 'function h() { let a = f(); return <A.a />; }',
      errors: [dead('a')],
      filename: 'a.tsx',
    },
    {
      name: 'reports a first value overwritten by null before any read',
      // The first value is overwritten unread; only the `null` write is exempt.
      code: 'function h() { let a = f(); a = null; }',
      errors: [dead('a')],
    },
    {
      name: 'reports a constant that is never read',
      code: 'function h() { const a = f(); }',
      errors: [dead('a')],
    },
    {
      name: 'reports a first value overwritten before any read',
      code: 'function h() { let a = f(); a = g(); return a; }',
      errors: [dead('a')],
    },
    {
      name: 'reports a last write after the only read',
      code: 'function h() { let a = f(); use(a); a = g(); }',
      errors: [dead('a')],
    },
    {
      name: 'reports an assignment replaced before any read',
      code: 'function h() { let a; a = f(); a = g(); return a; }',
      errors: [dead('a')],
    },
    {
      name: 'reports a parameter assignment that nothing reads',
      code: 'function h(a) { a = f(); }',
      errors: [dead('a')],
    },
    {
      name: 'reports an increment whose result nothing reads',
      code: 'function h() { let n = f(); use(n); n++; }',
      errors: [dead('n')],
    },
    {
      name: 'reports an initial value replaced on both branches',
      code: 'function h() { let a = f(); if (x) { a = g(); } else { a = i(); } return a; }',
      errors: [dead('a')],
    },
    {
      name: 'reports an unread array pattern binding',
      code: 'function h() { const [a, b] = f(); return b; }',
      errors: [dead('a')],
    },
    {
      name: 'reports a value only a closure overwrites and nothing reads',
      code: 'function h() { var a = f(); run(function () { a = z; }); }',
      errors: [dead('a'), dead('a')],
    },
    {
      name: 'reports a value whose name is only a JSX attribute',
      code: 'function h() { let attr = f(); return <C attr={v} />; }',
      filename: 'a.tsx',
      errors: [dead('attr')],
    },
  ],
});
