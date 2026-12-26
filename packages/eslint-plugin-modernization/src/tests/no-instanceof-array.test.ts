/**
 * Tests for no-instanceof-array rule
 * Prefer Array.isArray() over instanceof Array
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noInstanceofArray } from '../rules/no-instanceof-array';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

describe('no-instanceof-array', () => {
  describe('valid cases', () => {
    ruleTester.run('allow Array.isArray', noInstanceofArray, {
      valid: [
        // Using Array.isArray (correct)
        {
          name: 'Array.isArray works across realms',
          code: 'if (Array.isArray(value)) {}',
        },
        { code: 'const isArr = Array.isArray(arr);' },
        { code: 'Array.isArray(items) && items.length > 0' },
        // Other instanceof checks are fine
        { code: 'value instanceof Object' },
        { code: 'error instanceof Error' },
        { code: 'element instanceof HTMLElement' },
      ],
      invalid: [
        // instanceof Array should be flagged
        {
          name: 'instanceof Array is false for an array from another realm',
          code: 'if (value instanceof Array) {}',
          errors: [{ messageId: 'noInstanceofArray' }],
        },
        {
          code: 'const isArr = arr instanceof Array;',
          errors: [{ messageId: 'noInstanceofArray' }],
        },
        {
          code: 'items instanceof Array && items.length > 0',
          errors: [{ messageId: 'noInstanceofArray' }],
        },
        {
          code: 'return data instanceof Array;',
          errors: [{ messageId: 'noInstanceofArray' }],
        },
      ],
    });
  });

  // Found by the fidelity model (benchmarks/suites/fidelity/models/modernization):
  // the rule matched the NAME `Array`, so a file-bound `Array` reported and the
  // spelled-out global did not.
  describe('decides by binding, not by the name Array', () => {
    ruleTester.run('binding', noInstanceofArray, {
      valid: [
        {
          name: "an imported `Array` (effect's module) is not the built-in",
          code: "import { Array } from 'effect';\nconst isList = (v: unknown) => v instanceof Array;",
        },
        {
          name: 'a parameter named Array is not the built-in',
          code: 'const isOf = (v: unknown, Array: Function) => v instanceof Array;',
        },
        {
          name: 'Array on the left tests the constructor, not a value',
          code: 'const isCtor = (F: Function) => Array instanceof F;',
        },
      ],
      invalid: [
        {
          name: 'globalThis.Array is the same built-in',
          code: 'const isList = (v: unknown) => v instanceof globalThis.Array;',
          errors: [{ messageId: 'noInstanceofArray' }],
        },
      ],
    });
  });

  // Widened to cover unicorn/no-instanceof-builtins (loose strategy).
  describe('primitive wrappers and Function', () => {
    ruleTester.run('builtins', noInstanceofArray, {
      valid: [
        { name: 'typeof string', code: "const ok = typeof v === 'string';" },
        {
          name: 'Object stays an instanceof target',
          code: 'v instanceof Object',
        },
        { name: 'Map is a real class', code: 'v instanceof Map' },
        { name: 'Date is a real class', code: 'v instanceof Date' },
        {
          name: 'a local String class is not the built-in',
          code: 'class String {}\nconst ok = v instanceof String;',
        },
        {
          name: 'an imported Function is not the built-in',
          code: "import { Function } from 'effect';\nconst ok = v instanceof Function;",
        },
        {
          name: 'the wrapper on the left tests the constructor',
          code: 'const ok = String instanceof F;',
        },
        {
          name: 'allow silences the builtin check too',
          code: '// legacy\nconst ok = v instanceof Function;',
          options: [{ allow: ['legacy'] }],
        },
        {
          name: 'a non-instanceof operator is not tested',
          code: 'v === Array; v == String; v in Function;',
        },
        {
          name: 'a call as the right side is not decided',
          code: 'v instanceof getCtor()',
        },
        {
          name: 'a nested member is not decided',
          code: 'v instanceof a.b.Array',
        },
        {
          name: 'computed member is not decided',
          code: 'v instanceof globalThis[k]',
        },
        {
          name: 'member of another object is not the built-in',
          code: 'v instanceof lib.Array',
        },
        {
          name: 'a locally declared globalThis is not the global',
          code: 'const globalThis = { Array: Foo }; v instanceof globalThis.Array;',
        },
      ],
      invalid: [
        ...['String', 'Number', 'Boolean', 'BigInt', 'Symbol', 'Function'].map(
          (name) => ({
            name: `instanceof ${name}`,
            code: `const ok = v instanceof ${name};`,
            errors: [{ messageId: 'noInstanceofBuiltin' as const }],
          }),
        ),
        {
          name: 'globalThis.String is the same built-in',
          code: 'const ok = v instanceof globalThis.String;',
          errors: [{ messageId: 'noInstanceofBuiltin' }],
        },
        {
          name: 'an options object without allow allows nothing',
          code: '// Stryker was here\nconst ok = v instanceof Array;',
          options: [{}],
          errors: [{ messageId: 'noInstanceofArray' }],
        },
        {
          name: 'Array keeps its own message',
          code: 'const ok = v instanceof Array;',
          errors: [{ messageId: 'noInstanceofArray' }],
        },
      ],
    });
  });
  describe('strategy, include and exclude', () => {
    ruleTester.run('strict, include, exclude', noInstanceofArray, {
      valid: [
        { name: 'loose leaves Map alone', code: 'v instanceof Map;' },
        {
          name: 'strict leaves a locally declared Map alone',
          code: 'class Map {}\nv instanceof Map;',
          options: [{ strategy: 'strict' }],
        },
        {
          name: 'strict leaves Object alone',
          code: 'v instanceof Object;',
          options: [{ strategy: 'strict' }],
        },
        {
          name: 'strict leaves a DOM class alone',
          code: 'v instanceof HTMLElement;',
          options: [{ strategy: 'strict' }],
        },
        {
          name: 'exclude wins over strict',
          code: 'v instanceof Map;',
          options: [{ strategy: 'strict', exclude: ['Map'] }],
        },
        {
          name: 'exclude wins over the Array default',
          code: 'v instanceof Array;',
          options: [{ exclude: ['Array'] }],
        },
        {
          name: 'exclude wins over a wrapper',
          code: 'v instanceof String;',
          options: [{ exclude: ['String'] }],
        },
      ],
      invalid: [
        {
          name: 'strict reports Map',
          code: 'v instanceof Map;',
          options: [{ strategy: 'strict' }],
          errors: [{ messageId: 'noInstanceofRealm' }],
        },
        {
          name: 'strict reports an Error subclass',
          code: 'v instanceof TypeError;',
          options: [{ strategy: 'strict' }],
          errors: [{ messageId: 'noInstanceofRealm' }],
        },
        {
          name: 'strict reports a typed array',
          code: 'v instanceof Uint8Array;',
          options: [{ strategy: 'strict' }],
          errors: [{ messageId: 'noInstanceofRealm' }],
        },
        {
          name: 'strict reaches through globalThis',
          code: 'v instanceof globalThis.Date;',
          options: [{ strategy: 'strict' }],
          errors: [{ messageId: 'noInstanceofRealm' }],
        },
        {
          name: 'include adds one constructor under loose',
          code: 'v instanceof Promise;',
          options: [{ include: ['Promise'] }],
          errors: [{ messageId: 'noInstanceofRealm' }],
        },
        {
          name: 'include does not add the others',
          code: 'v instanceof Promise; v instanceof Map;',
          options: [{ include: ['Promise'] }],
          errors: [{ messageId: 'noInstanceofRealm', line: 1, column: 1 }],
        },
      ],
    });
  });
});
