import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentBooleanName } from './consistent-boolean-name';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const errors = [{ messageId: 'violation' as const }];

ruleTester.run('consistent-boolean-name', consistentBooleanName, {
  valid: [
    { name: 'accepts: prefix is', code: 'const isReady = true;' },
    { name: 'accepts: prefix has', code: 'const hasReady = true;' },
    { name: 'accepts: prefix can', code: 'const canReady = true;' },
    { name: 'accepts: prefix should', code: 'const shouldReady = true;' },
    { name: 'accepts: prefix was', code: 'const wasReady = true;' },
    { name: 'accepts: prefix were', code: 'const wereReady = true;' },
    { name: 'accepts: prefix will', code: 'const willReady = true;' },
    { name: 'accepts: prefix did', code: 'const didReady = true;' },
    { name: 'accepts: prefix does', code: 'const doesReady = true;' },
    { name: 'accepts: prefix are', code: 'const areReady = true;' },
    { name: 'accepts: prefix have', code: 'const haveReady = true;' },
    { name: 'accepts: prefix needs', code: 'const needsReady = true;' },
    { name: 'accepts: prefix must', code: 'const mustReady = true;' },
    { name: 'accepts: prefix allows', code: 'const allowsReady = true;' },
    {
      name: 'accepts: constant and private prefix',
      code: 'const IS_DEV = true; const _isOn = false; const is = true;',
    },
    {
      name: 'accepts: non-boolean values',
      code: 'const a = 1; const b = x + y; const c = -x; const d = x || y; const e = x && !y; const f = g(); const h = a.Boolean(x); let i; const j: string = k;',
    },
    {
      name: 'accepts: mixed union',
      code: 'let a: boolean | string; let b: null | undefined;',
    },
    {
      name: 'accepts: destructuring',
      code: 'const { open } = props; const [on] = [true];',
    },
    {
      name: 'accepts: other functions',
      code: 'function f(a: string, b = 1, { c }: { c: boolean }, ...d: boolean[]) {} const g = () => 1; export default function () { return true; }',
    },
    {
      name: 'accepts: destructured default',
      code: 'function f({ a } = true) {}',
    },
    {
      name: 'accepts: assertion signature',
      code: 'function assertUser(x: unknown): asserts x is User {}',
    },
    {
      name: 'accepts: setter parameter',
      code: 'class A { set open(value: boolean) {} }',
    },
    {
      name: 'accepts: properties off by default',
      code: 'class A { open = true; close(): boolean { return true; } constructor(private on: boolean) {} } interface B { open: boolean; f(): boolean }',
    },
    {
      name: 'accepts: override members',
      code: 'class A extends B { override open = true; override ok(): boolean { return true; } }',
      options: [{ checkProperties: true }],
    },
    {
      name: 'accepts: setters, dynamic keys and non-booleans',
      code: 'class A { set open(v) {} [key] = true; name = 1; } interface B { set open(v: boolean); name: string; f(): void }',
      options: [{ checkProperties: true }],
    },
    {
      name: 'accepts: custom prefix',
      code: 'const okToGo = true;',
      options: [{ prefixes: ['ok'] }],
    },
    {
      name: 'accepts: ignored name',
      code: 'const debug = true;',
      options: [{ ignore: ['^debug$'] }],
    },
  ],
  invalid: [
    { name: 'reports: operator ==', code: 'const x = a == b;', errors },
    { name: 'reports: operator !=', code: 'const x = a != b;', errors },
    { name: 'reports: operator ===', code: 'const x = a === b;', errors },
    { name: 'reports: operator !==', code: 'const x = a !== b;', errors },
    { name: 'reports: operator <', code: 'const x = a < b;', errors },
    { name: 'reports: operator >', code: 'const x = a > b;', errors },
    { name: 'reports: operator <=', code: 'const x = a <= b;', errors },
    { name: 'reports: operator >=', code: 'const x = a >= b;', errors },
    { name: 'reports: operator in', code: 'const x = a in b;', errors },
    {
      name: 'reports: operator instanceof',
      code: 'const x = a instanceof b;',
      errors,
    },
    { name: 'reports: true literal', code: 'const open = true;', errors },
    {
      name: 'reports: prefix inside a longer word',
      code: 'const island = true;',
      errors,
    },
    { name: 'reports: constant', code: 'const DEBUG = true;', errors },
    { name: 'reports: negation', code: 'const x = !y;', errors },
    {
      name: 'reports: logical of booleans',
      code: 'const x = !y && z > 1;',
      errors,
    },
    { name: 'reports: Boolean call', code: 'const x = Boolean(y);', errors },
    { name: 'reports: annotation', code: 'let x: boolean;', errors },
    { name: 'reports: null union', code: 'let x: boolean | null;', errors },
    {
      name: 'reports: undefined union',
      code: 'let x: boolean | undefined;',
      errors,
    },
    {
      name: 'reports: function return type',
      code: 'function check(): boolean { return go(); }',
      errors,
    },
    {
      name: 'reports: type guard',
      code: 'function user(x: unknown): x is User { return go(x); }',
      errors,
    },
    {
      name: 'reports: concise arrow',
      code: 'const same = () => a === b;',
      errors,
    },
    {
      name: 'reports: function expression',
      code: 'const f = function (): boolean { return go(); };',
      errors,
    },
    {
      name: 'reports: parameter',
      code: 'function f(open: boolean) {}',
      errors,
    },
    {
      name: 'reports: defaulted arrow parameter',
      code: 'const f = (open = false) => 1;',
      errors,
    },
    {
      name: 'reports: class field',
      code: 'class A { open = true; }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: private field',
      code: 'class A { #open = true; }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: computed string key',
      code: "class A { ['open'] = true; }",
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: typed field',
      code: 'class A { open: boolean; }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: arrow field',
      code: 'class A { check = () => !x; }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: method',
      code: 'class A { check(): boolean { return go(); } }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: overload signature',
      code: 'class A { check(): boolean; }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: property signature',
      code: 'interface B { open: boolean }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: method signature',
      code: 'interface B { check(): boolean }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: parameter property',
      code: 'class A { constructor(private open: boolean) {} }',
      options: [{ checkProperties: true }],
      errors,
    },
    {
      name: 'reports: defaulted parameter property',
      code: 'class A { constructor(public open = true) {} }',
      options: [{ checkProperties: true }],
      errors,
    },
  ],
});
