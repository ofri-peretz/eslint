/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noDoublePromiseSettle } from './no-double-promise-settle';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-double-promise-settle', noDoublePromiseSettle, {
  valid: [
    {
      name: 'single resolve',
      code: 'new Promise((resolve) => { resolve(1); });',
    },
    {
      name: 'return after first',
      code: 'new Promise((resolve, reject) => { if (a) { resolve(1); return; } reject(2); });',
    },
    {
      name: 'if else',
      code: 'new Promise((resolve, reject) => { if (a) resolve(1); else reject(2); });',
    },
    {
      name: 'return resolve',
      code: 'new Promise((resolve, reject) => { if (a) return resolve(1); reject(2); });',
    },
    {
      name: 'throw after',
      code: 'new Promise((resolve) => { if (a) { resolve(1); throw e; } resolve(2); });',
    },
    {
      name: 'not Promise',
      code: 'new Foo((resolve) => { resolve(1); resolve(2); });',
    },
    {
      name: 'shadowed Promise',
      code: 'const Promise = Foo; new Promise((resolve) => { resolve(1); resolve(2); });',
    },
    { name: 'executor not inline', code: 'new Promise(run);' },
    { name: 'two args', code: 'new Promise((r) => { r(1); r(2); }, x);' },
    {
      name: 'reassigned resolver',
      code: 'new Promise((resolve) => { resolve = f; resolve(1); resolve(2); });',
    },
    { name: 'expression body', code: 'new Promise((resolve) => resolve(1));' },
    {
      name: 'other call',
      code: 'new Promise((resolve) => { log(1); log(2); resolve(1); });',
    },
    { name: 'no params', code: 'new Promise(() => { foo(); foo(); });' },
    {
      name: 'destructured param',
      code: 'new Promise(({ a }) => { a(); a(); });',
    },
    {
      name: 'member call is not a resolver',
      code: 'new Promise((resolve) => { resolve(1); o.resolve(2); });',
    },
    {
      name: 'loop that settles then returns',
      code: 'new Promise((resolve) => { for (const x of xs) { if (x) { resolve(x); return; } } });',
    },
    {
      name: 'loop that settles then breaks',
      code: 'new Promise((resolve) => { while (a) { resolve(1); break; } });',
    },
    {
      name: 'exclusive switch cases',
      code: 'new Promise((resolve, reject) => { switch (k) { case 1: resolve(1); break; case 2: reject(2); break; default: reject(3); } });',
    },
    {
      name: 'catch after a settle with nothing that can throw',
      code: 'new Promise(async (resolve, reject) => { try { const r = await foo(); resolve(r); } catch (e) { reject(e); } });',
    },
    {
      name: 'resolve in try, reject in catch: the settle argument reads a property before it settles',
      code: 'new Promise((resolve, reject) => { try { resolve(obj.value); } catch (e) { reject(e); } });',
    },
    {
      name: 'resolve in try, reject in catch: the settle argument awaits and reads before it settles',
      code: 'new Promise((resolve, reject) => { (async () => { try { const r = await foo(); resolve(r.value); } catch (e) { reject(e); } })(); });',
    },
    {
      name: 'resolve in try, reject in catch: the settle argument is a call',
      code: 'new Promise((resolve, reject) => { try { resolve(compute(obj.value)); } catch (e) { reject(e); } });',
    },
    {
      name: 'same flag tested twice, exclusive',
      code: 'new Promise((resolve, reject) => { cb((err, v) => { if (err) reject(err); if (!err) resolve(v); }); });',
    },
    {
      name: 'same flag guarded by an early return',
      code: 'new Promise((resolve, reject) => { cb((err, v) => { if (err) reject(err); if (err) return; resolve(v); }); });',
    },
    {
      name: 'callback returns after rejecting',
      code: 'new Promise((resolve, reject) => { cb((err, v) => { if (err) return reject(err); resolve(v); }); });',
    },
    {
      name: 'conditional expression settles once',
      code: 'new Promise((resolve, reject) => { a ? resolve(1) : reject(2); });',
    },
    {
      name: 'finally settles once after a try that does not',
      code: 'new Promise((resolve) => { try { work(); } finally { resolve(1); } });',
    },
    {
      name: 'continue past a settle in a labelled loop',
      code: 'new Promise((resolve) => { outer: for (const x of xs) { for (const y of ys) { if (y) { resolve(y); break outer; } } } });',
    },
    {
      name: 'both branches exit',
      code: 'new Promise((resolve) => { if (a) { resolve(1); return; } else { resolve(2); return; } resolve(3); });',
    },
    {
      name: 'generator',
      code: 'new Promise(function* (resolve) { resolve(1); resolve(2); });',
    },
    {
      name: 'non-call argument',
      code: 'new Promise((resolve) => { resolve(1); (0, foo)(); });',
    },
    {
      name: 'do while that settles then returns',
      code: 'new Promise((resolve) => { do { if (a) { resolve(1); return; } } while (b); });',
    },
    {
      name: 'for loop that settles then breaks',
      code: 'new Promise((resolve) => { for (let i = 0; i < 3; i++) { resolve(i); break; } });',
    },
    {
      name: 'for in that settles then returns',
      code: 'new Promise((resolve) => { for (const k in o) { resolve(k); return; } });',
    },
    {
      name: 'endless loop that settles then breaks',
      code: 'new Promise((resolve) => { for (;;) { resolve(1); break; } while (true) { return; } });',
    },
    {
      name: 'labelled loops, break outer after settle',
      code: 'new Promise((resolve) => { a: b: while (x) { resolve(1); break a; } });',
    },
    {
      name: 'switch with default settles once',
      code: 'new Promise((resolve, reject) => { sw: switch (k) { case f(): resolve(1); break sw; default: reject(2); } });',
    },
    {
      name: 'try that returns before a settling finally',
      code: 'new Promise((resolve) => { try { return; } finally { resolve(1); } });',
    },
    {
      name: 'finally that returns',
      code: 'new Promise((resolve) => { try { resolve(1); } finally { return; } resolve(2); });',
    },
    {
      name: 'many conditions then a single settle',
      code: 'new Promise((resolve) => { if (a) log(); if (b) log(); if (c) log(); if (d) log(); if (e) log(); resolve(1); });',
    },
    {
      name: 'optional call settles once',
      code: 'new Promise((resolve) => { void resolve?.(1); });',
    },
    {
      name: 'nested executor with its own resolvers',
      code: 'new Promise((resolve) => { new Promise((r2) => { r2(1); }); resolve(1); });',
    },
    {
      name: 'catch after a settle followed only by a function value',
      code: 'new Promise((resolve, reject) => { try { resolve(); handler = () => foo(); } catch (e) { reject(e); } });',
    },
    {
      name: 'declarations and empty statements',
      code: 'new Promise((resolve) => { function f() {} class K {} ; resolve(1); });',
    },
    {
      name: 'throw before any settle',
      code: 'new Promise((resolve) => { try { throw e; } catch (x) { resolve(1); } });',
    },
    {
      name: 'endless do while that settles then breaks',
      code: 'new Promise((resolve) => { do { resolve(1); break; } while (true); });',
    },
    {
      name: 'destructured declaration',
      code: 'new Promise((resolve) => { const { a } = o; resolve(a); });',
    },
  ],
  invalid: [
    {
      name: 'two resolves',
      code: 'new Promise((resolve) => { resolve(1); resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'resolve then reject',
      code: 'new Promise((resolve, reject) => { resolve(1); reject(new Error("x")); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'branch falls through',
      code: 'new Promise(function (resolve, reject) { if (a) resolve(1); reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'second in return',
      code: 'new Promise((resolve, reject) => { resolve(1); return reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'nested block',
      code: 'new Promise((resolve) => { { resolve(1); } resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'else branch settles',
      code: 'new Promise((resolve, reject) => { if (a) { return; } else { resolve(1); } reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'callback rejects then resolves',
      code: 'new Promise((resolve, reject) => { cb((err, v) => { if (err) { reject(err); } resolve(v); }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settle in a deep nested if, then resolve',
      code: 'new Promise((resolve, reject) => { if (a) { if (b) { reject(1); } } resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'else branch only returns, if branch falls through',
      code: 'new Promise((resolve, reject) => { if (a) { reject(1); } else { return; } resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settle in a loop body, then after it',
      code: 'new Promise((resolve, reject) => { while (a) { reject(1); } resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settle repeated by the next iteration',
      code: 'new Promise((resolve) => { for (const x of xs) resolve(x); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'continue reaches the settle again',
      code: 'new Promise((resolve) => { for (const x of xs) { resolve(x); continue; } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'switch case falls through into another settle',
      code: 'new Promise((resolve, reject) => { switch (k) { case 1: resolve(1); case 2: reject(2); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'switch without default then settle after',
      code: 'new Promise((resolve, reject) => { switch (k) { case 1: resolve(1); break; } reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'finally settles after the try body did',
      code: 'new Promise((resolve, reject) => { try { reject(1); } finally { resolve(2); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'finally settles after a conditional settle',
      code: 'new Promise((resolve, reject) => { try { if (a) reject(1); } finally { resolve(2); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'true positive: two resolves on the same path',
      code: 'new Promise((resolve) => { resolve(1); resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'true positive: reject in catch after a resolve that is followed by a throwing read',
      code: 'new Promise((resolve, reject) => { try { resolve(1); log(obj.value); } catch (e) { reject(e); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'catch after a settle followed by a call',
      code: 'new Promise(async (resolve, reject) => { try { const r = await foo(); resolve(); r(); } catch (e) { reject(e); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'catch after a settle followed by a property read',
      code: 'new Promise((resolve, reject) => { try { resolve(); use = obj.prop; } catch (e) { reject(e); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'catch after a settle followed by new',
      code: 'new Promise((resolve, reject) => { try { resolve(); use = new K(); } catch (e) { reject(e); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'catch after a settle followed by dynamic import',
      code: 'new Promise((resolve, reject) => { try { resolve(); import(name); } catch (e) { reject(e); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'catch after a settle followed by yield in a nested generator',
      code: 'new Promise((resolve, reject) => { run(async function* () { try { resolve(); yield 1; } catch (e) { reject(e); } }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'catch after a settle followed by throw',
      code: 'new Promise((resolve, reject) => { try { resolve(); throw e; } catch (x) { reject(x); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settle in a logical expression then again',
      code: 'new Promise((resolve, reject) => { a && resolve(1); reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'unrelated flags do not exclude each other',
      code: 'new Promise((resolve, reject) => { cb((a, b) => { if (a) reject(a); if (!b) resolve(b); }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'reassigned flag is not trusted',
      code: 'new Promise((resolve, reject) => { cb((err) => { if (err) reject(err); err = false; if (!err) resolve(1); }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'labelled break leaves a settled path',
      code: 'new Promise((resolve, reject) => { out: { if (a) { resolve(1); break out; } } reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'do while repeats a settle',
      code: 'new Promise((resolve) => { do { resolve(1); } while (a); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'for loop repeats a settle',
      code: 'new Promise((resolve) => { for (let i = 0; i < 2; i++) resolve(i); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'for loop with expression init and update',
      code: 'new Promise((resolve) => { for (i = 0; i < 2; i++) { resolve(i); } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'for in repeats a settle',
      code: 'new Promise((resolve, reject) => { for (const k in o) reject(k); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'endless loop breaks out settled, then settles again',
      code: 'new Promise((resolve, reject) => { for (;;) { if (a) { resolve(1); break; } } reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'continue to an outer label repeats the settle',
      code: 'new Promise((resolve) => { outer: for (const x of xs) { for (const y of ys) { resolve(y); continue outer; } } });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'labelled switch break then settle',
      code: 'new Promise((resolve, reject) => { sw: switch (k) { case 1: resolve(1); break sw; } reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settles inside await',
      code: 'new Promise(async (resolve, reject) => { await resolve(1); await reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settles inside void and a sequence',
      code: 'new Promise((resolve, reject) => { void resolve(1); (0, reject(2)); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settles through optional calls',
      code: 'new Promise((resolve, reject) => { resolve?.(1); reject?.(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settle inside an assignment and a declaration',
      code: 'new Promise((resolve, reject) => { x = resolve(1); const y = reject(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'settle as an argument of another call',
      code: 'new Promise((resolve, reject) => { log(resolve(1)); log(reject(2)); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'flag declared inside the callback is not trusted',
      code: 'new Promise((resolve, reject) => { cb(() => { const err = get(); if (err) reject(err); if (!err) resolve(1); }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'flag changed by an update is not trusted',
      code: 'new Promise((resolve, reject) => { cb((err) => { if (err) reject(err); err++; if (!err) resolve(1); }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'flag assigned by a for of is not trusted',
      code: 'new Promise((resolve, reject) => { cb((err) => { if (err) reject(err); for (err of xs) {} if (!err) resolve(1); }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'member condition is not tracked',
      code: 'new Promise((resolve, reject) => { cb((e) => { if (e.x) reject(e); if (!e.x) resolve(1); }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'same flag true on both branches',
      code: 'new Promise((resolve, reject) => { cb((err) => { if (err) reject(err); if (err) resolve(1); }); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'too many conditions to follow, already settled',
      code: 'new Promise((resolve) => { resolve(1); if (a) log(); if (b) log(); if (c) log(); if (d) log(); if (e) log(); resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'too many conditions to follow, some settled',
      code: 'new Promise((resolve) => { if (z) resolve(0); if (a) log(); if (b) log(); if (c) log(); if (d) log(); if (e) log(); resolve(2); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
    {
      name: 'nested executor settled twice',
      code: 'new Promise((resolve) => { new Promise((r2) => { r2(1); r2(2); }); resolve(1); });',
      errors: [{ messageId: 'doubleSettle' }],
    },
  ],
});
