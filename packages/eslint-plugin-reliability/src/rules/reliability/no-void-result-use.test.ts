/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noVoidResultUse } from './no-void-result-use';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-void-result-use', noVoidResultUse, {
  valid: [
    { name: 'guarded statement', code: 'function f() {} ok && f();' },
    { name: 'ternary statement', code: 'function f() {} ok ? f() : 0;' },
    {
      name: 'guarded return',
      code: 'function f() {} function g() { return ok && f(); }',
    },
    {
      name: 'declare function has no body',
      code: 'declare function f(): void; const x = f();',
    },
    {
      name: 'void function called as statements twice (cache hit)',
      code: 'function f() { g(); }\nf();\nf();',
    },
    { name: 'statement call', code: 'function f() {} f();' },
    {
      name: 'returns value',
      code: 'function f() { return 1; } const x = f();',
    },
    { name: 'async', code: 'async function f() {} const x = f();' },
    { name: 'generator', code: 'function* f() {} const x = f();' },
    {
      name: 'expression-bodied arrow',
      code: 'const f = () => 1; const x = f();',
    },
    {
      name: 'return forward',
      code: 'function f() {} function g() { return f(); }',
    },
    {
      name: 'nested function return does not count',
      code: 'function f() { return 1; } const x = f();',
    },
    { name: 'unknown callee', code: 'const x = g();' },
    { name: 'member callee', code: 'const x = o.f();' },
    {
      name: 'reassigned',
      code: 'let f = () => {}; f = () => 1; const x = f();',
    },
    { name: 'optional call', code: 'function f() {} const x = f?.();' },
    { name: 'imported', code: 'import f from "x"; const x = f();' },
    { name: 'non-function const', code: 'const f = make(); const x = f();' },
    { name: 'destructured const', code: 'const { f } = o; const x = f();' },
    {
      name: 'expression statement in sequence',
      code: 'function f() {} (f(), 1);',
    },
    {
      name: 'await',
      code: 'function f() {} async function g() { await f(); }',
    },
  ],
  invalid: [
    {
      name: 'binary operand',
      code: 'function f() {} const y = f() + 1;',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'logical operand',
      code: 'function f() {} const y = f() || 1;',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'switch discriminant',
      code: 'function f() {} switch (f()) {}',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'for test',
      code: 'function f() {} for (; f(); ) {}',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'do-while test',
      code: 'function f() {} do {} while (f());',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'logical branch whose value is then used',
      code: 'function f() {} const y = ok && f();',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'ternary branch whose value is then used',
      code: 'function f() {} const y = ok ? f() : 1;',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'logical left operand as guard',
      code: 'function f() {} f() && ok;',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'assigned',
      code: 'function f() {} const x = f();',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'reassigned target',
      code: 'const f = () => {}; let x; x = f();',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'argument',
      code: 'function f() {} g(f());',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'new argument',
      code: 'const f = function () {}; new G(f());',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'member object',
      code: 'function f() {} f().x;',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'condition',
      code: 'function f() { return; } if (f()) {}',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'while condition',
      code: 'function f() {} while (f()) {}',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'ternary test',
      code: 'function f() {} const y = f() ? 1 : 2;',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'binary operand and logical',
      code: 'function f() {} const y = f() || 1;',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'non-null asserted',
      code: 'function f() {} const y = f()!;',
      errors: [{ messageId: 'voidResultUsed' }],
    },
    {
      name: 'inner function value return ignored',
      code: 'function f() { const g = () => 1; g(); } const x = f();',
      errors: [{ messageId: 'voidResultUsed' }],
    },
  ],
});
