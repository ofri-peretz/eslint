import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferArraySome } from '../rules/prefer-array-some';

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

ruleTester.run('prefer-array-some', preferArraySome, {
  valid: [
    {
      name: 'find compared with a non-undefined value',
      code: 'const a = xs.find(f) !== 1;',
    },
    {
      name: 'find ordered against undefined',
      code: 'const a = xs.find(f) < undefined;',
    },
    {
      name: 'filter length compared to a large number',
      code: 'const a = xs.filter(f).length > 5;',
    },
    { name: 'some already', code: 'const a = xs.some(f);' },
    {
      name: 'truthiness of find (falsy elements)',
      code: 'if (xs.find(f)) go();',
    },
    { name: 'find compared to null', code: 'const a = xs.find(f) !== null;' },
    { name: 'find compared to a value', code: 'const a = xs.find(f) === v;' },
    {
      name: 'filter length compared to 2',
      code: 'const a = xs.filter(f).length > 2;',
    },
    { name: 'filter length assigned', code: 'const n = xs.filter(f).length;' },
    {
      name: 'filter length compared to another length',
      code: 'const a = xs.filter(f).length > ys.length;',
    },
    {
      name: 'findIndex compared to a variable',
      code: 'const a = xs.findIndex(f) !== i;',
    },
    { name: 'findIndex used as an index', code: 'const a = xs.findIndex(f);' },
    { name: 'findIndex compared to 3', code: 'const a = xs.findIndex(f) > 3;' },
    {
      name: 'length of filter used in arithmetic',
      code: 'const a = xs.filter(f).length + 1;',
    },
    {
      name: 'optional filter call',
      code: 'const a = xs.filter?.(f).length > 0;',
    },
    { name: 'two callbacks', code: 'const a = xs.findIndex(f, g) !== -1;' },
    {
      name: 'filter with no callback',
      code: 'const a = xs.filter().length > 0;',
    },
    {
      name: 'filter length in a for-of header',
      code: 'for (const x of xs.filter(f)) log(x.length);',
    },
    {
      name: 'double negation is a boolean cast',
      code: 'const a = !!xs.filter(f).length;',
    },
    {
      name: 'silent: xs.filter(f).length > 2;',
      code: 'xs.filter(f).length > 2;',
    },
    {
      name: 'silent: xs.filter(f).length === 5;',
      code: 'xs.filter(f).length === 5;',
    },
    {
      name: 'silent: 2 < xs.filter(f).length;',
      code: '2 < xs.filter(f).length;',
    },
    { name: 'silent: xs.findIndex(f) !== 5;', code: 'xs.findIndex(f) !== 5;' },
    { name: 'silent: xs.findIndex(f) === 5;', code: 'xs.findIndex(f) === 5;' },
    { name: 'silent: xs.findIndex(f) < 5;', code: 'xs.findIndex(f) < 5;' },
    { name: 'silent: xs.find(f) !== null;', code: 'xs.find(f) !== null;' },
    { name: 'silent: xs.find(f) !== -1;', code: 'xs.find(f) !== -1;' },
    { name: 'silent: xs.find(f) === !0;', code: 'xs.find(f) === !0;' },
    {
      name: 'silent: xs.findIndex(f) !== +1;',
      code: 'xs.findIndex(f) !== +1;',
    },
    {
      name: 'silent: xs.findIndex(f) !== ~1;',
      code: 'xs.findIndex(f) !== ~1;',
    },
    {
      name: "silent: xs.findIndex(f) !== -'1';",
      code: "xs.findIndex(f) !== -'1';",
    },
    { name: 'silent: x !== undefined;', code: 'x !== undefined;' },
    { name: 'silent: if (a.b) {}', code: 'if (a.b) {}' },
    {
      name: 'silent: foo(xs.filter(f).length);',
      code: 'foo(xs.filter(f).length);',
    },
    {
      name: 'silent: const n = c ? xs.filter(f).length : 0;',
      code: 'const n = c ? xs.filter(f).length : 0;',
    },
    {
      name: 'silent: for (let i = xs.filter(f).length; i < 3; i++) {}',
      code: 'for (let i = xs.filter(f).length; i < 3; i++) {}',
    },
    {
      name: 'silent: const n = -xs.filter(f).length;',
      code: 'const n = -xs.filter(f).length;',
    },
    {
      name: 'silent: const n = typeof xs.filter(f).length;',
      code: 'const n = typeof xs.filter(f).length;',
    },
    { name: 'silent: xs.filter(f).size > 0;', code: 'xs.filter(f).size > 0;' },
    { name: 'silent: !!xs.filter(f).length;', code: '!!xs.filter(f).length;' },
  ],
  invalid: [
    {
      name: 'findIndex less than zero',
      code: 'const a = xs.findIndex((x) => x > 1) < 0;',
      output: 'const a = !xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'minus one on the left',
      code: 'const a = -1 === xs.findIndex((x) => x > 1);',
      output: 'const a = !xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'find against void 0',
      code: 'const a = xs.find((x) => x > 1) === void 0;',
      output: null,
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'for test',
      code: 'for (; xs.filter((x) => x > 1).length; ) go();',
      output: 'for (; xs.some((x) => x > 1); ) go();',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'while test',
      code: 'while (xs.filter((x) => x > 1).length) go();',
      output: 'while (xs.some((x) => x > 1)) go();',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'do while test',
      code: 'do go(); while (xs.filter((x) => x > 1).length);',
      output: 'do go(); while (xs.some((x) => x > 1));',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'filter length greater than zero',
      code: 'const a = xs.filter((x) => x > 1).length > 0;',
      output: 'const a = xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'filter length not zero',
      code: 'const a = xs.filter((x) => x > 1).length !== 0;',
      output: 'const a = xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'filter length at least one',
      code: 'const a = xs.filter((x) => x > 1).length >= 1;',
      output: 'const a = xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'zero less than filter length',
      code: 'const a = 0 < xs.filter((x) => x > 1).length;',
      output: 'const a = xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'filter length equals zero',
      code: 'const a = xs.filter((x) => x > 1).length === 0;',
      output: 'const a = !xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'filter length below one',
      code: 'const a = xs.filter((x) => x > 1).length < 1;',
      output: 'const a = !xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'findIndex not minus one',
      code: 'const a = xs.findIndex((x) => x > 1) !== -1;',
      output: 'const a = xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'findIndex at least zero',
      code: 'const a = xs.findIndex((x) => x > 1) >= 0;',
      output: 'const a = xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'findIndex equals minus one',
      code: 'const a = xs.findIndex((x) => x > 1) === -1;',
      output: 'const a = !xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'findLastIndex',
      code: 'const a = xs.findLastIndex((x) => x > 1) > -1;',
      output: 'const a = xs.some((x) => x > 1);',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'find not undefined',
      code: 'const a = xs.find((x) => x > 1) !== undefined;',
      output: null,
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'find equals undefined',
      code: 'const a = xs.find((x) => x > 1) === undefined;',
      output: null,
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'filter length as an if condition',
      code: 'if (xs.filter((x) => x > 1).length) go();',
      output: 'if (xs.some((x) => x > 1)) go();',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'negated filter length',
      code: 'if (!xs.filter((x) => x > 1).length) go();',
      output: 'if (!xs.some((x) => x > 1)) go();',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'filter length in a ternary',
      code: 'const a = xs.filter((x) => x > 1).length ? 1 : 2;',
      output: 'const a = xs.some((x) => x > 1) ? 1 : 2;',
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'impure callback reports without fixing',
      code: 'const a = xs.findIndex((x) => log(x)) !== -1;',
      output: null,
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'function reference reports without fixing',
      code: 'const a = xs.filter(isOk).length > 0;',
      output: null,
      errors: [{ messageId: 'preferSome' }],
    },
    {
      name: 'reports: xs.findIndex(/* c */ (x) => x > 1) !== -1;',
      code: 'xs.findIndex(/* c */ (x) => x > 1) !== -1;',
      errors: [{ messageId: 'preferSome' }],
      output: null,
    },
  ],
});
