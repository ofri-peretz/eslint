/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noAccessorRecursion } from './no-accessor-recursion';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const err = [{ messageId: 'recursion' as const }];

ruleTester.run('no-accessor-recursion', noAccessorRecursion, {
  valid: [
    {
      name: 'a dynamic computed key in a pattern is not the accessor key',
      code: 'class A { get x() { const { [k]: a } = this; return a; } }',
    },
    {
      name: 'a setter that only reads its own name is not recursion',
      code: 'class A { set x(v) { const y = this.x; } }',
    },
    {
      name: 'a private getter reading the public key of the same name',
      code: 'class A { get #x() { return this.x; } }',
    },
    {
      name: 'a public getter reading the private key of the same name',
      code: 'class A { get x() { return this.#x; } }',
    },
    {
      name: 'this used as a computed key is not a read of the accessor',
      code: 'class A { get x() { return o[this]; } }',
    },
    {
      name: 'a computed accessor key is not a name',
      code: 'class A { get [k]() { return this.k; } }',
    },
    {
      name: 'this at module level has no accessor',
      code: 'this.x;',
    },
    {
      name: 'a method named like the key is not an accessor',
      code: 'class A { x() { this.x = 1; } }',
    },
    {
      name: 'a method reading its own name',
      code: 'class A { x() { return this.x; } }',
    },
    {
      name: 'a plain function expression is no accessor',
      code: 'const f = function () { return this.x; };',
    },
    {
      name: 'an object method is no accessor',
      code: 'const o = { x() { return this.x; } };',
    },
    {
      name: 'a nested function declaration owns its this',
      code: 'class A { get x() { function inner() { return this.x; } return inner; } }',
    },
    {
      name: 'a setter that passes this along is not a write',
      code: 'class A { set x(v) { log(this); } }',
    },
    {
      name: 'getter reads a private backing field',
      code: 'class A { #x = 1; get x() { return this.#x; } }',
    },
    {
      name: 'getter reads another key',
      code: 'class A { get x() { return this._x; } }',
    },
    {
      name: 'private #x and string key x are different keys',
      code: 'class A { get x() { return this.#x; } #x = 1; }',
    },
    {
      name: 'public key read inside a private accessor',
      code: 'class A { get #x() { return this.x; } x = 1; }',
    },
    {
      name: 'a plain write in a getter dispatches to the setter',
      code: 'class A { get x() { this.x = 1; return 1; } set x(v) {} }',
    },
    {
      name: 'a destructured write target in a getter is a write',
      code: 'class A { get x() { [this.x] = [1]; ({ a: this.x } = { a: 1 }); [...this.x] = [1]; for (this.x of [1]) {} for (this.x in {}) {} [this.x = 1] = []; return 1; } }',
    },
    {
      name: 'a setter reads the getter',
      code: 'class A { get x() { return 1; } set x(v) { const y = this.x; void y; } }',
    },
    {
      name: 'a setter writes another key',
      code: 'class A { set x(v) { this._x = v; } }',
    },
    {
      name: 'a setter reads its own key as a call argument',
      code: 'class A { set x(v) { log(this.x, v); } }',
    },
    {
      name: 'a nested function has its own this',
      code: 'class A { get x() { return function () { return this.x; }; } }',
    },
    {
      name: 'a nested class field initialiser has its own this',
      code: 'class A { get x() { class B { y = this.x; } return B; } }',
    },
    {
      name: 'a static block has its own this',
      code: 'class A { get x() { class B { static { this.x; } } return B; } }',
    },
    {
      name: 'a method named like the key is not an accessor',
      code: 'class A { x() { return this.x; } }',
    },
    {
      name: 'a computed accessor key is unknown',
      code: 'class A { get [k]() { return this[k]; } }',
    },
    {
      name: 'a computed access with a dynamic key is unknown',
      code: 'class A { get x() { return this[key]; } }',
    },
    {
      name: 'this passed along is not a member access',
      code: 'class A { get x() { return f(this); } }',
    },
    {
      name: 'destructuring another key',
      code: 'class A { get x() { const { y } = this; return y; } }',
    },
    {
      name: 'a computed destructuring key is unknown',
      code: 'class A { get x() { const { [k]: y } = this; return y; } }',
    },
    {
      name: 'a rest element in destructuring is not a key',
      code: 'class A { get x() { const { ...rest } = this; return rest; } }',
    },
    {
      name: 'a destructured this from another expression',
      code: 'class A { get x() { const { x } = other; return x; } }',
    },
    {
      name: 'destructuring this into an array pattern',
      code: 'class A { get x() { const [x] = this; return x; } }',
    },
    {
      name: 'this inside a plain function is not an accessor',
      code: 'function f() { return this.x; }',
    },
    {
      name: 'object getter reading another key',
      code: 'const o = { get x() { return this.y; } };',
    },
    {
      name: 'a method on a getter key in an object',
      code: 'const o = { x() { return this.x; } };',
    },
    {
      name: 'the accessor value is not the enclosing function',
      code: 'class A { get x() { return 1; } y = function () { return this.x; }; }',
    },
    {
      name: 'a member read of another object',
      code: 'class A { get x() { return other.x; } }',
    },
    {
      name: 'this used as the right side of a write is a read of another key',
      code: 'class A { set x(v) { this.y = this.x2; } }',
    },
    {
      name: 'an object-literal value that is this.x is a read inside a setter',
      code: 'class A { set x(v) { const o = { a: this.x }; void o; } }',
    },
    {
      name: 'for-of over this.x in a setter reads it',
      code: 'class A { set x(v) { for (const a of this.x) { void a; } } }',
    },
  ],
  invalid: [
    {
      name: 'a string-literal accessor key names the same property',
      code: "class A { get 'x'() { return this.x; } }",
      errors: err,
    },
    {
      name: 'a statically computed accessor key names the same property',
      code: "class A { get ['x']() { return this.x; } }",
      errors: err,
    },
    {
      name: 'a string-literal key in a pattern reads the property',
      code: "class A { get x() { const { 'x': a } = this; return a; } }",
      errors: err,
    },
    {
      name: 'the report names the getter, the read and the key',
      code: 'class A { get x() { return this.x; } }',
      errors: [
        {
          messageId: 'recursion' as const,
          data: { kind: 'get', access: 'reads', name: 'x' },
        },
      ],
    },
    {
      name: 'the report names the setter, the write and the key',
      code: 'class A { set x(v) { this.x = v; } }',
      errors: [
        {
          messageId: 'recursion' as const,
          data: { kind: 'set', access: 'writes', name: 'x' },
        },
      ],
    },
    {
      name: 'a default value in a destructuring pattern reads the key',
      code: 'class A { get x() { const { a = this.x } = o; return a; } }',
      errors: err,
    },
    {
      name: 'a computed key in a destructuring pattern reads the key',
      code: 'class A { get x() { const { [this.x]: a } = o; return a; } }',
      errors: err,
    },
    {
      name: 'destructuring several keys from this',
      code: 'class A { get x() { const { y, x } = this; return y + x; } }',
      errors: err,
    },
    {
      name: 'destructuring the key first then another',
      code: 'class A { get x() { const { x, y } = this; return y + x; } }',
      errors: err,
    },
    {
      name: 'class getter returns its own key',
      code: 'class A { get x() { return this.x; } }',
      errors: err,
    },
    {
      name: 'string-key spelling is the same key',
      code: "class A { get x() { return this['x']; } }",
      errors: err,
    },
    {
      name: 'private getter reads itself',
      code: 'class A { get #x() { return this.#x; } }',
      errors: err,
    },
    {
      name: 'static getter reads itself',
      code: 'class A { static get x() { return this.x; } }',
      errors: err,
    },
    {
      name: 'object-literal getter',
      code: 'const o = { get x() { return this.x; } };',
      errors: err,
    },
    {
      name: 'an arrow function inside a getter shares this',
      code: 'class A { get x() { return [1].map(() => this.x); } }',
      errors: err,
    },
    {
      name: 'getter compound assignment reads first',
      code: 'class A { get x() { this.x += 1; return 1; } }',
      errors: err,
    },
    {
      name: 'getter update expression reads first',
      code: 'class A { get x() { this.x++; return 1; } }',
      errors: err,
    },
    {
      name: 'getter destructures its own key',
      code: 'class A { get x() { const { x } = this; return x; } }',
      errors: err,
    },
    {
      name: 'getter assigns to something using its own key',
      code: 'class A { get x() { y = this.x; return 1; } }',
      errors: err,
    },
    {
      name: 'a for-of over this.x in a getter reads it',
      code: 'class A { get x() { for (const a of this.x) { void a; } return 1; } }',
      errors: err,
    },
    {
      name: 'an object value this.x in a getter reads it',
      code: 'class A { get x() { return { a: this.x }; } }',
      errors: err,
    },
    {
      name: 'setter assigns its own key',
      code: 'class A { set x(v) { this.x = v; } }',
      errors: err,
    },
    {
      name: 'setter compound assignment',
      code: 'class A { set x(v) { this.x += v; } }',
      errors: err,
    },
    {
      name: 'setter update expression',
      code: 'class A { set x(v) { this.x++; } }',
      errors: err,
    },
    {
      name: 'setter writes through an array pattern',
      code: 'class A { set x(v) { [this.x] = v; } }',
      errors: err,
    },
    {
      name: 'setter writes through an object pattern',
      code: 'class A { set x(v) { ({ a: this.x } = v); } }',
      errors: err,
    },
    {
      name: 'setter writes through a rest element',
      code: 'class A { set x(v) { [...this.x] = v; } }',
      errors: err,
    },
    {
      name: 'setter writes through for-of',
      code: 'class A { set x(v) { for (this.x of v) {} } }',
      errors: err,
    },
    {
      name: 'setter writes through for-in',
      code: 'class A { set x(v) { for (this.x in v) {} } }',
      errors: err,
    },
    {
      name: 'setter writes through a default pattern',
      code: 'class A { set x(v) { [this.x = 1] = v; } }',
      errors: err,
    },
    {
      name: 'object-literal setter',
      code: 'const o = { set x(v) { this.x = v; } };',
      errors: err,
    },
  ],
});
