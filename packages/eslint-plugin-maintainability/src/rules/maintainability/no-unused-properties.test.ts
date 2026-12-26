/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import * as espree from 'espree';
import { noUnusedProperties } from '../../rules/maintainability/no-unused-properties';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const unused = (name: string, variable = 'config') => ({
  messageId: 'unusedProperty' as const,
  data: { name, variable },
});

ruleTester.run('no-unused-properties', noUnusedProperties, {
  valid: [
    {
      name: 'every property is read',
      code: 'const config = { a: 1, b: 2 }; use(config.a, config.b);',
    },
    {
      name: 'a property read through a string subscript',
      code: "const config = { a: 1, b: 2 }; use(config.a, config['b']);",
    },
    {
      name: 'a property read through a template subscript',
      code: 'const config = { a: 1, b: 2 }; use(config.a, config[`b`]);',
    },
    {
      name: 'a computed string key that is read',
      code: "const config = { ['a']: 1, b: 2 }; use(config.a, config.b);",
    },
    {
      name: 'a string key that is read',
      code: "const config = { 'a-b': 1 }; use(config['a-b']);",
    },
    {
      name: 'a numeric key read through its string',
      code: "const config = { 1: 'x', a: 2 }; use(config['1'], config.a);",
    },
    {
      name: 'a read through optional chaining',
      code: 'const config = { a: 1, b: 2 }; use(config?.a, config?.b);',
    },
    {
      name: 'a read through type assertions',
      code: 'const config = { a: 1, b: 2 }; use((config as any).a, config!.b);',
    },
    {
      name: 'a read through a satisfies wrapper',
      code: 'const config = { a: 1, b: 2 }; use((config satisfies object).a, config.b);',
    },
    {
      name: 'an object wrapped in satisfies and as const',
      code: 'const config = { a: 1, b: 2 } as const satisfies object; use(config.a, config.b);',
    },
    {
      name: 'a read from a nested function',
      code: 'const config = { a: 1, b: 2 }; function f() { return config.a + config.b; }',
    },
    {
      name: 'a write counts as use',
      code: 'const config = { a: 1, b: 2 }; config.b = 3; use(config.a);',
    },
    {
      name: 'an object that is passed on',
      code: 'const config = { a: 1, b: 2 }; use(config.a); other(config);',
    },
    {
      name: 'an object that is returned',
      code: 'function f() { const config = { a: 1, b: 2 }; use(config.a); return config; }',
    },
    {
      name: 'an object that is exported by name',
      code: 'const config = { a: 1, b: 2 }; use(config.a); export { config };',
    },
    {
      name: 'an object that is the default export',
      code: 'const config = { a: 1, b: 2 }; use(config.a); export default config;',
    },
    {
      name: 'an object that is exported directly',
      code: 'export const config = { a: 1, b: 2 }; use(config.a);',
    },
    {
      name: 'an object that is destructured',
      code: 'const config = { a: 1, b: 2 }; use(config.a); const { b } = config;',
    },
    {
      name: 'an object that is spread',
      code: 'const config = { a: 1, b: 2 }; use(config.a, { ...config });',
    },
    {
      name: 'an object read through a dynamic key',
      code: 'const config = { a: 1, b: 2 }; use(config.a, config[key]);',
    },
    {
      name: 'an object read through a numeric key',
      code: 'const config = { a: 1, 0: 2 }; use(config.a, config[0]);',
    },
    {
      name: 'an object used as a key of another object',
      code: 'const config = { a: 1, b: 2 }; use(config.a, other[config]);',
    },
    {
      name: 'an object iterated with Object.keys',
      code: 'const config = { a: 1, b: 2 }; use(config.a, Object.keys(config));',
    },
    {
      name: 'an object tested with in',
      code: "const config = { a: 1, b: 2 }; use(config.a, 'b' in config);",
    },
    {
      name: 'an object that is never read',
      code: 'const config = { a: 1, b: 2 };',
    },
    {
      name: 'an object that is only passed on',
      code: 'const config = { a: 1, b: 2 }; use(config);',
    },
    {
      name: 'an object with a spread entry',
      code: 'const config = { ...base, a: 1, b: 2 }; use(config.a);',
    },
    {
      name: 'an object with a method that may use this',
      code: 'const config = { a: 1, f() { return this.b; }, b: 2 }; use(config.a, config.f());',
    },
    {
      name: 'an object with a function expression value',
      code: 'const config = { a: 1, f: function () { return this.b; }, b: 2 }; use(config.a, config.f());',
    },
    {
      name: 'an object with a getter',
      code: 'const config = { a: 1, get b() { return this.a; } }; use(config.b);',
    },
    {
      name: 'an object with a setter',
      code: 'const config = { a: 1, set b(v) { this.a = v; } }; use(config.a);',
    },
    {
      name: 'an object whose arrow values are not methods',
      code: 'const config = { a: () => 1, b: () => 2 }; use(config.a, config.b);',
    },
    {
      name: 'a property with a dynamic computed key is not judged',
      code: 'const config = { a: 1, [key]: 2 }; use(config.a);',
    },
    {
      name: 'the __proto__ key is not a property',
      code: 'const config = { __proto__: base, a: 1 }; use(config.a);',
    },
    {
      name: 'a file that calls eval',
      code: 'const config = { a: 1, b: 2 }; use(config.a); eval(code);',
    },
    {
      name: 'a let object',
      code: 'let config = { a: 1, b: 2 }; use(config.a);',
    },
    {
      name: 'a var object',
      code: 'var config = { a: 1, b: 2 }; use(config.a);',
    },
    {
      name: 'a destructuring declaration',
      code: 'const { a } = { a: 1, b: 2 }; use(a);',
    },
    {
      name: 'a declared const with no value',
      code: 'declare const config: { a: number; b: number }; use(config.a);',
    },
    {
      name: 'a loop variable',
      code: 'for (const config of list) { use(config.a); }',
    },
    { name: 'an array literal', code: 'const list = [1, 2]; use(list[0]);' },
    {
      name: 'a call result',
      code: 'const config = make({ a: 1, b: 2 }); use(config.a);',
    },
    {
      name: 'a property read on an unrelated object of the same name',
      code: 'const config = { a: 1, b: 2 }; function f(config) { return config.a; } use(f(config));',
    },
  ],
  invalid: [
    {
      name: 'one property is never read',
      code: 'const config = { a: 1, b: 2 }; use(config.a);',
      errors: [unused('b')],
    },
    {
      name: 'several properties are never read',
      code: 'const config = { a: 1, b: 2, c: 3 }; use(config.b);',
      errors: [unused('a'), unused('c')],
    },
    {
      name: 'a string key that is never read',
      code: "const config = { a: 1, 'b-c': 2 }; use(config.a);",
      errors: [unused('b-c')],
    },
    {
      name: 'a computed string key that is never read',
      code: "const config = { a: 1, ['b']: 2 }; use(config.a);",
      errors: [unused('b')],
    },
    {
      name: 'a numeric key that is never read',
      code: 'const config = { a: 1, 7: 2 }; use(config.a);',
      errors: [unused('7')],
    },
    {
      name: 'a read through a string subscript counts',
      code: "const config = { a: 1, b: 2 }; use(config['a']);",
      errors: [unused('b')],
    },
    {
      name: 'a shorthand property that is never read',
      code: 'const a = 1, b = 2; const config = { a, b }; use(config.a, a, b);',
      errors: [unused('b')],
    },
    {
      name: 'a read of a similarly named property on another object does not count',
      code: 'const config = { a: 1, b: 2 }; use(config.a, other.b);',
      errors: [unused('b')],
    },
    {
      name: 'a read inside a nested function',
      code: 'const config = { a: 1, b: 2 }; function f() { return config.a; }',
      errors: [unused('b')],
    },
    {
      name: 'a read through type assertions',
      code: 'const config = { a: 1, b: 2 }; use((config as any).a, config!.a);',
      errors: [unused('b')],
    },
    {
      name: 'a read through a type assertion and a non-null assertion together',
      code: 'const config = { a: 1, b: 2 }; use(((config as any)!).a);',
      errors: [unused('b')],
    },
    {
      name: 'an object wrapped in as const',
      code: 'const config = { a: 1, b: 2 } as const; use(config.a);',
      errors: [unused('b')],
    },
    {
      name: 'an object wrapped in satisfies',
      code: 'const config = { a: 1, b: 2 } satisfies object; use(config.a);',
      errors: [unused('b')],
    },
    {
      name: 'a property that is only written',
      code: 'const config = { a: 1, b: 2 }; config.a = 3;',
      errors: [unused('b')],
    },
    {
      name: 'arrow function values are not methods',
      code: 'const config = { a: () => 1, b: () => 2 }; use(config.a());',
      errors: [unused('b')],
    },
    {
      name: 'a nested const inside a function',
      code: 'function f() { const local = { a: 1, b: 2 }; return local.a; }',
      errors: [unused('b', 'local')],
    },
    {
      name: 'a comment inside the object',
      code: 'const config = { a: 1, /* the spare */ b: 2 }; use(config.a);',
      errors: [unused('b')],
    },
    {
      name: 'two objects are judged separately',
      code: 'const one = { a: 1, b: 2 }; const two = { a: 1, b: 2 }; use(one.a, two.b);',
      errors: [unused('b', 'one'), unused('a', 'two')],
    },
    {
      name: 'a module-level const in a module is not global',
      code: 'const config = { a: 1, b: 2 }; use(config.a);',
      languageOptions: { sourceType: 'module' as const },
      errors: [unused('b')],
    },
    {
      name: 'the report points at the property',
      code: 'const config = { a: 1, b: 2 }; use(config.a);',
      errors: [
        {
          messageId: 'unusedProperty' as const,
          line: 1,
          column: 24,
          endColumn: 28,
        },
      ],
    },
  ],
});

// RuleTester pins sourceType to module for TypeScript files; a script needs espree.
const scriptTester = new RuleTester({
  languageOptions: { parser: espree, ecmaVersion: 2022, sourceType: 'script' },
});

scriptTester.run('no-unused-properties (script)', noUnusedProperties, {
  valid: [
    {
      name: 'a global const of a script is visible to other scripts',
      code: 'const config = { a: 1, b: 2 }; use(config.a);',
      filename: 'a.js',
    },
  ],
  invalid: [],
});
