/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidPropertyDescriptor } from './no-invalid-property-descriptor';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-invalid-property-descriptor', noInvalidPropertyDescriptor, {
  valid: [
    {
      name: "allows: Object.defineProperty(o, 'p', {...rest});",
      code: "Object.defineProperty(o, 'p', {...rest});",
    },
    {
      name: 'allows: Object.defineProperty(o, k, {value: 1, writable: true});',
      code: 'Object.defineProperty(o, k, {value: 1, writable: true});',
    },
    {
      name: 'allows: Object.defineProperty(o, k, {get() {}, set: undefined});',
      code: 'Object.defineProperty(o, k, {get() {}, set: undefined});',
    },
    {
      name: 'allows: Object.defineProperty(o, k, desc);',
      code: 'Object.defineProperty(o, k, desc);',
    },
    {
      name: 'allows: Object.defineProperty(o, k);',
      code: 'Object.defineProperty(o, k);',
    },
    {
      name: 'allows: Object.defineProperty(...args);',
      code: 'Object.defineProperty(...args);',
    },
    { name: 'allows: Object.create(null);', code: 'Object.create(null);' },
    {
      name: 'allows: Object.create(null, descriptors);',
      code: 'Object.create(null, descriptors);',
    },
    {
      name: 'allows: Object.defineProperties(o, {a: make(), ...rest});',
      code: 'Object.defineProperties(o, {a: make(), ...rest});',
    },
    {
      name: 'allows: foo.defineProperty(o, k, 1);',
      code: 'foo.defineProperty(o, k, 1);',
    },
    {
      name: 'allows: defineProperty(o, k, 1);',
      code: 'defineProperty(o, k, 1);',
    },
    {
      name: 'allows: Object.assign(o, k, 1);',
      code: 'Object.assign(o, k, 1);',
    },
    {
      name: 'allows: const Object = {}; Object.defineProperty(o, k, 1);',
      code: 'const Object = {}; Object.defineProperty(o, k, 1);',
    },
    {
      name: 'allows: Object.defineProperty(o, k, {get: getter});',
      code: 'Object.defineProperty(o, k, {get: getter});',
    },
    {
      name: 'allows: Object.defineProperty(o, k, {get get() { return fn; }});',
      code: 'Object.defineProperty(o, k, {get get() { return fn; }});',
    },
  ],
  invalid: [
    {
      name: 'reports: const d = {get: 1}; Object.defineProperties(o, {p: d});',
      code: 'const d = {get: 1}; Object.defineProperties(o, {p: d});',
      errors: [{ messageId: 'nonCallable' }],
    },
    {
      name: "reports: const f = 'writeable'; Object.defineProperty(o, 'p', {[f]: true});",
      code: "const f = 'writeable'; Object.defineProperty(o, 'p', {[f]: true});",
      errors: [{ messageId: 'unknownField' }],
    },
    {
      name: "reports: Reflect.defineProperty(o, 'p', {get: undefined, writable: undefined});",
      code: "Reflect.defineProperty(o, 'p', {get: undefined, writable: undefined});",
      errors: [{ messageId: 'incompatible' }],
    },
    {
      name: 'reports: Object.defineProperty(o, k, {get() {}, value: 1});',
      code: 'Object.defineProperty(o, k, {get() {}, value: 1});',
      errors: [{ messageId: 'incompatible' }],
    },
    {
      name: 'reports: Reflect.defineProperty(o, k, {set: f, writable: true});',
      code: 'Reflect.defineProperty(o, k, {set: f, writable: true});',
      errors: [{ messageId: 'incompatible' }],
    },
    {
      name: "reports: Object['defineProperty'](o, k, 1);",
      code: "Object['defineProperty'](o, k, 1);",
      errors: [{ messageId: 'nonObject' }],
    },
    {
      name: 'reports: Object.defineProperty(o, k, {get: 1});',
      code: 'Object.defineProperty(o, k, {get: 1});',
      errors: [{ messageId: 'nonCallable' }],
    },
    {
      name: 'reports: Object.defineProperty(o, k, {set: {}});',
      code: 'Object.defineProperty(o, k, {set: {}});',
      errors: [{ messageId: 'nonCallable' }],
    },
    {
      name: 'reports: Object.defineProperty(o, k, {get: []});',
      code: 'Object.defineProperty(o, k, {get: []});',
      errors: [{ messageId: 'nonCallable' }],
    },
    {
      name: 'reports: Object.defineProperty(o, k, {writeable: true});',
      code: 'Object.defineProperty(o, k, {writeable: true});',
      errors: [{ messageId: 'unknownField' }],
    },
    {
      name: 'reports: Object.defineProperties(o, {a: {enumerble: true}});',
      code: 'Object.defineProperties(o, {a: {enumerble: true}});',
      errors: [{ messageId: 'unknownField' }],
    },
    {
      name: "reports: Object.create(null, {a: 'x'});",
      code: "Object.create(null, {a: 'x'});",
      errors: [{ messageId: 'nonObject' }],
    },
  ],
});

