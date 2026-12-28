import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferDirectIteration } from '../rules/prefer-direct-iteration';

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

ruleTester.run('prefer-direct-iteration', preferDirectIteration, {
  valid: [
    { name: 'direct set', code: 'for (const x of new Set(a)) use(x);' },
    {
      name: 'map keys is not the default',
      code: 'for (const k of new Map(a).keys()) use(k);',
    },
    {
      name: 'map values is not the default',
      code: 'for (const v of new Map(a).values()) use(v);',
    },
    {
      name: 'array keys is not the default',
      code: 'for (const i of [1, 2].keys()) use(i);',
    },
    {
      name: 'array entries is not the default',
      code: 'for (const [i, v] of [1, 2].entries()) use(i, v);',
    },
    {
      name: 'unknown receiver',
      code: 'for (const x of thing.values()) use(x);',
    },
    {
      name: 'arguments present',
      code: 'for (const x of new Set(a).values(1)) use(x);',
    },
    {
      name: 'optional call',
      code: 'for (const x of new Set(a)?.values()) use(x);',
    },
    {
      name: 'shadowed Set',
      code: 'class Set { values() { return []; } }\nfor (const x of new Set().values()) use(x);',
    },
    { name: 'spread of a map keys', code: 'const a = [...new Map(m).keys()];' },
    { name: 'object spread', code: 'const o = { ...new Set(a).values() };' },
    { name: 'not a consuming argument', code: 'f(new Set(a).values());' },
    {
      name: 'second Array.from argument',
      code: 'Array.from(other, new Set(a).values());',
    },
    {
      name: 'destructured binding',
      code: 'const [map] = [new Set(a)];\nfor (const x of map.values()) use(x);',
    },
    {
      name: 'unknown annotation',
      code: 'declare const items: string[] | Items;\nconst a = [...items.values()];',
    },
  ],
  invalid: [
    {
      name: 'BigInt64Array instance',
      code: 'for (const v of new BigInt64Array(a).values()) use(v);',
      output: 'for (const v of new BigInt64Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'BigUint64Array instance',
      code: 'for (const v of new BigUint64Array(a).values()) use(v);',
      output: 'for (const v of new BigUint64Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Float16Array instance',
      code: 'for (const v of new Float16Array(a).values()) use(v);',
      output: 'for (const v of new Float16Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Float32Array instance',
      code: 'for (const v of new Float32Array(a).values()) use(v);',
      output: 'for (const v of new Float32Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Float64Array instance',
      code: 'for (const v of new Float64Array(a).values()) use(v);',
      output: 'for (const v of new Float64Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Int16Array instance',
      code: 'for (const v of new Int16Array(a).values()) use(v);',
      output: 'for (const v of new Int16Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Int32Array instance',
      code: 'for (const v of new Int32Array(a).values()) use(v);',
      output: 'for (const v of new Int32Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Uint16Array instance',
      code: 'for (const v of new Uint16Array(a).values()) use(v);',
      output: 'for (const v of new Uint16Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Uint32Array instance',
      code: 'for (const v of new Uint32Array(a).values()) use(v);',
      output: 'for (const v of new Uint32Array(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Uint8ClampedArray instance',
      code: 'for (const v of new Uint8ClampedArray(a).values()) use(v);',
      output: 'for (const v of new Uint8ClampedArray(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'string-subscript method',
      code: 'for (const v of new Set(a)["values"]()) use(v);',
      output: 'for (const v of new Set(a)) use(v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'string-subscript factory',
      code: 'Array["from"](new Set(a).values(), double);',
      output: 'Array["from"](new Set(a), double);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'set values',
      code: 'for (const x of new Set(a).values()) use(x);',
      output: 'for (const x of new Set(a)) use(x);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'set keys',
      code: 'for (const x of new Set(a).keys()) use(x);',
      output: 'for (const x of new Set(a)) use(x);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'map entries',
      code: 'for (const [k, v] of new Map(a).entries()) use(k, v);',
      output: 'for (const [k, v] of new Map(a)) use(k, v);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'array literal values',
      code: 'for (const x of [1, 2, 3].values()) use(x);',
      output: 'for (const x of [1, 2, 3]) use(x);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'spread of set values',
      code: 'const a = [...new Set(b).values()];',
      output: 'const a = [...new Set(b)];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'call argument spread',
      code: 'f(...new Set(a).values());',
      output: 'f(...new Set(a));',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'constructor argument',
      code: 'const m = new Map(new Map(a).entries());',
      output: 'const m = new Map(new Map(a));',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Array.from with a mapper',
      code: 'Array.from(new Set(a).values(), double);',
      output: 'Array.from(new Set(a), double);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Promise.all',
      code: 'Promise.all([p].values());',
      output: 'Promise.all([p]);',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'yield delegate',
      code: 'function* g() { yield* new Set(a).values(); }',
      output: 'function* g() { yield* new Set(a); }',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'const initializer',
      code: 'const set = new Set(a);\nObject.fromEntries(new Map(set).entries());',
      output: 'const set = new Set(a);\nObject.fromEntries(new Map(set));',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'annotated parameter',
      code: 'function f(a: string[]) { return [...a.values()]; }',
      output: 'function f(a: string[]) { return [...a]; }',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'asserted receiver keeps parentheses',
      code: 'const a = [...(foo as string[]).values()];',
      output: 'const a = [...(foo as string[])];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'URLSearchParams',
      code: 'const a = [...new URLSearchParams().entries()];',
      output: 'const a = [...new URLSearchParams()];',
      errors: [{ messageId: 'preferDirect' }],
    },
  ],
});

