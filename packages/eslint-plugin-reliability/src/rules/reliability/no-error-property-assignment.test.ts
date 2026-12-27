/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noErrorPropertyAssignment } from './no-error-property-assignment';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-error-property-assignment', noErrorPropertyAssignment, {
  valid: [
    {
      name: 'an optional call to Error may not construct anything',
      code: "const e = Error?.('x'); e.name = 'y';",
    },
    {
      name: 'allows: let e = new Error(); e = {}; function f() { e = new Error(); } e.name = "x";',
      code: 'let e = new Error(); e = {}; function f() { e = new Error(); } e.name = "x";',
    },
    { name: 'allows: error.name = "x";', code: 'error.name = "x";' },
    {
      name: 'allows: error = new Error(); error.name = name;',
      code: 'error = new Error(); error.name = name;',
    },
    {
      name: 'allows: const e = new Error(); e.message = "x"; e.code = 1;',
      code: 'const e = new Error(); e.message = "x"; e.code = 1;',
    },
    {
      name: 'allows: const e = new Error(); e.errors = [];',
      code: 'const e = new Error(); e.errors = [];',
    },
    {
      name: 'allows: const e = new Error(); e[key] = 1;',
      code: 'const e = new Error(); e[key] = 1;',
    },
    {
      name: 'allows: const e = new Error(); delete e.name; foo(e.stack);',
      code: 'const e = new Error(); delete e.name; foo(e.stack);',
    },
    {
      name: 'allows: const Error = X; const e = new Error(); e.name = "x";',
      code: 'const Error = X; const e = new Error(); e.name = "x";',
    },
    {
      name: 'allows: const e = factory?.(); e.name = "x";',
      code: 'const e = factory?.(); e.name = "x";',
    },
    {
      name: 'allows: const e = Error?.(); e.name = "x";',
      code: 'const e = Error?.(); e.name = "x";',
    },
    {
      name: 'allows: function f(e) { e.name = "x"; }',
      code: 'function f(e) { e.name = "x"; }',
    },
    {
      name: 'allows: const { error } = object; error.name = "x";',
      code: 'const { error } = object; error.name = "x";',
    },
    {
      name: 'allows: let e = new Error(); e = {}; e.name = "x";',
      code: 'let e = new Error(); e = {}; e.name = "x";',
    },
    {
      name: 'allows: var e = new Error(); var e = {}; e.name = "x";',
      code: 'var e = new Error(); var e = {}; e.name = "x";',
    },
    {
      name: 'allows: let e = new Error(); [e] = [{}]; e.name = "x";',
      code: 'let e = new Error(); [e] = [{}]; e.name = "x";',
    },
    {
      name: 'allows: let e = new Error(); ({ e } = {}); e.name = "x";',
      code: 'let e = new Error(); ({ e } = {}); e.name = "x";',
    },
    {
      name: 'allows: let e = new Error(); for (e of list) {} e.name = "x";',
      code: 'let e = new Error(); for (e of list) {} e.name = "x";',
    },
    {
      name: 'allows: let e = new Error(); e++; e.name = "x";',
      code: 'let e = new Error(); e++; e.name = "x";',
    },
    {
      name: 'allows: let e = new Error(); e ||= {}; e.name = "x";',
      code: 'let e = new Error(); e ||= {}; e.name = "x";',
    },
    {
      name: 'allows: let e = new Error(); c && (e = {}); e.name = "x";',
      code: 'let e = new Error(); c && (e = {}); e.name = "x";',
    },
    {
      name: 'allows: let e = new Error(); const o = e = {}; e.name = "x";',
      code: 'let e = new Error(); const o = e = {}; e.name = "x";',
    },
    {
      name: 'allows: let e = new Error("a"); function setup() { e = {}; } e.name = "x";',
      code: 'let e = new Error("a"); function setup() { e = {}; } e.name = "x";',
    },
    {
      name: 'allows: const e = new Error(); Object.assign(e, ...sources, other, { [key]: 1, message: "m" });',
      code: 'const e = new Error(); Object.assign(e, ...sources, other, { [key]: 1, message: "m" });',
    },
    {
      name: 'allows: const e = new Error(); Object?.assign(e, { name: "x" });',
      code: 'const e = new Error(); Object?.assign(e, { name: "x" });',
    },
    {
      name: 'allows: const e = new Error(); Object.assign?.(e, { name: "x" });',
      code: 'const e = new Error(); Object.assign?.(e, { name: "x" });',
    },
    {
      name: 'allows: const e = new Error(); Object.entries(e, { name: "x" }); Reflect.assign(e, { name: "x" });',
      code: 'const e = new Error(); Object.entries(e, { name: "x" }); Reflect.assign(e, { name: "x" });',
    },
    {
      name: 'allows: const Object = X; Object.assign(new Error(), { name: "x" });',
      code: 'const Object = X; Object.assign(new Error(), { name: "x" });',
    },
    {
      name: 'allows: const e = {}; Object.assign(e, { name: "x", ...rest });',
      code: 'const e = {}; Object.assign(e, { name: "x", ...rest });',
    },
    {
      name: 'allows: new Foo().name = "x"; foo().name = "y";',
      code: 'new Foo().name = "x"; foo().name = "y";',
    },
  ],
  invalid: [
    {
      name: 'reports: let e; if (c) { { e = new Error(); } e.name = "x"; }',
      code: 'let e; if (c) { { e = new Error(); } e.name = "x"; }',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: var e; for (e = new Error(); c; ) { e.name = "x"; }',
      code: 'var e; for (e = new Error(); c; ) { e.name = "x"; }',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: let e = new Error(); function f() { e = new TypeError(); } e.name = "x";',
      code: 'let e = new Error(); function f() { e = new TypeError(); } e.name = "x";',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: let e = new Error(); for (e of (e.name = "x", list)) {}',
      code: 'let e = new Error(); for (e of (e.name = "x", list)) {}',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: let e = new Error(); (e as any) = new TypeError(); e.name = "x";',
      code: 'let e = new Error(); (e as any) = new TypeError(); e.name = "x";',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: const e = new Error(); e.name = "x";',
      code: 'const e = new Error(); e.name = "x";',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: const e = Error("a"); e["stack"] = s;',
      code: 'const e = Error("a"); e["stack"] = s;',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: (new TypeError() as Error).cause = c;',
      code: '(new TypeError() as Error).cause = c;',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: const e = new Error() as Error; e.name = "x";',
      code: 'const e = new Error() as Error; e.name = "x";',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: const e = new AggregateError([]); e.errors = [];',
      code: 'const e = new AggregateError([]); e.errors = [];',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: new Error()[`stack`] = s;',
      code: 'new Error()[`stack`] = s;',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: const e = new Error(); e.name += "x";',
      code: 'const e = new Error(); e.name += "x";',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: const e = new Error(); e.name++;',
      code: 'const e = new Error(); e.name++;',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: let e; { e = new Error(); } e.name = "x";',
      code: 'let e; { e = new Error(); } e.name = "x";',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: let e = {}; e = new Error(); e.name = "x";',
      code: 'let e = {}; e = new Error(); e.name = "x";',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: let e = {}; if (c) { e = new Error(); e.name = "x"; }',
      code: 'let e = {}; if (c) { e = new Error(); e.name = "x"; }',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: for (const e = new Error(); c; ) { e.name = "x"; }',
      code: 'for (const e = new Error(); c; ) { e.name = "x"; }',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: let e = new Error("a"); function setup() { e = new Error("b"); } e.name = "x";',
      code: 'let e = new Error("a"); function setup() { e = new Error("b"); } e.name = "x";',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: let e = new Error(); { e = new AggregateError([]); } e.errors = [];',
      code: 'let e = new Error(); { e = new AggregateError([]); } e.errors = [];',
      errors: [{ messageId: 'errorProperty' }],
    },
    {
      name: 'reports: const e = new Error(); Object.assign(e, { name: "x" }, { stack() {}, ["cause"]: 1 });',
      code: 'const e = new Error(); Object.assign(e, { name: "x" }, { stack() {}, ["cause"]: 1 });',
      errors: [
        { messageId: 'errorProperty' },
        { messageId: 'errorProperty' },
        { messageId: 'errorProperty' },
      ],
    },
  ],
});
