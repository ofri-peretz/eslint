/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessCoercion } from '../../rules/maintainability/no-useless-coercion';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const error = [{ messageId: 'uselessCoercion' as const }];

ruleTester.run('no-useless-coercion', noUselessCoercion, {
  valid: [
    { name: 'String of an unknown value', code: 'String(x);' },
    { name: 'Number of an unknown value', code: 'Number(x);' },
    { name: 'Boolean of an unknown value outside a test', code: 'Boolean(x);' },
    { name: 'String of a number', code: 'String(1);' },
    { name: 'String of a bigint', code: 'String(1n);' },
    { name: 'Number of a string', code: "Number('1');" },
    { name: 'Number of a bigint', code: 'Number(1n);' },
    { name: 'Boolean of a number', code: 'Boolean(1);' },
    { name: 'String of a not-expression', code: 'String(!x);' },
    { name: 'String of a product', code: 'String(a * b);' },
    { name: 'String of a sum of unknowns', code: 'String(a + b);' },
    { name: 'Number of a difference can be a bigint', code: 'Number(a - b);' },
    {
      name: 'Number of a negated unknown can be a bigint',
      code: 'Number(-x);',
    },
    { name: 'Number of a not-expression', code: 'Number(!x);' },
    { name: 'Boolean of a logical expression', code: 'Boolean(a && b);' },
    { name: 'Boolean of a sum', code: 'Boolean(1 + 2);' },
    { name: 'Boolean of a negated unknown', code: 'Boolean(-x);' },
    {
      name: 'a shadowed String',
      code: "const String = (v) => v; String('a');",
    },
    {
      name: 'a shadowed Number parameter',
      code: 'function f(Number) { return Number(+x); }',
    },
    {
      name: 'a shadowed Boolean',
      code: 'const Boolean = (v) => v; Boolean(true);',
    },
    {
      name: 'a user String inside a proof is not the global',
      code: "const String = (v) => v; Number(String('a'));",
    },
    { name: 'no arguments', code: 'String();' },
    { name: 'two arguments', code: "String('a', 'b');" },
    { name: 'a spread argument', code: 'String(...args);' },
    { name: 'an optional call', code: "String?.('a');" },
    { name: 'a constructor call', code: "new String('a');" },
    { name: 'a member callee', code: "ns.String('a');" },
    { name: 'a string subscript callee', code: "ns['String']('a');" },
    { name: 'a computed callee', code: "globalThis[name]('a');" },
    { name: 'an unrelated function', code: "format('a');" },
    { name: 'a template with text', code: "`a${'b'}`;" },
    { name: 'a template with trailing text', code: "`${'b'}a`;" },
    { name: 'a template over an unknown value', code: '`${x}`;' },
    { name: 'a template with two expressions', code: '`${a}${b}`;' },
    { name: 'a template without expressions', code: '`abc`;' },
    { name: 'a tagged template', code: "tag`${'a'}`;" },
    { name: '!! outside a test', code: 'const b = !!x;' },
    { name: '!! as an argument', code: 'f(!!x);' },
    { name: 'a single ! in a test', code: 'if (!x) {}' },
    { name: '!! under another unary', code: 'const n = -!!x;' },
    { name: '!! as a conditional branch', code: 'const v = a ? !!x : 1;' },
    { name: '!! of a wrapped operand stays', code: 'if (!(!x as boolean)) {}' },
    { name: 'Boolean assigned', code: 'const b = Boolean(x);' },
    {
      name: 'Boolean as an argument of a call in a test',
      code: 'if (f(Boolean(x))) {}',
    },
    {
      name: 'Boolean in a logical expression',
      code: 'const b = Boolean(x) && y;',
    },
    {
      name: 'Boolean as a conditional branch',
      code: 'const v = a ? Boolean(x) : 1;',
    },
    { name: 'Boolean under a non-! unary', code: 'const n = -Boolean(x);' },
    {
      name: 'Boolean as the update of a for loop',
      code: 'for (;; Boolean(x)) {}',
    },
  ],
  invalid: [
    {
      name: 'String of a string literal',
      code: "String('a');",
      errors: [
        { messageId: 'uselessCoercion', line: 1, column: 1, endColumn: 12 },
      ],
    },
    {
      name: 'String of a template literal',
      code: 'String(`a${b}`);',
      errors: error,
    },
    { name: 'String of typeof', code: 'String(typeof x);', errors: error },
    {
      name: 'String of a concatenation (left)',
      code: "String('a' + b);",
      errors: error,
    },
    {
      name: 'String of a concatenation (right)',
      code: "String(b + 'a');",
      errors: error,
    },
    { name: 'String of String', code: 'String(String(x));', errors: error },
    {
      name: 'String of a type-asserted literal',
      code: "String('a' as string);",
      errors: error,
    },
    {
      name: 'String with a comment inside',
      code: "String(/* c */ 'a');",
      errors: error,
    },
    { name: 'Number of a number literal', code: 'Number(1);', errors: error },
    { name: 'Number of a unary plus', code: 'Number(+x);', errors: error },
    {
      name: 'Number of a negative literal',
      code: 'Number(-1);',
      errors: error,
    },
    { name: 'Number of Number', code: 'Number(Number(x));', errors: error },
    {
      name: 'Boolean of a boolean literal',
      code: 'Boolean(true);',
      errors: error,
    },
    {
      name: 'Boolean of a not-expression',
      code: 'Boolean(!x);',
      errors: error,
    },
    {
      name: 'Boolean of a comparison',
      code: 'Boolean(a === b);',
      errors: error,
    },
    {
      name: 'Boolean of an in check',
      code: "Boolean('a' in o);",
      errors: error,
    },
    { name: 'Boolean of Boolean', code: 'Boolean(Boolean(x));', errors: error },
    {
      name: 'Boolean in an if test',
      code: 'if (Boolean(x)) {}',
      errors: error,
    },
    {
      name: 'Boolean in a while test',
      code: 'while (Boolean(x)) {}',
      errors: error,
    },
    {
      name: 'Boolean in a do-while test',
      code: 'do {} while (Boolean(x));',
      errors: error,
    },
    {
      name: 'Boolean in a for test',
      code: 'for (; Boolean(x); ) {}',
      errors: error,
    },
    {
      name: 'Boolean in a conditional test',
      code: 'const v = Boolean(x) ? 1 : 2;',
      errors: error,
    },
    { name: 'Boolean under !', code: 'const v = !Boolean(x);', errors: error },
    { name: 'a template over a string', code: "`${'a'}`;", errors: error },
    { name: 'a template over typeof', code: '`${typeof x}`;', errors: error },
    { name: '!! in an if test', code: 'if (!!x) {}', errors: error },
    { name: '!! in a while test', code: 'while (!!x) {}', errors: error },
    {
      name: '!! in a conditional test',
      code: 'const v = !!x ? 1 : 2;',
      errors: error,
    },
    {
      name: '!! in a test with a side-effecting operand keeps the call',
      code: 'if (!!f()) {}',
      errors: error,
    },
  ],
});
