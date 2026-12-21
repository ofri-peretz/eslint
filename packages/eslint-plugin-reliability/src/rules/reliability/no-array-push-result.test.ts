/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noArrayPushResult } from './no-array-push-result';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-array-push-result', noArrayPushResult, {
  valid: [
    {
      name: 'router from a factory is not an array',
      code: 'function f() { const router = make(); return router.push(1); }',
    },
    { name: 'statement', code: 'list.push(x);' },
    { name: 'void', code: 'void list.push(x);' },
    { name: 'no args', code: 'const n = list.push();' },
    { name: 'member access', code: "router.push('/a').catch(f);" },
    { name: 'router push', code: "const p = router.push('/a');" },
    { name: 'this push', code: 'function f(x) { return this.push(x); }' },
    { name: 'object receiver', code: 'const o = {}; const n = o.push(x);' },
    { name: 'plain call', code: 'const n = push(x);' },
    { name: 'other method', code: 'const n = list.pop(x);' },
    { name: 'optional statement', code: 'list?.push(x);' },
    { name: 'process stdout', code: 'const ok = process.stdout.push(x);' },
    {
      // react-tabs src/helpers/propTypes.js:20
      name: 'helper forEach with an expression body',
      code: 'deepForEach(children, (listChild) => listTabs.push(listChild));',
    },
    {
      // react-redux-firebase src/utils/populate.js:149
      name: 'lodash forEach returning the push',
      code: 'forEach(list, (p) => { if (p.ok) { return out.push(p.a); } return out.push(p.b); });',
    },
    {
      name: 'method forEach returning the push',
      code: 'xs.forEach(function (x) { return out.push(x); });',
    },
    {
      // cote src/components/component.ts:63
      name: 'push compared with the first-item count',
      code: 'if (scans.push(scan) === 1) scan();',
    },
    {
      name: 'push compared with a number, reversed and negated',
      code: 'if (0 !== a.push(x) && 2 <= b.unshift(y)) {}',
    },
    { name: 'forEach body', code: 'xs.forEach((x) => out.push(x));' },
    {
      name: 'super push',
      code: 'class B extends Array { push(...xs) { const n = super.push(...xs); return n; } }',
    },
    {
      name: 'cast to promise',
      code: 'const p = q.push(f) as Promise<number>;',
    },
    { name: 'angle cast', code: 'const p = <Promise<number>>q.push(f);' },
    { name: 'ternary statement', code: 'c ? list.unshift(x) : list.push(x);' },
    { name: 'logical statement', code: 'ok || list.push(x);' },
    {
      name: 'sequence non-last',
      code: 'const n = (list.push(x), list.length);',
    },
  ],
  invalid: [
    {
      name: 'router built by Array() is an array',
      code: 'function f() { const router = Array(); return router.push(1); }',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'private array field',
      code: 'class A { #q = []; f(x) { return this.#q.push(x); } }',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'returned',
      code: 'function f(list, x) { return list.push(x); }',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'reduce',
      code: 'xs.reduce((acc, x) => acc.push(x), []);',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'assigned unshift',
      code: 'const n = list.unshift(x);',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'known array named router',
      code: 'const router = []; const n = router.push(x);',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'unshift on router',
      code: 'const n = router.unshift(x);',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'computed push on stream',
      code: "const n = stream['push'](x);",
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'map body',
      code: 'xs.map((x) => out.push(x));',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'computed callee is not a forEach',
      code: 'xs[k]((x) => out.push(x));',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'push compared with a non-number',
      code: 'const same = a.push(x) === other;',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'return of push in a map callback',
      code: 'xs.map((x) => { return out.push(x); });',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'return of push in a nested function inside forEach',
      code: 'xs.forEach((x) => { const g = () => { return out.push(x); }; use(g); });',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'forEach block return',
      code: 'xs.forEach((x) => { const n = out.push(x); g(n); });',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'arrow passed elsewhere',
      code: 'forEach((x) => out.push(x));',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'arrow assigned',
      code: 'const g = (x) => out.push(x);',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'cast to number',
      code: 'const n = list.push(x) as number;',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'ternary consumed',
      code: 'const n = c ? list.push(x) : 0;',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'logical consumed',
      code: 'const n = ok && list.push(x);',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'logical left',
      code: 'list.push(x) || f();',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'ternary test',
      code: 'list.push(x) ? a() : b();',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'sequence last returned',
      code: 'function f() { return r[t] = 1, list.push(t); }',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'non null',
      code: 'const n = list.push(x)!;',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'deep receiver',
      code: 'const n = a.b.c.push(x);',
      errors: [{ messageId: 'pushResult' }],
    },
    {
      name: 'call receiver',
      code: 'const n = get().push(x);',
      errors: [{ messageId: 'pushResult' }],
    },
  ],
});