ruleTester.run('prefer-direct-iteration (branches)', preferDirectIteration, {
  valid: [
    {
      name: 'keyof annotation',
      code: 'declare const a: keyof T;\nconst out = [...a.values()];',
    },
    {
      name: 'qualified type name',
      code: 'declare const a: NS.Array;\nconst out = [...a.values()];',
    },
    {
      name: 'keyword type',
      code: 'declare const a: string;\nconst out = [...a.values()];',
    },
    {
      name: 'a local type named Set',
      code: 'interface Set {}\ndeclare const a: Set;\nconst out = [...a.values()];',
    },
    {
      name: 'too long a const chain',
      code: 'const a0 = [1];\nconst a1 = a0;\nconst a2 = a1;\nconst a3 = a2;\nconst a4 = a3;\nconst a5 = a4;\nconst a6 = a5;\nconst a7 = a6;\nconst out = [...a7.values()];',
    },
    {
      name: 'unknown constructor',
      code: 'const out = [...new Bag().values()];',
    },
    { name: 'unknown function', code: 'const out = [...bag().values()];' },
    {
      name: 'not a factory method',
      code: 'const out = [...Array.isArray(x).values()];',
    },
    {
      name: 'factory on another object',
      code: 'const out = [...Object.from(x).values()];',
    },
    {
      name: 'unknown method name',
      code: 'const out = [...Array[m](x).values()];',
    },
    {
      name: 'factory used as a constructor',
      code: 'const out = [...new Array.from(x).values()];',
    },
    {
      name: 'method of a member',
      code: 'const out = [...a.b.from(x).values()];',
    },
    {
      name: 'a function',
      code: 'function g() {}\nconst out = [...g.values()];',
    },
    {
      name: 'an import',
      code: 'import s from "s";\nconst out = [...s.values()];',
    },
    { name: 'a let', code: 'let a = [1];\nconst out = [...a.values()];' },
    {
      name: 'a const without an initializer',
      code: 'declare const a;\nconst out = [...a.values()];',
    },
    { name: 'a member expression', code: 'const out = [...a.b.values()];' },
    {
      name: 'member constructor is not a copy',
      code: 'new ns.Set(new Set(a).values());',
    },
    { name: 'computed consumer name', code: 'Array[m](new Set(a).values());' },
    {
      name: 'two arguments to fromEntries',
      code: 'Object.fromEntries(new Map(a).entries(), extra);',
    },
    {
      name: 'a plain yield',
      code: 'function* g() { yield new Set(a).values(); }',
    },
  ],
  invalid: [
    {
      name: 'a built-in type annotation',
      code: 'declare const a: Set<string>;\nconst out = [...a.values()];',
      output: 'declare const a: Set<string>;\nconst out = [...a];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'readonly annotation',
      code: 'declare const a: readonly string[];\nconst out = [...a.values()];',
      output: 'declare const a: readonly string[];\nconst out = [...a];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'union annotation',
      code: 'declare const a: string[] | number[];\nconst out = [...a.values()];',
      output: 'declare const a: string[] | number[];\nconst out = [...a];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'non-null receiver',
      code: 'const out = [...new Set(a)!.values()];',
      output: 'const out = [...new Set(a)!];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'angle-bracket assertion',
      code: 'const out = [...(<string[]>x).values()];',
      output: 'const out = [...(<string[]>x)];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'as const falls back to the expression',
      code: 'const out = [...([1] as const).values()];',
      output: 'const out = [...([1] as const)];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Array() call',
      code: 'const out = [...Array(3).values()];',
      output: 'const out = [...Array(3)];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'Array.of',
      code: 'const out = [...Array.of(1).values()];',
      output: 'const out = [...Array.of(1)];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'typed array factory',
      code: 'const out = [...Uint8Array.from(x).values()];',
      output: 'const out = [...Uint8Array.from(x)];',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'typed array from consumer',
      code: 'Uint8Array.from(new Set(a).values());',
      output: 'Uint8Array.from(new Set(a));',
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'parenthesised method is not cut',
      code: 'const out = [...(new Set(a).values)()];',
      output: null,
      errors: [{ messageId: 'preferDirect' }],
    },
    {
      name: 'a comment inside the call',
      code: 'const out = [...new Set(a).values(/* c */)];',
      output: null,
      errors: [{ messageId: 'preferDirect' }],
    },
  ],
});
