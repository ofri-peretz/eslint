/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessLengthCheck } from '../../rules/maintainability/no-useless-length-check';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-length-check', noUselessLengthCheck, {
  valid: [
    {
      name: 'an unknown receiver may be a string or a user class',
      code: 'function f(a) { return a.length > 0 && a.some(x => x); }',
    },
    {
      name: 'a parameter typed as string',
      code: 'function f(a: string) { return a.length > 0 && a.some(x => x); }',
    },
    {
      name: 'a parameter typed with a non-array reference',
      code: 'function f(a: Foo) { return a.length > 0 && a.some(x => x); }',
    },
    {
      name: 'a parameter typed with a member reference',
      code: 'function f(a: ns.Array) { return a.length > 0 && a.some(x => x); }',
    },
    {
      name: 'a readonly operator on a non-array type',
      code: 'function f(a: readonly [number]) { return a.length > 0 && a.some(x => x); }',
    },
    {
      name: 'a type operator that is not readonly',
      code: 'function f(a: keyof Foo) { return a.length > 0 && a.some(x => x); }',
    },
    {
      name: 'a let binding can be reassigned',
      code: 'let a = []; a.length > 0 && a.some(x => x);',
    },
    {
      name: 'a const bound to a call',
      code: 'const a = get(); a.length > 0 && a.some(x => x);',
    },
    {
      name: 'a const without an initialiser pattern (destructured)',
      code: 'const [a] = get(); a.length > 0 && a.some(x => x);',
    },
    {
      name: 'an undeclared global',
      code: 'a.length > 0 && a.some(x => x);',
    },
    {
      name: 'a redeclared var has two definitions',
      code: 'var a: number[] = []; var a: number[] = []; a.length > 0 && a.some(x => x);',
    },
    {
      name: 'a callback that is an identifier would not throw for an empty array',
      code: 'const a = [1]; a.length > 0 && a.some(cb);',
    },
    {
      name: 'a callback with a side effect in the argument list',
      code: 'const a = [1]; a.length > 0 && a.some(make());',
    },
    {
      name: 'a second argument',
      code: 'const a = [1]; a.length > 0 && a.some(x => x, this);',
    },
    {
      name: 'a different array in the guard',
      code: 'const a = [1]; const b = [2]; a.length > 0 && b.some(x => x);',
    },
    {
      name: 'a member receiver',
      code: 'const a = [1]; a.length > 0 && o.a.some(x => x);',
    },
    {
      name: 'a string subscript length',
      code: "const a = [1]; a['size'] > 0 && a.some(x => x);",
    },
    {
      name: 'a computed length',
      code: 'const a = [1]; a[len] > 0 && a.some(x => x);',
    },
    {
      name: 'a non-identifier guard receiver',
      code: 'const a = [1]; a.b.length > 0 && a.some(x => x);',
    },
    {
      name: 'a guard compared with a non-zero number',
      code: 'const a = [1]; a.length > 1 && a.some(x => x);',
    },
    {
      name: 'a guard compared with a non-literal',
      code: 'const a = [1]; a.length > n && a.some(x => x);',
    },
    {
      name: 'a guard that is not a comparison',
      code: 'const a = [1]; a.length && a.some(x => x);',
    },
    {
      name: 'an unsupported guard operator',
      code: 'const a = [1]; a.length >= 0 && a.some(x => x);',
    },
    {
      name: 'a non-empty guard paired with every is a real condition',
      code: 'const a = [1]; a.length > 0 && a.every(x => x);',
    },
    {
      name: 'an empty guard paired with some is a real condition',
      code: 'const a = [1]; a.length === 0 || a.some(x => x);',
    },
    {
      name: 'an empty guard with && is a real condition',
      code: 'const a = [1]; a.length === 0 && a.every(x => x);',
    },
    {
      name: 'a non-empty guard with || is a real condition',
      code: 'const a = [1]; a.length > 0 || a.some(x => x);',
    },
    {
      name: 'a nullish operator',
      code: 'const a = [1]; a.length > 0 ?? a.some(x => x);',
    },
    {
      name: 'a call that is not a member call',
      code: 'const a = [1]; a.length > 0 && some(x => x);',
    },
    {
      name: 'a right side that is not a call',
      code: 'const a = [1]; a.length > 0 && ok;',
    },
    {
      name: 'a string subscript with a different method',
      code: "const a = [1]; a.length > 0 && a['find'](x => x);",
    },
    {
      name: 'an optional some call',
      code: 'const a = [1]; a.length > 0 && a?.some(x => x);',
    },
    {
      name: 'a trailing check is not reported',
      code: 'const a = [1]; a.some(x => x) && a.length > 0;',
    },
    {
      name: 'a guard of a different operator chain',
      code: 'const a = [1]; (a.length > 0 || y) && a.some(x => x);',
    },
    {
      name: 'a guard whose left chain uses another operator',
      code: 'const a = [1]; (y || a.length > 0) && a.some(x => x);',
    },
    {
      name: 'if with an else branch',
      code: 'const a = [1]; if (a.length > 0) { for (const x of a) f(x); } else { g(); }',
    },
    {
      name: 'if with two statements',
      code: 'const a = [1]; if (a.length > 0) { for (const x of a) f(x); g(); }',
    },
    {
      name: 'if with an empty block',
      code: 'const a = [1]; if (a.length > 0) {}',
    },
    {
      name: 'if guarding something that is not for-of',
      code: 'const a = [1]; if (a.length > 0) f(a);',
    },
    {
      name: 'an empty guard before for-of is a real condition',
      code: 'const a = [1]; if (a.length === 0) for (const x of a) f(x);',
    },
    {
      name: 'for-of over another array',
      code: 'const a = [1]; const b = [2]; if (a.length > 0) for (const x of b) f(x);',
    },
    {
      name: 'for-of over a member',
      code: 'const a = [1]; if (a.length > 0) for (const x of a.b) f(x);',
    },
    {
      name: 'for-of over an unknown array',
      code: 'function f(a) { if (a.length > 0) for (const x of a) g(x); }',
    },
  ],
  invalid: [
    {
      name: 'some after a non-empty check on an array literal',
      code: 'const a = [1, 2]; const r = a.length > 0 && a.some(x => x);',
      errors: [{ messageId: 'someGuard', line: 1, column: 29, endColumn: 41 }],
    },
    {
      name: 'some after a !== 0 check',
      code: 'const a = [1]; a.length !== 0 && a.some(function (x) { return x; });',
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'every after an empty check',
      code: 'const a = [1]; const r = a.length === 0 || a.every(x => x);',
      errors: [{ messageId: 'everyGuard' }],
    },
    {
      name: 'a string subscript length and method',
      code: "const a = [1]; a['length'] > 0 && a['some'](x => x);",
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'a parameter typed as T[]',
      code: 'function f(a: number[]) { return a.length > 0 && a.some(x => x); }',
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'a parameter typed as readonly T[]',
      code: 'function f(a: readonly number[]) { return a.length > 0 && a.some(x => x); }',
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'a parameter typed as Array<T>',
      code: 'function f(a: Array<number>) { return a.length === 0 || a.every(x => x); }',
      errors: [{ messageId: 'everyGuard' }],
    },
    {
      name: 'a parameter typed as ReadonlyArray<T>',
      code: 'function f(a: ReadonlyArray<number>) { return a.length > 0 && a.some(x => x); }',
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'a let with an array type annotation',
      code: 'let a: string[] = []; a.length > 0 && a.some(x => x);',
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'a const wrapped in a type assertion',
      code: 'const a = [1] as number[]; a.length > 0 && a.some(x => x);',
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'a wrapped guard',
      code: 'const a = [1]; ((a.length > 0) as boolean) && (a as number[]).some(x => x);',
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'a check at the start of a longer chain',
      code: 'const a = [1]; ok && a.length > 0 && a.some(x => x);',
      errors: [{ messageId: 'someGuard' }],
    },
    {
      name: 'an every check at the start of a longer || chain',
      code: 'const a = [1]; ok || a.length === 0 || a.every(x => x);',
      errors: [{ messageId: 'everyGuard' }],
    },
    {
      name: 'for-of inside a braced if',
      code: 'const a = [1]; if (a.length > 0) { for (const x of a) f(x); }',
      errors: [{ messageId: 'forOfGuard', line: 1, column: 20 }],
    },
    {
      name: 'for-of directly under the if',
      code: 'const a = [1]; if (a.length !== 0) for (const x of a) f(x);',
      errors: [{ messageId: 'forOfGuard' }],
    },
    {
      name: 'for-of over a typed array parameter',
      code: 'function f(a: number[]) { if (a.length > 0) for (const x of a as number[]) g(x); }',
      errors: [{ messageId: 'forOfGuard' }],
    },
  ],
});
