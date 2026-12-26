/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessIteratorToArray } from '../../rules/maintainability/no-useless-iterator-to-array';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-useless-iterator-to-array', noUselessIteratorToArray, {
  valid: [
    {
      name: 'a user toArray on an unknown receiver',
      code: 'new Set(list.toArray());',
    },
    {
      name: 'a user collection that has values()',
      code: 'new Set(store.values().toArray());',
    },
    {
      name: 'a member receiver with values()',
      code: 'new Set(this.items.values().toArray());',
    },
    {
      name: 'a call result receiver',
      code: 'new Set(getItems().toArray());',
    },
    {
      name: 'a helper on an unknown receiver',
      code: 'new Set(it.map(f).toArray());',
    },
    {
      name: 'a helper on a user collection',
      code: 'new Set(store.values().map(f).toArray());',
    },
    {
      name: 'a method that is not an iterator source',
      code: 'new Set([1].entriesOf().toArray());',
    },
    {
      name: 'a static from on another class',
      code: 'new Set(Other.from(x).toArray());',
    },
    {
      name: 'a static from on a member',
      code: 'new Set(ns.Iterator.from(x).toArray());',
    },
    {
      name: 'a shadowed Iterator',
      code: 'const Iterator = make(); new Set(Iterator.from(x).toArray());',
    },
    {
      name: 'a shadowed Map receiver',
      code: 'class Map { values() {} } new Set(new Map().values().toArray());',
    },
    {
      name: 'a user class receiver',
      code: 'new Set(new Foo().values().toArray());',
    },
    {
      name: 'a member class receiver',
      code: 'new Set(new ns.Set().values().toArray());',
    },
    {
      name: 'toArray with an argument',
      code: 'new Set([1].values().toArray(1));',
    },
    {
      name: 'a computed method name is not static',
      code: 'new Set([1].values()[name]());',
    },
    {
      name: 'a computed toArray from a variable',
      code: 'new Set([1].values()[method]());',
    },
    {
      name: 'optional chaining before toArray',
      code: 'new Set([1]?.values().toArray());',
    },
    {
      name: 'an optional toArray call',
      code: 'new Set([1].values()?.toArray());',
    },
    {
      name: 'a non-collection constructor',
      code: 'new Foo([1].values().toArray());',
    },
    {
      name: 'a member constructor',
      code: 'new ns.Set([1].values().toArray());',
    },
    {
      name: 'two constructor arguments',
      code: 'new Map([1].values().toArray(), extra);',
    },
    {
      name: 'a shadowed Set constructor',
      code: 'class Set {} new Set([1].values().toArray());',
    },
    {
      name: 'an object spread of an array has different keys',
      code: 'x = { ...[1].values().toArray() };',
    },
    {
      name: 'a plain iterator without toArray',
      code: 'for (const x of [1].values()) {}',
    },
    {
      name: 'yield without delegation',
      code: 'function* g() { yield [1].values().toArray(); }',
    },
    {
      name: 'a for-of over an unknown receiver',
      code: 'for (const x of list.toArray()) {}',
    },
    {
      name: 'an array literal receiver is not an iterator',
      code: 'new Set([1].toArray());',
    },
    {
      name: 'toArray on a call that is not a method',
      code: 'new Set(toArray());',
    },
  ],
  invalid: [
    {
      name: 'new Set over array values',
      code: 'new Set([1, 2].values().toArray());',
      errors: [
        { messageId: 'uselessToArray', line: 1, column: 25, endColumn: 32 },
      ],
    },
    {
      name: 'new Map over Map entries',
      code: 'new Map(new Map().entries().toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'new WeakSet over Set values',
      code: 'new WeakSet(new Set(xs).values().toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'new WeakMap over keys',
      code: 'new WeakMap([].keys().toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'a string subscript on toArray and values',
      code: "new Set([1]['values']()['toArray']());",
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'a helper chain',
      code: 'new Set([1].values().map(f).filter(g).take(2).drop(1).flatMap(h).toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'Iterator.from',
      code: 'new Set(Iterator.from(source).toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'Iterator.from with a helper',
      code: 'new Set(Iterator.from(source).map(f).toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'array spread',
      code: 'x = [...[1].values().toArray()];',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'call spread',
      code: 'f(...[1].values().toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'new spread',
      code: 'new Foo(...[1].values().toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'for-of',
      code: 'for (const x of [1].values().toArray()) {}',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'for-await-of',
      code: 'async function f() { for await (const x of [1].values().toArray()) {} }',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'yield*',
      code: 'function* g() { yield* [1].values().toArray(); }',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'type assertions around the pieces',
      code: 'new Set(([1] as number[]).values().toArray() as number[]);',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'a call in the source is still evaluated',
      code: 'new Set([f()].values().toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
    {
      name: 'a comment inside the chain',
      code: 'new Set([1].values() /* lazy */ .toArray());',
      errors: [{ messageId: 'uselessToArray' }],
    },
  ],
});
