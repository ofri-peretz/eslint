/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryGlobalThis } from '../../rules/maintainability/no-unnecessary-global-this';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const RESERVED_WORDS = [
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'function',
  'if',
  'import',
  'in',
  'instanceof',
  'new',
  'null',
  'return',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'typeof',
  'var',
  'void',
  'while',
  'with',
  'yield',
  'let',
  'static',
  'implements',
  'interface',
  'package',
  'private',
  'protected',
  'public',
];

const globals = {
  setTimeout: 'readonly',
  fetch: 'readonly',
  foo: 'writable',
  bar: 'readonly',
  baz: 'readonly',
  eval: 'readonly',
  $jq: 'readonly',
  _u: 'readonly',
  a1: 'readonly',
  'set-timeout': 'readonly',
  '1a': 'readonly',
  'a b': 'readonly',
  'a-': 'readonly',
  '-a': 'readonly',
  ...Object.fromEntries(RESERVED_WORDS.map((w) => [w, 'readonly' as const])),
} as const;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module', globals },
});

const error = [{ messageId: 'unnecessaryGlobalThis' as const }];

ruleTester.run('no-unnecessary-global-this', noUnnecessaryGlobalThis, {
  valid: [
    { name: 'a bare read is already direct', code: 'setTimeout(f);' },
    { name: 'an existence check in an if', code: 'if (globalThis.foo) {}' },
    {
      name: 'an existence check with a fallback',
      code: 'x = globalThis.foo ?? 1;',
    },
    { name: 'a negated existence check', code: 'x = !globalThis.foo;' },
    {
      name: 'a comparison against undefined',
      code: 'x = globalThis.foo === undefined;',
    },
    {
      name: 'a comparison against null on the left',
      code: 'x = null != globalThis.foo;',
    },
    {
      name: 'a comparison against a non-nullish value',
      code: 'x = globalThis.undeclared === 1;',
    },
    {
      name: 'an existence check in a while',
      code: 'while (globalThis.foo) {}',
    },
    {
      name: 'an existence check in a do-while',
      code: 'do {} while (globalThis.foo);',
    },
    {
      name: 'an existence check in a for',
      code: 'for (; globalThis.foo; ) {}',
    },
    {
      name: 'an existence check in a conditional',
      code: 'x = globalThis.foo ? 1 : 2;',
    },
    {
      name: 'a conditional branch is not a test',
      code: 'x = y ? 1 : globalThis.undeclared;',
    },
    { name: 'a read that is not a test', code: 'f(globalThis.undeclared);' },
    { name: 'an assignment is a write', code: 'globalThis.foo = 1;' },
    { name: 'an update is a write', code: 'globalThis.foo++;' },
    { name: 'a delete is a write', code: 'delete globalThis.foo;' },
    {
      name: 'a destructuring target is a write',
      code: '[globalThis.foo] = arr;',
    },
    {
      name: 'an object destructuring target is a write',
      code: '({ a: globalThis.foo } = o);',
    },
    { name: 'an optional member read', code: 'x = globalThis?.foo;' },
    { name: 'an optional chain on the read', code: 'x = globalThis.foo?.bar;' },
    { name: 'an optional call of the read', code: 'x = globalThis.foo?.();' },
    { name: 'a computed non-string key', code: 'x = globalThis[foo];' },
    { name: 'a computed numeric key', code: 'x = globalThis[1];' },
    {
      name: 'a key that is not an identifier',
      code: "x = globalThis['set-timeout'];",
    },
    { name: 'a reserved word key', code: 'x = globalThis.class;' },
    {
      name: 'eval called through globalThis is indirect',
      code: 'globalThis.eval(s);',
    },
    {
      name: 'a global not configured in scope',
      code: 'x = globalThis.unknownName;',
    },
    {
      name: 'a global shadowed by a module declaration',
      code: 'const fetch = 1; x = globalThis.fetch;',
    },
    {
      name: 'a shadowed globalThis',
      code: 'const globalThis = {}; x = globalThis.fetch;',
    },
    { name: 'a member that is not globalThis', code: 'x = window.fetch;' },
    ...RESERVED_WORDS.map((w) => ({
      name: `the reserved word ${w}`,
      code: `x = globalThis.${w};`,
    })),
    {
      name: 'a reserved word as a computed string key',
      code: "x = globalThis['class'];",
    },
    { name: 'a key with a dash', code: "x = globalThis['set-timeout'];" },
    { name: 'a key that starts with a digit', code: "x = globalThis['1a'];" },
    { name: 'a key with a space', code: "x = globalThis['a b'];" },
    { name: 'a key ending in a dash', code: "x = globalThis['a-'];" },
    { name: 'a key starting with a dash', code: "x = globalThis['-a'];" },
    {
      name: 'a template literal key is not a string literal',
      code: 'x = globalThis[`fetch`];',
    },
    { name: 'a compound assignment is a write', code: 'globalThis.foo += 1;' },
    { name: 'a logical assignment is a write', code: 'globalThis.foo ||= 1;' },
    { name: 'a prefix update is a write', code: '--globalThis.foo;' },
    {
      name: 'a null on the right of a loose equality',
      code: 'x = globalThis.bar == null;',
    },
    {
      name: 'a strict inequality against undefined',
      code: 'x = globalThis.bar !== undefined;',
    },
    {
      name: 'a null on the left of a loose equality',
      code: 'x = null == globalThis.bar;',
    },
    {
      name: 'undefined on the left of a strict inequality',
      code: 'x = undefined !== globalThis.bar;',
    },
    { name: 'a logical and', code: 'x = globalThis.bar && 1;' },
    { name: 'a logical or on the right', code: 'x = 1 || globalThis.bar;' },
    { name: 'a negation of a read', code: 'x = !globalThis.bar;' },
    {
      name: 'a global declared by a script function is not a built-in',
      code: 'function fetch() {} x = globalThis.fetch;',
      languageOptions: { sourceType: 'script' },
    },
    {
      name: 'a globalThis declared by a script var is a shadow',
      code: 'var globalThis = {}; x = globalThis.fetch;',
      languageOptions: { sourceType: 'script' },
    },
    {
      name: 'a globalThis shadowed by a parameter',
      code: 'function f(globalThis) { return globalThis.fetch; }',
    },
    { name: 'a member of this is not globalThis', code: 'x = this.fetch;' },
    {
      name: 'a nested member object is not globalThis',
      code: 'x = a.globalThis.fetch;',
    },
    {
      name: 'a var declared in a script is not a global',
      code: 'var v = 1; x = globalThis.v;',
      languageOptions: { sourceType: 'script' },
    },
  ],
  invalid: [
    {
      name: 'a plain function read',
      code: 'globalThis.setTimeout(f);',
      errors: error,
    },
    {
      name: 'a read used as a value',
      code: 'x = globalThis.fetch;',
      errors: error,
    },
    {
      name: 'a string-literal computed key',
      code: "x = globalThis['fetch'];",
      errors: error,
    },
    {
      name: 'a read in a call argument',
      code: 'f(globalThis.bar);',
      errors: error,
    },
    {
      name: 'a read in an object property',
      code: 'x = { a: globalThis.bar };',
      errors: error,
    },
    {
      name: 'a typeof read is not an existence check',
      code: "x = typeof globalThis.bar === 'function';",
      errors: error,
    },
    {
      name: 'a dollar-prefixed global',
      code: 'x = globalThis.$jq;',
      errors: error,
    },
    {
      name: 'an underscore-prefixed global',
      code: 'x = globalThis._u;',
      errors: error,
    },
    {
      name: 'a global with a digit',
      code: 'x = globalThis.a1;',
      errors: error,
    },
    {
      name: 'a computed string key for a dollar global',
      code: "x = globalThis['$jq'];",
      errors: error,
    },
    {
      name: 'the report names the global and spans the read',
      code: 'x = globalThis.fetch;',
      errors: [
        {
          messageId: 'unnecessaryGlobalThis',
          data: { name: 'fetch' },
          line: 1,
          column: 5,
          endColumn: 21,
        },
      ],
    },
    {
      name: 'a plain assignment right-hand side',
      code: 'y.z = globalThis.bar;',
      errors: error,
    },
    {
      name: 'a compound assignment right-hand side',
      code: 'y += globalThis.bar;',
      errors: error,
    },
    {
      name: 'a typeof read',
      code: 'x = typeof globalThis.bar;',
      errors: error,
    },
    { name: 'a negative read', code: 'x = -globalThis.bar;', errors: error },
    { name: 'a void read', code: 'x = void globalThis.bar;', errors: error },
    {
      name: 'a computed destructuring key is not a write',
      code: '({ [globalThis.bar]: a } = o);',
      errors: error,
    },
    {
      name: 'a destructuring default is not a write',
      code: '[a = globalThis.bar] = arr;',
      errors: error,
    },
    {
      name: 'a conditional consequent is not a test',
      code: 'x = y ? globalThis.bar : 1;',
      errors: error,
    },
    {
      name: 'a conditional alternate is not a test',
      code: 'x = y ? 1 : globalThis.bar;',
      errors: error,
    },
    {
      name: 'a for init is not a test',
      code: 'for (globalThis.bar; ; ) {}',
      errors: error,
    },
    {
      name: 'a for update is not a test',
      code: 'for (; ; globalThis.bar) {}',
      errors: error,
    },
    {
      name: 'an if body is not a test',
      code: 'if (a) { f(globalThis.bar); }',
      errors: error,
    },
    {
      name: 'a while body is not a test',
      code: 'while (a) { f(globalThis.bar); }',
      errors: error,
    },
    {
      name: 'a do-while body is not a test',
      code: 'do { f(globalThis.bar); } while (a);',
      errors: error,
    },
    {
      name: 'an arithmetic comparison is not an existence check',
      code: 'x = globalThis.bar < null;',
      errors: error,
    },
    {
      name: 'an equality against a number',
      code: 'x = globalThis.bar === 0;',
      errors: error,
    },
    {
      name: 'an equality against a non-nullish literal on the left',
      code: "x = 'a' == globalThis.bar;",
      errors: error,
    },
    {
      name: 'an equality against an identifier',
      code: 'x = globalThis.bar === y;',
      errors: error,
    },
    {
      name: 'an equality against a non-undefined identifier on the left',
      code: 'x = y !== globalThis.bar;',
      errors: error,
    },
    {
      name: 'an equality against two reads',
      code: 'x = globalThis.bar === globalThis.baz;',
      errors: [error[0], error[0]],
    },
    {
      name: 'a member of a global read',
      code: 'x = globalThis.bar.baz;',
      errors: error,
    },
    {
      name: 'a call of a global read',
      code: 'globalThis.bar();',
      errors: error,
    },
    {
      name: 'a new of a global read',
      code: 'new globalThis.bar();',
      errors: error,
    },
    {
      name: 'a call argument of a different callee',
      code: 'g(globalThis.eval);',
      errors: error,
    },
    {
      name: 'a script-mode builtin',
      code: 'x = globalThis.fetch;',
      languageOptions: { sourceType: 'script' },
      errors: error,
    },
    {
      name: 'a computed access through a shadow-free scope',
      code: 'function f() { return globalThis.fetch; }',
      errors: error,
    },
    {
      name: 'eval as a value is not called',
      code: 'f(globalThis.eval);',
      errors: error,
    },
  ],
});
