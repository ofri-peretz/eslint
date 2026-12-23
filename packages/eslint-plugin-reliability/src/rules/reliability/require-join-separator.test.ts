/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { requireJoinSeparator } from './require-join-separator';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('require-join-separator', requireJoinSeparator, {
  valid: [
    {
      // @found real-source scan (adoption-campaign l784)
      name: 'FP: joined words matched by a boundary regex',
      code: '/\\bfoo\\b/.test(words.join());',
    },
    {
      name: 'joined through a const, only matched',
      code: 'const s = words.join(); /\\bfoo\\b/.test(s); /bar\\b/.exec(s);',
    },
    {
      // @found real-source scan (adoption-campaign l783)
      name: 'FP: comma split, trimmed, joined back',
      code: "const x = str.split(',').map((s) => s.trim()).join();",
    },
    { name: 'explicit separator', code: "list.join(',');" },
    { name: 'object receiver', code: 'const o = {}; o.join();' },
    { name: 'call with two args', code: "Array.prototype.join.call(a, '-');" },
    { name: 'spread arg', code: '[].join.call(...args);' },
    { name: 'other method', code: 'list.concat();' },
    { name: 'plain call', code: 'join();' },
    { name: 'unrelated call member', code: 'foo.call(x);' },
    { name: 'join.call on non-array', code: 'foo.join.call(x);' },
  ],
  invalid: [
    {
      name: 'joined text as a second argument of test',
      code: '/\\bfoo\\b/.test(x, words.join());',
      output: "/\\bfoo\\b/.test(x, words.join(','));",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'joined text passed to another regex method',
      code: '/\\bfoo\\b/.compile(words.join());',
      output: "/\\bfoo\\b/.compile(words.join(','));",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'destructured character of the joined text',
      code: 'const [a] = words.join(); /\\bx\\b/.test(a);',
      output: "const [a] = words.join(','); /\\bx\\b/.test(a);",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'trimmed split iterated, not mapped',
      code: "s.split(',').flatMap((t) => t.trim()).join();",
      output: "s.split(',').flatMap((t) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'map with a second argument',
      code: "s.split(',').map((t) => t.trim(), self).join();",
      output: "s.split(',').map((t) => t.trim(), self).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'mapped list that was not split',
      code: "s.match(',').map((t) => t.trim()).join();",
      output: "s.match(',').map((t) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'mapped list from a bare split call',
      code: "split(',').map((t) => t.trim()).join();",
      output: "split(',').map((t) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'mapped list that is not a call',
      code: 'list.map((t) => t.trim()).join();',
      output: "list.map((t) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split with a limit',
      code: "s.split(',', 2).map((t) => t.trim()).join();",
      output: "s.split(',', 2).map((t) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split on a variable',
      code: 's.split(sep).map((t) => t.trim()).join();',
      output: "s.split(sep).map((t) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split on a semicolon',
      code: "s.split(';').map((t) => t.trim()).join();",
      output: "s.split(';').map((t) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then mapped by a named function',
      code: "s.split(',').map(trim).join();",
      output: "s.split(',').map(trim).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then mapped by a function expression',
      code: "s.split(',').map(function (t) { return t.trim(); }).join();",
      output: "s.split(',').map(function (t) { return t.trim(); }).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then mapped to the item',
      code: "s.split(',').map((t) => t).join();",
      output: "s.split(',').map((t) => t).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then mapped by a plain call',
      code: "s.split(',').map((t) => trim(t)).join();",
      output: "s.split(',').map((t) => trim(t)).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then upper-cased',
      code: "s.split(',').map((t) => t.toUpperCase()).join();",
      output: "s.split(',').map((t) => t.toUpperCase()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then mapped with no parameter',
      code: "s.split(',').map(() => name.trim()).join();",
      output: "s.split(',').map(() => name.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then mapped with a destructured parameter',
      code: "s.split(',').map(([t]) => t.trim()).join();",
      output: "s.split(',').map(([t]) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then trimming another value',
      code: "s.split(',').map((t) => other.trim()).join();",
      output: "s.split(',').map((t) => other.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split then trimming a field',
      code: "s.split(',').map((t) => t.label.trim()).join();",
      output: "s.split(',').map((t) => t.label.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'regex without a word boundary',
      code: '/foo/.test(words.join());',
      output: "/foo/.test(words.join(','));",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'escaped backslash before b',
      code: '/\\\\b/.test(words.join());',
      output: "/\\\\b/.test(words.join(','));",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'separator argument of test',
      code: 're.test(words.join());',
      output: "re.test(words.join(','));",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'regex string method',
      code: 'words.join().replace(/\\bfoo\\b/, x);',
      output: "words.join(',').replace(/\\bfoo\\b/, x);",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'const also used elsewhere',
      code: 'const s = words.join(); /\\bfoo\\b/.test(s); send(s);',
      output: "const s = words.join(','); /\\bfoo\\b/.test(s); send(s);",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'const never read',
      code: 'const s = words.join();',
      output: "const s = words.join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'exported const',
      code: 'export const s = words.join(); /\\ba\\b/.test(s);',
      output: "export const s = words.join(','); /\\ba\\b/.test(s);",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'split on newlines, joined with commas',
      code: "str.split('\\n').map((s) => s.trim()).join();",
      output: "str.split('\\n').map((s) => s.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'comma split without trimming',
      code: "str.split(',').map((s) => s.toUpperCase()).join();",
      output: "str.split(',').map((s) => s.toUpperCase()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'map that trims something else',
      code: "str.split(',').map((s) => t.trim()).join();",
      output: "str.split(',').map((s) => t.trim()).join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'bare join',
      code: 'const s = list.join();',
      output: "const s = list.join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'Array.prototype.join.call',
      code: 'Array.prototype.join.call(arrayLike);',
      output: "Array.prototype.join.call(arrayLike, ',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: '[].join.call',
      code: '[].join.call(arrayLike);',
      output: "[].join.call(arrayLike, ',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
    {
      name: 'optional join',
      code: 'list?.join();',
      output: "list?.join(',');",
      errors: [{ messageId: 'missingSeparator' }],
    },
  ],
});