ruleTester.run(
  'no-invalid-property-descriptor (edges)',
  noInvalidPropertyDescriptor,
  {
    valid: [
      {
        name: 'leaves a const passed to a computed method as well',
        code: "const d = { value: 1, get() {} }; o[x](d); Object.defineProperty(o, 'a', d);",
      },
      {
        name: 'leaves a const held by a map nobody reads',
        code: "const d = { value: 1, get() {} }; const m = { k: d }; Object.defineProperty(o, 'a', d);",
      },
      {
        name: 'leaves a const also passed elsewhere',
        code: "const d = { value: 1, get() {} }; foo(d); Object.defineProperty(o, 'a', d);",
      },
      {
        name: 'leaves a const used before its declaration',
        code: "Object.defineProperty(o, 'a', d); const d = 1;",
      },
      {
        name: 'leaves an exported const',
        code: "export const d = { value: 1, get() {} }; Object.defineProperty(o, 'a', d);",
      },
      {
        name: 'leaves an alias of another binding',
        code: "const d = e; Object.defineProperty(o, 'a', d);",
      },
      {
        name: 'leaves a const that is changed',
        code: "const d = { value: 1 }; d.get = f; Object.defineProperty(o, 'a', d);",
      },
      {
        name: 'leaves a registry symbol lookup',
        code: "Object.defineProperty(o, 'a', Symbol.for);",
      },
      {
        name: 'leaves a member of an unknown object',
        code: "Object.defineProperty(o, 'a', foo.bar);",
      },
      {
        name: 'leaves a method on a nested owner',
        code: "a.Object.defineProperty(o, 'a', 1);",
      },
      {
        name: 'leaves a computed unknown method',
        code: "Object[x](o, 'a', 1);",
      },
      {
        name: 'skips methods and getters in a descriptor map',
        code: 'Object.create(q, { a() {}, get b() { return 1; } });',
      },
      {
        name: 'leaves a descriptor with an unknown key',
        code: "Object.defineProperty(o, 'a', { [k]: 1, value: 1, get() {} });",
      },
      {
        name: 'leaves a descriptor with another prototype',
        code: "Object.defineProperty(o, 'a', { __proto__: q, value: 1, get() {} });",
      },
      {
        name: 'leaves a descriptor with an object prototype',
        code: "Object.defineProperty(o, 'a', { __proto__: {}, value: 1, get() {} });",
      },
    ],
    invalid: [
      {
        name: 'looks through a non-null assertion',
        code: "Object.defineProperty(o, 'a', { value: 1, get() {} }!);",
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'follows a const passed with a type assertion',
        code: "const d = { value: 1, get() {} }; Object.defineProperty(o, 'a', (d as any));",
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'follows a const used through a descriptor map',
        code: "const d = { value: 1, get() {} }; const m = { k: d }; Object.create(q, m); Object.defineProperty(o, 'a', d);",
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'follows a const used in an inline descriptor map',
        code: "const d = { value: 1, get() {} }; Object.create(q, { k: d }); Object.defineProperty(o, 'a', d);",
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'reports a well-known symbol as a descriptor',
        code: "Object.defineProperty(o, 'a', Symbol.iterator);",
        errors: [{ messageId: 'nonObject' }],
      },
      {
        name: 'reports a computed well-known symbol',
        code: "Object.defineProperty(o, 'a', Symbol[x]);",
        errors: [{ messageId: 'nonObject' }],
      },
      {
        name: 'reports a template as a descriptor',
        code: "Object.defineProperty(o, 'a', `${x}`);",
        errors: [{ messageId: 'nonObject' }],
      },
      {
        name: 'reports a comparison as a descriptor',
        code: "Object.defineProperty(o, 'a', a === b);",
        errors: [{ messageId: 'nonObject' }],
      },
      {
        name: 'reports an update expression as a descriptor',
        code: "Object.defineProperty(o, 'a', x++);",
        errors: [{ messageId: 'nonObject' }],
      },
      {
        name: 'reports a negated unknown as a descriptor',
        code: "Object.defineProperty(o, 'a', -x);",
        errors: [{ messageId: 'nonObject' }],
      },
      {
        name: 'reports a shared descriptor once',
        code: "const d = { value: 1, get() {} }; Object.defineProperty(o, 'a', d); Object.defineProperty(o, 'a', d);",
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'names a symbol key as an unknown field',
        code: "Object.defineProperty(o, 'a', { [Symbol.iterator]: 1 });",
        errors: [{ messageId: 'unknownField' }],
      },
      {
        name: 'reads past a null prototype',
        code: "Object.defineProperty(o, 'a', { __proto__: null, value: 1, get() {} });",
        errors: [{ messageId: 'incompatible' }],
      },
      {
        name: 'treats a __proto__ method as an own field',
        code: "Object.defineProperty(o, 'a', { __proto__() {} });",
        errors: [{ messageId: 'unknownField' }],
      },
      {
        name: 'treats a computed __proto__ as an own field',
        code: "Object.defineProperty(o, 'a', { ['__proto__']: 1 });",
        errors: [{ messageId: 'unknownField' }],
      },
      {
        name: 'treats a shorthand __proto__ as an own field',
        code: "Object.defineProperty(o, 'a', { __proto__ });",
        errors: [{ messageId: 'unknownField' }],
      },
    ],
  },
);
