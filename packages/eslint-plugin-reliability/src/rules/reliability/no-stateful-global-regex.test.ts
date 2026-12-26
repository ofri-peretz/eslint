/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noStatefulGlobalRegex } from './no-stateful-global-regex';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const sticky = [{ messageId: 'globalSticky' as const }];
const loop = [{ messageId: 'loopCondition' as const }];
const inputs = [{ messageId: 'differentInputs' as const }];

ruleTester.run('no-stateful-global-regex', noStatefulGlobalRegex, {
  valid: [
    ...[
      '/none/;',
      '/unicode/u;',
      '/global/g;',
      '/sticky/y;',
      "RegExp('none');",
      "RegExp('global', 'g');",
      "new RegExp('global', 'g');",
      "RegExp('sticky', 'y');",
      "new RegExp('sticky', 'y');",
      "new RegExp('dynamic', flags);",
      "new RegExp('dynamic', `gy`);",
      "new RegExp(pattern, 'gy' + extra);",
      'new RegExp();',
      'new Foo("a", "gy");',
      'Foo("a", "gy");',
      'ns.RegExp("a", "gy");',
      'while (condition) { /foo/g.exec(input); }',
      'while (() => /foo/g.exec(input)) {}',
      'while (function () { return /foo/g.exec(input); }) {}',
      'const re = /foo/g; while (re.exec(input)) {}',
      'while (exec(input)) {}',
      'while (/foo/g.execute(input)) {}',
      'while (/foo/u.exec(input)) {}',
      "while (RegExp('foo').exec(input)) {}",
      "while (RegExp('foo', flags).exec(input)) {}",
      'while (/foo/g.test(input)) {}',
      'while (/foo/g[exec](input)) {}',
      'while (obj.exec(input)) {}',
      'while (get().exec(input)) {}',
      'if (/foo/g.exec(input)) {}',
      'while (cond) { if (/foo/g.exec(input)) {} }',
      'for (const m of /foo/g.exec(input)) {}',
      'for (;;) { /foo/g.exec(input); }',
    ].map((code) => ({ name: code, code })),
    {
      name: 'a non-global regex on different inputs',
      code: "const re = /foo/; re.test('foo'); re.test('bar'); re.exec('x');",
    },
    {
      name: 'a global regex on one input',
      code: "const re = /foo/g; re.test('foo');",
    },
    {
      name: 'a global regex on the same input twice',
      code: 'const re = /foo/g; re.test(input); re.test(input);',
    },
    {
      name: 'a global regex that is not used',
      code: 'const re = /foo/g; log(re);',
    },
    {
      name: 'a global regex whose lastIndex the file resets',
      code: 'const re = /foo/g; re.test(a); re.lastIndex = 0; re.test(b);',
    },
    {
      name: 'a global regex reset by the empty string',
      code: "const re = /foo/g; re.test('foo'); re.test(''); re.test('bar');",
    },
    {
      name: 'a global regex reset by an empty template literal',
      code: "const re = /foo/g; re.test('foo'); re.test(``); re.test('bar');",
    },
    {
      name: 'a global regex reset by a double-quoted empty string',
      code: 'const re = /foo/g; re.test("foo"); re.test(""); re.test("bar");',
    },
    {
      name: 'a global regex run to the end in two loops',
      code: 'const re = /a/g; let m; while ((m = re.exec(a))) { use(m); } while ((m = re.exec(b))) { use(m); }',
    },
    {
      name: 'a global regex run to the end in a do-while and a for loop',
      code: 'const re = /a/g; let m; do { use(m); } while ((m = re.exec(a))); for (; (m = re.exec(b)); ) { use(m); }',
    },
    {
      name: 'a regex that is rebuilt before each use',
      code: 'function f(s) { const re = /a/g; return re.test(s); } function g(t) { const re = /a/g; return re.test(t); }',
    },
    {
      name: 'a variable assigned more than once',
      code: 'let re = /a/g; re.test(a); re = /b/g; re.test(b);',
    },
    {
      name: 'a variable with a non-regex value',
      code: 'const re = make(); re.test(a); re.test(b);',
    },
    {
      name: 'a variable with a destructuring pattern',
      code: 'const { re } = make(); re.test(a); re.test(b);',
    },
    {
      name: 'a variable declared without a value',
      code: 'let re; re = /a/g; re.test(a); re.test(b);',
    },
    {
      name: 'a global regex used by a string method',
      code: "const re = /a/g; 'a'.replace(re, 'b'); 'c'.replace(re, 'd'); [...'x'.matchAll(re)];",
    },
    {
      name: 'a method on the regex that is not test or exec',
      code: 'const re = /a/g; re.compile(a); re.compile(b); re.toString();',
    },
    {
      name: 'a property read of the regex',
      code: 'const re = /a/g; log(re.source, re.flags); const { test } = re;',
    },
    {
      name: 'one input spelled dotted and as a subscript',
      code: "const re = /a/g; re.test(o.key); re.test(o['key']);",
    },
    {
      name: 'lastIndex reset through a string subscript',
      code: "const re = /a/g; re['lastIndex'] = 0; re.test(a); re.test(b);",
    },
    {
      name: 'one string input in two quotings',
      code: "const re = /a/g; re.test('x'); re.test(`x`);",
    },
    {
      name: 'a computed member of the regex',
      code: 'const re = /a/g; re[a](x); re[b](y);',
    },
    {
      name: 'test or exec with a different arity',
      code: 'const re = /a/g; re.test(); re.test(a, b); re.exec(...args); re.test(a); ',
    },
    {
      name: 'test as a plain property, not called',
      code: 'const re = /a/g; const f = re.test; f(a); f(b);',
    },
    {
      name: 'test of a different object',
      code: 'const re = /a/g; other.test(a); other.test(b); re.test(c);',
    },
    {
      name: 'a callee that is the regex itself',
      code: 'const re = /a/g; re(a); re(b);',
    },
    {
      name: 'a member of the regex called through a result',
      code: 'const re = /a/g; get().test(a); re.test(a); re.test(a);',
    },
    {
      name: 'a RegExp that the file declares itself',
      code: "const RegExp = makeRegExp; RegExp('a', 'gy'); new RegExp('a', 'gy'); while (RegExp('a', 'g').exec(s)) {}",
    },
    {
      name: 'a computed method decided at runtime',
      code: 'while (/foo/g[method](input)) {}',
    },
    {
      name: 'a RegExp parameter',
      code: "function f(RegExp) { return new RegExp('a', 'gy'); }",
    },
    {
      name: 'a global regex held by a property, which is not tracked',
      code: 'this.re = /a/g; this.re.test(a); this.re.test(b);',
    },
    {
      name: 'a global regex used on an input twice in a type-cast wrapper',
      code: 'const re = /a/g; re.test(a as string); re.test(a as string);',
    },
  ],
  invalid: [
    {
      name: 'a computed exec in a loop condition',
      code: "while (/foo/g['exec'](input)) {}",
      errors: loop,
    },
    {
      name: 'literal with g and y',
      code: '/globalsticky/gy;',
      errors: sticky,
    },
    {
      name: 'literal with y before g',
      code: '/globalsticky/yg;',
      errors: sticky,
    },
    {
      name: 'RegExp call with g and y',
      code: "RegExp('globalsticky', 'gy');",
      errors: sticky,
    },
    {
      name: 'new RegExp with g and y',
      code: "new RegExp('globalsticky', 'gy');",
      errors: sticky,
    },
    {
      name: 'while with a global literal exec',
      code: 'while (/foo/g.exec(input)) {}',
      errors: loop,
    },
    {
      name: 'do-while with a global literal exec',
      code: 'do {} while (/foo/g.exec(input));',
      errors: loop,
    },
    {
      name: 'while with a parenthesised comparison',
      code: 'while ((/foo/g.exec(input)) !== null) {}',
      errors: loop,
    },
    {
      name: 'while with a RegExp call',
      code: "while (RegExp('foo', 'g').exec(input)) {}",
      errors: loop,
    },
    {
      name: 'while with new RegExp',
      code: "while (new RegExp('foo', 'g').exec(input)) {}",
      errors: loop,
    },
    {
      name: 'a for loop condition',
      code: 'for (; /foo/g.exec(input); ) {}',
      errors: loop,
    },
    {
      name: 'an exec nested in the loop condition',
      code: 'while (ok && (m = /foo/g.exec(input))) {}',
      errors: loop,
    },
    {
      name: 'a loop condition inside a function',
      code: 'function f() { while (/foo/g.exec(input)) {} }',
      errors: loop,
    },
    {
      name: 'a global regex with test on two inputs',
      code: "const re = /foo/g; re.test('foo'); re.test('bar');",
      errors: inputs,
    },
    {
      name: 'a global regex with exec on two inputs',
      code: "const re = /foo/g; re.exec('foo'); re.exec('bar');",
      errors: inputs,
    },
    {
      name: 'a RegExp call held in a variable',
      code: "const re = RegExp('foo', 'g'); re.test('foo'); re.test('bar');",
      errors: inputs,
    },
    {
      name: 'new RegExp held in a variable',
      code: "const re = new RegExp('foo', 'g'); re.test('foo'); re.test('bar');",
      errors: inputs,
    },
    {
      name: 'methods spelled as string subscripts',
      code: 'const re = /foo/g; re["test"](\'foo\'); re["test"](\'bar\');',
      errors: inputs,
    },
    {
      name: 'methods spelled as template subscripts',
      code: 'const re = /foo/g; re[`exec`](a); re[`exec`](b);',
      errors: inputs,
    },
    {
      name: 'two inputs read under dynamic indexes',
      code: 'const re = /a/g; re.test(rows[i]); re.test(rows[j]);',
      errors: inputs,
    },
    {
      name: 'a let that is written once',
      code: 'let re = /foo/gi; re.test(a); re.test(b);',
      errors: inputs,
    },
    {
      name: 'a global regex used from two functions',
      code: 'const WORD = /w/g; function a(s) { return WORD.test(s); } function b(t) { return WORD.test(t); }',
      errors: inputs,
    },
    {
      name: 'one input inside a loop condition and two outside',
      code: 'const re = /a/g; let m; while ((m = re.exec(a))) {} re.test(b); re.test(c);',
      errors: inputs,
    },
    {
      name: 'a lastIndex assignment on another object does not reset',
      code: 'const re = /a/g; other.lastIndex = 0; re.test(a); re.test(b);',
      errors: inputs,
    },
    {
      name: 'a lastIndex compared, not assigned',
      code: 'const re = /a/g; if (re.lastIndex === 0) { re.test(a); re.test(b); }',
      errors: inputs,
    },
    {
      name: 'a lastIndex on the right of an assignment',
      code: 'const re = /a/g; saved = re.lastIndex; re.test(a); re.test(b);',
      errors: inputs,
    },
    {
      name: 'the empty string in a different call than test',
      code: "const re = /a/g; re.test(a); re.test(b); log('');",
      errors: inputs,
    },
  ],
});
