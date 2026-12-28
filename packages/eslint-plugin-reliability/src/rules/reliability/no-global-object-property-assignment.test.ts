/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noGlobalObjectPropertyAssignment } from './no-global-object-property-assignment';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run(
  'no-global-object-property-assignment',
  noGlobalObjectPropertyAssignment,
  {
    valid: [
      { name: 'allows: foo(globalThis.x);', code: 'foo(globalThis.x);' },
      { name: 'allows: globalThis.x();', code: 'globalThis.x();' },
      { name: 'allows: globalThis = value;', code: 'globalThis = value;' },
      { name: 'allows: globalThis[key] = 1;', code: 'globalThis[key] = 1;' },
      { name: 'allows: delete globalThis.x;', code: 'delete globalThis.x;' },
      {
        name: 'allows: delete ((globalThis?.foo as number)!);',
        code: 'delete ((globalThis?.foo as number)!);',
      },
      {
        name: 'allows: const root = globalThis; root.foo = 1;',
        code: 'const root = globalThis; root.foo = 1;',
      },
      {
        name: 'allows: const window = {}; window.foo = 1;',
        code: 'const window = {}; window.foo = 1;',
      },
      {
        name: 'allows: function f(self) { self.foo = 1; }',
        code: 'function f(self) { self.foo = 1; }',
      },
      {
        name: 'allows: window.location.href = url;',
        code: 'window.location.href = url;',
      },
      { name: 'allows: this.foo = 1;', code: 'this.foo = 1;' },
      {
        name: 'allows: Object.assign(window, { a: 1 });',
        code: 'Object.assign(window, { a: 1 });',
      },
      {
        name: 'allows: x[globalThis.foo] = 1;',
        code: 'x[globalThis.foo] = 1;',
      },
      {
        name: 'allows: for (const a of window.list) {}',
        code: 'for (const a of window.list) {}',
      },
      {
        name: 'allows: global.fetch = mock;',
        code: 'global.fetch = mock;',
        filename: 'setup.test.ts',
      },
      {
        name: 'allows: class A extends B { m() { return this.#x + this.x; } #x = 1; }',
        code: 'class A extends B { m() { return this.#x + this.x; } #x = 1; }',
      },
    ],
    invalid: [
      {
        name: 'reports: globalThis.foo = 1;',
        code: 'globalThis.foo = 1;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: global["foo"] = 1;',
        code: 'global["foo"] = 1;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: window.foo ||= 1;',
        code: 'window.foo ||= 1;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: self.foo++;',
        code: 'self.foo++;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: --window[`foo`];',
        code: '--window[`foo`];',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: (globalThis.foo as number) = 1;',
        code: '(globalThis.foo as number) = 1;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: ((global.foo as number)!) ||= 1;',
        code: '((global.foo as number)!) ||= 1;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: (self.foo satisfies number)++;',
        code: '(self.foo satisfies number)++;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: globalThis!.foo = 1;',
        code: 'globalThis!.foo = 1;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: (globalThis as any).foo = 1;',
        code: '(globalThis as any).foo = 1;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: [window.a] = list;',
        code: '[window.a] = list;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: [...window.a] = list;',
        code: '[...window.a] = list;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: [window.a = 1] = list;',
        code: '[window.a = 1] = list;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: [, window.a] = list;',
        code: '[, window.a] = list;',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: ({ a: window.a } = value);',
        code: '({ a: window.a } = value);',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: ({ ...window.rest } = value);',
        code: '({ ...window.rest } = value);',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: for (window.a of list) {}',
        code: 'for (window.a of list) {}',
        errors: [{ messageId: 'globalAssignment' }],
      },
      {
        name: 'reports: for (window.a in object) {}',
        code: 'for (window.a in object) {}',
        errors: [{ messageId: 'globalAssignment' }],
      },
    ],
  },
);
