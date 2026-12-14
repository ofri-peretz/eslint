/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noImpossibleCharComparison } from './no-impossible-char-comparison';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-impossible-char-comparison', noImpossibleCharComparison, {
  valid: [
    { name: 'non-static other side', code: "const s = 'abc'; s[0] === foo();" },
    { name: 'one char', code: '"abc"[0] === "a";' },
    { name: 'unknown receiver', code: 'declare const s: any; s[0] === "ab";' },
    { name: 'array element', code: 'const a = ["x"]; a[0] === "ab";' },
    { name: 'dynamic index', code: '"abc"[i] === "ab";' },
    { name: 'relational', code: '"abc"[0] < "ab";' },
    { name: 'non-string other side', code: '"abc"[0] === x;' },
    { name: 'empty string', code: '"abc".at(5) === "";' },
    { name: 'optional access', code: '"abc"?.[0] === "ab";' },
    { name: 'at with two args', code: '"abc".at(1, 2) === "ab";' },
    { name: 'optional call', code: '"abc".at?.(1) === "ab";' },
    { name: 'other method', code: '"abc".slice(0) === "ab";' },
    { name: 'negative index', code: '"abc"[-1] === "ab";' },
    { name: 'plain call', code: 'at(1) === "ab";' },
    { name: 'non-string literal', code: '(1)[0] === "ab";' },
    {
      name: 'private in',
      code: 'class A { #p; f(o) { return #p in o === "ab"; } }',
    },
    {
      name: 'shadowed String',
      code: 'const String = f; String(x)[0] === "ab";',
    },
    { name: 'String other', code: 'Number(x)[0] === "ab";' },
    { name: 'member call not on string', code: 'o.at(1) === "ab";' },
    { name: 'non-const other', code: 'let t = "ab"; t = f(); "abc"[0] === t;' },
    { name: 'number other', code: '"abc"[0] === 12;' },
    { name: 'template with expr other', code: '"abc"[0] === `a${x}`;' },
  ],
  invalid: [
    {
      name: 'index vs two chars',
      code: 'const s = "abc"; s[0] === "ab";',
      errors: [{ messageId: 'impossibleCharComparison' }],
    },
    {
      name: 'charAt',
      code: '"abc".charAt(0) == "ab";',
      errors: [{ messageId: 'impossibleCharComparison' }],
    },
    {
      name: 'at, negated',
      code: '`x${y}`.at(0) !== "ab";',
      errors: [{ messageId: 'impossibleCharComparison' }],
    },
    {
      name: 'reversed sides',
      code: '"ab" === String(x)[0];',
      errors: [{ messageId: 'impossibleCharComparison' }],
    },
    {
      name: 'template literal on other side',
      code: '"abc"[1] != `ab`;',
      errors: [{ messageId: 'impossibleCharComparison' }],
    },
    {
      name: 'const other side',
      code: 'const t = "xy"; "abc"[0] === t;',
      errors: [{ messageId: 'impossibleCharComparison' }],
    },
  ],
});
