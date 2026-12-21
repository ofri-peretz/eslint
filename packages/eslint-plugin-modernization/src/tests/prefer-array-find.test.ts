import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArrayFind } from '../rules/prefer-array-find';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-array-find', preferArrayFind, {
  valid: [
    { name: 'computed non-filter method', code: 'const x = a["map"](f)[0];' },
    {
      name: 'computed non-shift/at tail',
      code: 'const x = a.filter(f)["pop"]();',
    },
    { name: 'already find', code: 'const x = a.find((v) => v.ok);' },
    {
      name: 'filter, whole array used',
      code: 'const xs = a.filter((v) => v.ok);',
    },
    { name: 'second element', code: 'const x = a.filter((v) => v.ok)[1];' },
    { name: 'length', code: 'const n = a.filter((v) => v.ok).length;' },
    {
      name: 'two arguments (thisArg or lodash-style)',
      code: 'const x = _.filter(a, f)[0];',
    },
    { name: 'no argument', code: 'const x = a.filter()[0];' },
    { name: 'spread argument', code: 'const x = a.filter(...fns)[0];' },
    { name: 'optional filter call', code: 'const x = a?.filter(f)[0];' },
    { name: 'write target', code: 'a.filter(f)[0] = 1;' },
    { name: 'delete operand', code: 'delete a.filter(f)[0];' },
    {
      name: 'at(-1) is the last element',
      code: 'const x = a.filter(f).at(-1);',
    },
    { name: 'pop', code: 'const x = a.filter(f).pop();' },
    { name: 'shift with an argument', code: 'const x = a.filter(f).shift(1);' },
    { name: 'two-element destructure', code: 'const [x, y] = a.filter(f);' },
    { name: 'rest destructure', code: 'const [x, ...r] = a.filter(f);' },
    { name: 'skipped first element', code: 'const [, y] = a.filter(f);' },
    { name: 'for-of target', code: 'for (a.filter(f)[0] of xs) {}' },
    { name: 'for-in target', code: 'for (a.filter(f)[0] in o) {}' },
    { name: 'update operand', code: 'a.filter(f)[0]++;' },
    { name: 'shift on a non-filter receiver', code: 'const x = a.shift();' },
    { name: 'at(0) on a non-filter receiver', code: 'const x = a.at(0);' },
    { name: 'destructure of a non-filter call', code: 'const [x] = a.map(f);' },
    { name: 'destructure of a non-call', code: 'const [x] = a;' },
    { name: 'rest-only destructure', code: 'const [...r] = a.filter(f);' },
    { name: 'single hole destructure', code: 'const [,] = a.filter(f);' },
    { name: 'bare filter call', code: 'const x = filter(f)[0];' },
    {
      name: 'private filter name',
      code: 'class A { #filter() {} m(a) { return a.#filter(f)[0]; } }',
    },
    { name: 'optional element access', code: 'const x = a.filter(f)?.[0];' },
    {
      name: 'private shift name',
      code: 'class A { #shift; m(a) { return a.filter(f).#shift(); } }',
    },
    { name: 'at with a non-zero index', code: 'const x = a.filter(f).at(1);' },
    { name: 'at with no argument', code: 'const x = a.filter(f).at();' },
    {
      name: 'another method called with 0',
      code: 'const x = a.filter(f).indexOf(0);',
    },
  ],
  invalid: [
    {
      name: '[0] with a pure callback',
      code: 'const x = a.filter((v) => v.ok)[0];',
      output: 'const x = a.find((v) => v.ok);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: '.shift()',
      code: 'const x = a.filter(function (v) { return v > 1; }).shift();',
      output: 'const x = a.find(function (v) { return v > 1; });',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: '.at(0)',
      code: 'const x = a.filter((v) => v > 1).at(0);',
      output: 'const x = a.find((v) => v > 1);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'destructuring',
      code: 'const [x] = a.filter((v) => v > 1);',
      output: 'const x = a.find((v) => v > 1);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'destructuring into an object pattern',
      code: 'const [{ id }] = a.filter((v) => v > 1);',
      output: 'const { id } = a.find((v) => v > 1);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'callback that calls a function: report only',
      code: 'const x = a.filter((v) => isOk(v))[0];',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a reference callback: report only',
      code: 'const x = a.filter(isOk).shift();',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'destructuring default: report only',
      code: 'const [x = 1] = a.filter((v) => v > 1);',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a comment in the removed tail blocks the fix',
      code: 'const x = a.filter((v) => v > 1) /* c */ [0];',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'chained receiver',
      code: 'const x = a.b.c.filter((v) => v > 1)[0];',
      output: 'const x = a.b.c.find((v) => v > 1);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a delete inside the callback: report only',
      code: 'const x = a.filter((v) => delete v.x)[0];',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a nested call inside the callback: report only',
      code: 'const x = a.filter((v) => v.ok && isOk(v))[0];',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'an async callback: report only',
      code: 'const x = a.filter(async (v) => v.ok)[0];',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a generator callback: report only',
      code: 'const x = a.filter(function* (v) { yield v; })[0];',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a comment inside the destructuring pattern blocks the fix',
      code: 'const [/* c */ x] = a.filter((v) => v > 1);',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a unary operator in the callback is pure',
      code: 'const x = a.filter((v) => !v.ok)[0];',
      output: 'const x = a.find((v) => !v.ok);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a nested arrow in the callback is pure',
      code: 'const x = a.filter((v) => (w) => w)[0];',
      output: 'const x = a.find((v) => (w) => w);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a comment inside the callback keeps the fix',
      code: 'const x = a.filter((v) => /* c */ v > 1)[0];',
      output: 'const x = a.find((v) => /* c */ v > 1);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'a comment right after the call blocks the fix',
      code: 'const x = a.filter((v) => v > 1)/* c */[0];',
      output: null,
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'on the right of an assignment',
      code: 'x = a.filter((v) => v.ok)[0];',
      output: 'x = a.find((v) => v.ok);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'operand of typeof',
      code: 'const t = typeof a.filter((v) => v)[0];',
      output: 'const t = typeof a.find((v) => v);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'right side of for-of',
      code: 'for (const y of a.filter((v) => v)[0]) {}',
      output: 'for (const y of a.find((v) => v)) {}',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'right side of for-in',
      code: 'for (const k in a.filter((v) => v)[0]) {}',
      output: 'for (const k in a.find((v) => v)) {}',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'computed a["filter"](fn)[0]',
      code: 'const x = a["filter"]((v) => v.ok)[0];',
      output: 'const x = a["find"]((v) => v.ok);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'computed .filter(fn)["shift"]()',
      code: 'const x = a.filter((v) => v.ok)["shift"]();',
      output: 'const x = a.find((v) => v.ok);',
      errors: [{ messageId: 'preferFind' }],
    },
    {
      name: 'computed template-literal filter keeps its quotes in the destructuring fix',
      code: 'const [x] = a[`filter`]((v) => v.ok);',
      output: 'const x = a[`find`]((v) => v.ok);',
      errors: [{ messageId: 'preferFind' }],
    },
  ],
});
