import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { newForBuiltins } from '../rules/new-for-builtins';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('new-for-builtins', newForBuiltins, {
  valid: [
    { name: 'new Map', code: 'const m = new Map();' },
    { name: 'new Error', code: "const e = new Error('x');" },
    { name: 'new Date', code: 'const d = new Date();' },
    { name: 'String call', code: 'const s = String(value);' },
    { name: 'Number call', code: 'const n = Number(value);' },
    { name: 'Boolean call', code: 'const b = Boolean(value);' },
    { name: 'Symbol call', code: "const s = Symbol('x');" },
    { name: 'BigInt call', code: 'const n = BigInt(1);' },
    { name: 'member call', code: 'const m = a.Map();' },
    { name: 'unrelated function', code: 'const x = Foo();' },
    { name: 'new Object', code: 'const o = new Object();' },
    { name: 'new user class', code: 'const x = new String2();' },
  ],
  invalid: [
    {
      name: 'Map',
      code: 'const m = Map();',
      output: 'const m = new Map();',
      errors: [{ messageId: 'enforceNew' }],
    },
    {
      name: 'Set with arg',
      code: 'const s = Set([1]);',
      output: 'const s = new Set([1]);',
      errors: [{ messageId: 'enforceNew' }],
    },
    {
      name: 'Error',
      code: "const e = Error('x');",
      output: "const e = new Error('x');",
      errors: [{ messageId: 'enforceNew' }],
    },
    {
      name: 'Promise',
      code: 'const p = Promise(fn);',
      output: 'const p = new Promise(fn);',
      errors: [{ messageId: 'enforceNew' }],
    },
    {
      name: 'Uint8Array',
      code: 'const a = Uint8Array(4);',
      output: 'const a = new Uint8Array(4);',
      errors: [{ messageId: 'enforceNew' }],
    },
    {
      name: 'Object',
      code: 'const o = Object();',
      output: 'const o = new Object();',
      errors: [{ messageId: 'enforceNew' }],
    },
    {
      name: 'new String',
      code: 'const s = new String(value);',
      output: 'const s = String(value);',
      errors: [{ messageId: 'disallowNew' }],
    },
    {
      name: 'new Number',
      code: 'const n = new Number(value);',
      output: 'const n = Number(value);',
      errors: [{ messageId: 'disallowNew' }],
    },
    {
      name: 'new Boolean',
      code: 'const b = new Boolean(value);',
      output: 'const b = Boolean(value);',
      errors: [{ messageId: 'disallowNew' }],
    },
    {
      name: 'new Symbol',
      code: "const s = new Symbol('x');",
      output: "const s = Symbol('x');",
      errors: [{ messageId: 'disallowNew' }],
    },
    {
      name: 'new BigInt',
      code: 'const n = new BigInt(1);',
      output: 'const n = BigInt(1);',
      errors: [{ messageId: 'disallowNew' }],
    },
    {
      name: 'Date call',
      code: 'const d = Date();',
      output: 'const d = String(new Date());',
      errors: [{ messageId: 'dateString' }],
    },
    {
      name: 'Date call with argument is reported without a fix',
      code: 'const d = Date(0);',
      output: null,
      errors: [{ messageId: 'dateString' }],
    },
  ],
});
