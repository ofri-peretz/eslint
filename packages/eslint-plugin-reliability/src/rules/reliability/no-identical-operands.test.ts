/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noIdenticalOperands } from './no-identical-operands';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-identical-operands', noIdenticalOperands, {
  valid: [
    {
      // @found reasoned from the private-name case found in no-overwritten-element
      name: 'FP: private and public names compared',
      code: 'class C { m() { return this.#q === this.q; } }',
    },
    {
      // @found reasoned from the private-name case found in no-overwritten-element
      name: 'FP: private and public names chained',
      code: 'class C { m() { return this.#q && this.q; } }',
    },
    {
      // @found real-source scan (adoption-campaign l784)
      name: 'FP: core-js global guard returns its first operand',
      code: 'var check = function (it) { return it && it.Math === Math && it; };',
    },
    {
      name: 'guard chain in a ternary branch',
      code: 'const x = c ? it && it.ok && it : null;',
    },
    {
      name: 'guard chain under typeof',
      code: 'const x = typeof (it && it.ok && it);',
    },
    {
      name: 'guard chain assigned',
      code: 'const u = user && user.active && user;',
    },
    {
      name: 'guard chain over a nested property',
      code: 'const u = o.user && o.user.profile.ok && o.user;',
    },
    {
      name: 'guard chain inside a fallback',
      code: 'const u = (user && user.ok && user) || guest;',
    },
    {
      name: 'the NaN test through a cast',
      code: '(a as unknown) !== (a as unknown);',
    },
    {
      name: 'the NaN test through a non-null assertion',
      code: 'a! === a!;',
    },
    {
      name: 'the NaN test of a cast operand under +',
      code: '+(a as any) !== +(a as any);',
    },
    {
      name: 'an abort check repeated across an await',
      code: `async function f(signal) { if (!signal.aborted && (await step()) && !signal.aborted) {} }`,
    },
    {
      name: 'a check repeated across a yield',
      code: `function* g(s) { if (s.stop || (yield 1) || s.stop) {} }`,
    },
    { name: 'x & x coerces to int32', code: `const i = x & x;` },
    { name: 'x | x coerces to int32', code: `const i = x | x;` },
    {
      name: 'a variable re-read after a call that can change it',
      code: `if (n && post() && n) {}`,
    },
    {
      name: 'a variable re-read after an assignment in the chain',
      code: `if (n || (n = load()) || n) {}`,
    },
    {
      name: 'a call nested inside a member',
      code: 'if (a[f()] === a[f()]) {}',
    },
    {
      name: 'a private-name brand check',
      code: 'class C { #x; m(o) { return #x in o; } }',
    },
    { name: 'different operands', code: `if (a.x === b.x) {}` },
    { name: 'x + x is meaningful', code: `const d = x + x;` },
    { name: 'x * x is meaningful', code: `const s = x * x;` },
    { name: '1 << 1 is meaningful', code: `const f = 1 << 1;` },
    { name: 'the NaN test on an identifier', code: `if (x !== x) {}` },
    {
      name: 'the is-a-number test x === x on an identifier (mStream)',
      code: `if (x === x) {}`,
    },
    {
      name: 'the loose NaN tests on an identifier',
      code: `if (x != x || y == y) {}`,
    },
    {
      name: 'the NaN test on a converted identifier',
      code: `if (+a !== +a || +b === +b || +c != +c) {}`,
    },
    {
      name: 'the Infinity/NaN test v - v !== 0 (officeparser, ata-validator)',
      code: `if (v - v !== 0) {}`,
    },
    {
      name: 'the finite test v - v === 0, loose and reversed forms',
      code: `const ok = v - v === 0 && 0 == w - w && !(x - x != 0);`,
    },
    {
      name: 'calls can return different values',
      code: `if (Math.random() === Math.random()) {}`,
    },
    { name: 'increments differ', code: `if (i++ === i++) {}` },
    { name: 'distinct operands in a chain', code: `if (a || b || c) {}` },
    {
      name: 'a repeat across different logical operators',
      code: `if ((a && b) || a) {}`,
    },
    { name: 'a repeated call in a chain', code: `if (next() || next()) {}` },
    { name: 'object literals are distinct', code: `if ({} === {}) {}` },
  ],
  invalid: [
    {
      name: 'the same private field compared',
      code: 'class C { m() { return this.#q === this.#q; } }',
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'guard chain used as an if test',
      code: 'if (it && it.Math === Math && it) {}',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'guard chain used as a ternary test',
      code: 'const x = it && it.ok && it ? 1 : 2;',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'guard chain negated',
      code: 'const x = !(it && it.ok && it);',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'guard chain in a while test through a fallback',
      code: 'while ((it && it.ok && it) || more) {}',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'one of two middle operands reads something else',
      code: 'const x = a && a.ok && b && a;',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'middle comparison reads neither side from the first operand',
      code: 'const x = a && b.ok === c && a;',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'last operand repeats a middle one',
      code: 'const x = a && a.b && a.c && a.b;',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'middle operand reads something else',
      code: 'const x = a && b.ok && a;',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'two operands only',
      code: 'const x = a && a;',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'or chain is not a guard',
      code: 'const x = a || a.ok || a;',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'repeat in the middle of a guard chain',
      code: 'const x = a && a && a.ok;',
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'a sum compared with itself',
      code: 'if (a + b !== a + b) {}',
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a cast member compared with itself',
      code: '(a.b as unknown) !== (a.b as unknown);',
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a cast identifier subtracted from itself',
      code: 'const d = (a as number) - (a as number);',
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'identical template literals',
      code: 'if (`${a}` === `${a}`) {}',
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a member compared to itself',
      code: `if (a.x === a.x) {}`,
      errors: [
        { messageId: 'identicalOperands', data: { op: '===', text: 'a . x' } },
      ],
    },
    {
      name: 'subtraction of itself',
      code: `const z = y - y;`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a subtraction compared to something other than 0 is still reported',
      code: `if (y - y !== 1) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a member subtraction is not the Infinity idiom',
      code: `if (a.b - a.b !== 0) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a member inequality is not the NaN idiom',
      code: `if (a.b !== a.b) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a member is not the NaN idiom, === included',
      code: `if (a.b === a.b) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a converted member is not the NaN idiom',
      code: `if (+a.b !== +a.b) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a converted identifier is still reported for <',
      code: `if (+x < +x) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a negated identifier is not the unary plus idiom',
      code: `if (-x !== -x) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'an identifier is still reported for <',
      code: `if (x < x) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'whitespace does not hide a repeat',
      code: `if (a[ 0 ] < a[0]) {}`,
      errors: [{ messageId: 'identicalOperands' }],
    },
    {
      name: 'a && a',
      code: `if (isReady && isReady) {}`,
      errors: [
        { messageId: 'duplicateOperand', data: { op: '&&', text: 'isReady' } },
      ],
    },
    {
      name: 'a repeat later in an || chain',
      code: `if (a || b || a) {}`,
      errors: [{ messageId: 'duplicateOperand' }],
    },
    {
      name: 'a repeated comparison in a chain',
      code: `if (x > 0 && y > 0 && x > 0) {}`,
      errors: [{ messageId: 'duplicateOperand' }],
    },
  ],
});
