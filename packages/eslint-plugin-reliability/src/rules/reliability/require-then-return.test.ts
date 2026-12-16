/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { requireThenReturn } from './require-then-return';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('require-then-return', requireThenReturn, {
  valid: [
    { name: 'expression body', code: 'p.then((x) => x + 1);' },
    { name: 'non-then call', code: 'p.map((x) => { log(x); });' },
    {
      name: 'plain function call named then',
      code: 'then((x) => { log(x); });',
    },
    {
      name: 'callback in second position',
      code: 'p.then(null, (e) => { log(e); });',
    },
    { name: 'identifier callback', code: 'p.then(handler);' },
    { name: 'no arguments', code: 'p.then();' },
    { name: 'dynamic property', code: 'p[name]((x) => { log(x); });' },
    {
      name: 'computed then with return',
      code: "p['then']((x) => { return x; });",
    },
    {
      name: 'if/else both return',
      code: 'p.then((x) => { if (x) { return 1; } else { return 2; } });',
    },
    {
      name: 'if-else-if chain ending in throw',
      code: 'p.then((x) => { if (x) return 1; else if (y) return 2; else throw e; });',
    },
    {
      name: 'infinite while loop',
      code: 'p.then(() => { while (true) { work(); } });',
    },
    {
      name: 'infinite for loop',
      code: 'p.then(() => { for (;;) { work(); } });',
    },
    {
      name: 'infinite loop that returns',
      code: 'p.then(() => { for (;;) { if (x) return 1; } });',
    },
    {
      name: 'do-while that returns',
      code: 'p.then(() => { do { return 1; } while (x); });',
    },
    {
      name: 'do-while forever',
      code: 'p.then(() => { do { work(); } while (true); });',
    },
    {
      name: 'switch with default, all return',
      code: 'p.then((x) => { switch (x) { case 1: return 1; default: return 2; } });',
    },
    {
      name: 'switch with default, fallthrough then throw',
      code: 'p.then((x) => { switch (x) { case 1: case 2: work(); default: throw e; } });',
    },
    {
      name: 'try returns, catch throws',
      code: 'p.then(() => { try { return a(); } catch (e) { throw e; } });',
    },
    {
      name: 'try returns, finally cleans up',
      code: 'p.then(() => { try { return a(); } finally { done(); } });',
    },
    {
      name: 'finally always throws',
      code: 'p.then(() => { try { work(); } finally { throw e; } });',
    },
    {
      name: 'labeled block that returns',
      code: 'p.then(() => { out: { return 1; } });',
    },
    {
      name: 'labeled infinite loop',
      code: 'p.then(() => { out: for (;;) { for (;;) { break; } } });',
    },
    {
      name: 'globalThis assignment in last callback',
      code: 'p.then((x) => { globalThis.x = x; });',
    },
    {
      name: 'globalThis assignment, void',
      code: 'void p.then((x) => { globalThis.x = x; });',
    },
    {
      name: 'globalThis assignment, awaited',
      code: 'async function f() { await p.then((x) => { globalThis.x = x; }); }',
    },
    {
      name: 'globalThis assignment, optional chain',
      code: 'p?.then((x) => { globalThis.x = x; });',
    },
    {
      name: 'globalThis assignment, before a trailing expression',
      code: '(p.then((x) => { globalThis.x = x; }), 1);',
    },
    {
      name: 'globalThis assignment, then catch finally',
      code: 'p.then((x) => { globalThis.x = x; }).catch(e).finally(f);',
    },
    {
      name: 'break in a nested function does not end the outer loop',
      code: 'p.then(() => { for (;;) { run(() => { for (;;) { break; } }); } });',
    },
    {
      name: 'async callback that returns',
      code: 'p.then(async (x) => { await a(x); return 1; });',
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    { name: 'upstream: hey.then(x => x)', code: 'hey.then(x => x)' },
    { name: 'upstream: hey.then(x => ({}))', code: 'hey.then(x => ({}))' },
    {
      name: 'upstream: hey.then(x => { return; })',
      code: 'hey.then(x => { return; })',
    },
    {
      name: 'upstream: hey.then(x => { return x ? x.id : null })',
      code: 'hey.then(x => { return x ? x.id : null })',
    },
    {
      name: 'upstream: hey.then(x => { return x * 10 })',
      code: 'hey.then(x => { return x * 10 })',
    },
    {
      name: 'upstream: hey.then(x => { process.exit(0); })',
      code: 'hey.then(x => { process.exit(0); })',
    },
    {
      name: 'upstream: hey.then(x => { process.abort(); })',
      code: 'hey.then(x => { process.abort(); })',
    },
    {
      name: 'upstream: hey.then(function() { return 42; })',
      code: 'hey.then(function() { return 42; })',
    },
    {
      name: 'upstream: hey.then(function() { return new Promise(); })',
      code: 'hey.then(function() { return new Promise(); })',
    },
    {
      name: 'upstream: hey.then(function() { return "x"; }).then(doSomethingWicked)',
      code: 'hey.then(function() { return "x"; }).then(doSomethingWicked)',
    },
    {
      name: 'upstream: hey.then(x => x).then(function() { return "3" })',
      code: 'hey.then(x => x).then(function() { return "3" })',
    },
    {
      name: 'upstream: hey.then(function() { throw new Error("msg"); })',
      code: 'hey.then(function() { throw new Error("msg"); })',
    },
    {
      name: 'upstream: hey.then(function(x) { if (!x) { throw new Error("no x"); } ',
      code: 'hey.then(function(x) { if (!x) { throw new Error("no x"); } return x; })',
    },
    {
      name: 'upstream: hey.then(function(x) { if (x) { return x; } throw new Error(',
      code: 'hey.then(function(x) { if (x) { return x; } throw new Error("no x"); })',
    },
    {
      name: 'upstream: hey.then(function(x) { if (x) { process.exit(0); } throw new',
      code: 'hey.then(function(x) { if (x) { process.exit(0); } throw new Error("no x"); })',
    },
    {
      name: 'upstream: hey.then(function(x) { if (x) { process.abort(); } throw new',
      code: 'hey.then(function(x) { if (x) { process.abort(); } throw new Error("no x"); })',
    },
    {
      name: 'upstream: hey.then(x => { throw new Error("msg"); })',
      code: 'hey.then(x => { throw new Error("msg"); })',
    },
    {
      name: 'upstream: hey.then(x => { if (!x) { throw new Error("no x"); } return ',
      code: 'hey.then(x => { if (!x) { throw new Error("no x"); } return x; })',
    },
    {
      name: 'upstream: hey.then(x => { if (x) { return x; } throw new Error("no x")',
      code: 'hey.then(x => { if (x) { return x; } throw new Error("no x"); })',
    },
    {
      name: 'upstream: hey.then(x => { var f = function() { }; return f; })',
      code: 'hey.then(x => { var f = function() { }; return f; })',
    },
    {
      name: 'upstream: hey.then(x => { if (x) { return x; } else { return x; } })',
      code: 'hey.then(x => { if (x) { return x; } else { return x; } })',
    },
    {
      name: 'upstream: hey.then(x => { return x; var y = "unreachable"; })',
      code: 'hey.then(x => { return x; var y = "unreachable"; })',
    },
    {
      name: 'upstream: hey.then(x => { return x; return "unreachable"; })',
      code: 'hey.then(x => { return x; return "unreachable"; })',
    },
    {
      name: 'upstream: hey.then(x => { return; }, err=>{ log(err); })',
      code: 'hey.then(x => { return; }, err=>{ log(err); })',
    },
    {
      name: 'upstream: hey.then(x => { return x && x(); }, err=>{ log(err); })',
      code: 'hey.then(x => { return x && x(); }, err=>{ log(err); })',
    },
    {
      name: 'upstream: hey.then(x => { return x.y || x(); }, err=>{ log(err); })',
      code: 'hey.then(x => { return x.y || x(); }, err=>{ log(err); })',
    },
    {
      name: 'upstream: hey.then(x => { return anotherFunc({ nested: { one: x === 1 ',
      code: 'hey.then(x => {\n        return anotherFunc({\n          nested: {\n            one: x === 1 ? 1 : 0,\n            two: x === 2 ? 1 : 0\n          }\n        })\n      })',
    },
    {
      name: 'upstream: hey.then(({x, y}) => { if (y) { throw new Error(x || y) } re',
      code: 'hey.then(({x, y}) => {\n        if (y) {\n          throw new Error(x || y)\n        }\n        return x\n      })',
    },
    {
      name: 'upstream: hey.then(x => { globalThis = x })',
      code: 'hey.then(x => { globalThis = x })',
    },
    {
      name: 'upstream: hey.then(x => { globalThis[a] = x })',
      code: 'hey.then(x => { globalThis[a] = x })',
    },
    {
      name: 'upstream: hey.then(x => { globalThis.a = x })',
      code: 'hey.then(x => { globalThis.a = x })',
    },
    {
      name: 'upstream: hey.then(x => { globalThis.a.n = x })',
      code: 'hey.then(x => { globalThis.a.n = x })',
    },
    {
      name: 'upstream: hey.then(x => { globalThis[12] = x })',
      code: 'hey.then(x => { globalThis[12] = x })',
    },
    {
      name: 'upstream: hey.then(x => { globalThis[\'12\']["test"] = x })',
      code: 'hey.then(x => { globalThis[\'12\']["test"] = x })',
    },
  ],
  invalid: [
    {
      name: 'process method chosen at runtime',
      code: 'p.then(() => { process[m](); });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'empty block',
      code: 'p.then(() => {});',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'optional call',
      code: 'p?.then(() => { log(); });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'computed then',
      code: "p['then'](function () { log(); });",
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'async callback',
      code: 'p.then(async (x) => { await a(x); });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'both branches fall through',
      code: 'p.then((x) => { if (x) { a(); } else { b(); } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'while with a condition',
      code: 'p.then((x) => { while (x) { return 1; } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'infinite loop that breaks',
      code: 'p.then(() => { for (;;) { if (x) break; } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'infinite loop with a labeled break to itself',
      code: 'p.then(() => { out: while (true) { for (;;) { break out; } } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'infinite do-while that breaks',
      code: 'p.then(() => { do { break; } while (true); });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'do-while with a condition that falls through',
      code: 'p.then(() => { do { work(); } while (x); });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'do-while with a labeled break',
      code: 'p.then(() => { out: do { break out; } while (true); });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'for-of loop',
      code: 'p.then((xs) => { for (const x of xs) { return x; } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'switch without default',
      code: 'p.then((x) => { switch (x) { case 1: return 1; } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'empty switch',
      code: 'p.then((x) => { switch (x) {} });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'switch with default that breaks out',
      code: 'p.then((x) => { switch (x) { case 1: break; default: return 2; } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'switch whose last case falls out',
      code: 'p.then((x) => { switch (x) { case 1: return 1; default: work(); } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'catch swallows',
      code: 'p.then(() => { try { return a(); } catch (e) { log(e); } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'try without handler falls through',
      code: 'p.then(() => { try { work(); } finally { done(); } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'labeled block that breaks out',
      code: 'p.then(() => { out: { break out; } });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'return only in a nested function',
      code: 'p.then(() => { run(function () { return 1; }); });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'globalThis assignment but more callbacks follow',
      code: 'p.then((x) => { globalThis.x = x; }).then((y) => y);',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'globalThis assignment kept in a variable',
      code: 'const q = p.then((x) => { globalThis.x = x; });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'globalThis assignment, not last in a sequence',
      code: 'const q = (1, p.then((x) => { globalThis.x = x; }));',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'globalThis assignment, computed object is not a chain',
      code: 'const q = a[p.then((x) => { globalThis.x = x; })].catch(f);',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'void is the only unary that discards',
      code: 'const q = !p.then((x) => { globalThis.x = x; });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'non-global assignment',
      code: 'p.then((x) => { cache.x = x; });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'assignment to a call result is not a global write',
      code: 'p.then((x) => { f().x = x; });',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    // Cases from eslint-plugin-promise's own tests (no options).
    {
      name: 'upstream: hey.then(x => {})',
      code: 'hey.then(x => {})',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { })',
      code: 'hey.then(function() { })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { }).then(x)',
      code: 'hey.then(function() { }).then(x)',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { }).then(function() { })',
      code: 'hey.then(function() { }).then(function() { })',
      errors: [
        { messageId: 'thenShouldReturn' },
        { messageId: 'thenShouldReturn' },
      ],
    },
    {
      name: 'upstream: hey.then(function() { return; }).then(function() { })',
      code: 'hey.then(function() { return; }).then(function() { })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { doSomethingWicked(); })',
      code: 'hey.then(function() { doSomethingWicked(); })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { if (x) { return x; } })',
      code: 'hey.then(function() { if (x) { return x; } })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { if (x) { return x; } else { }})',
      code: 'hey.then(function() { if (x) { return x; } else { }})',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { if (x) { } else { return x; }})',
      code: 'hey.then(function() { if (x) { } else { return x; }})',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { if (x) { process.chdir(); } else { ret',
      code: 'hey.then(function() { if (x) { process.chdir(); } else { return x; }})',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function() { if (x) { return you.then(function() { ',
      code: 'hey.then(function() { if (x) { return you.then(function() { return x; }); } })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then( x => { x ? x.id : null })',
      code: 'hey.then( x => { x ? x.id : null })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(function(x) { x ? x.id : null })',
      code: 'hey.then(function(x) { x ? x.id : null })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: (function() { return hey.then(x => { anotherFunc({ nested: {',
      code: '(function() {\n        return hey.then(x => {\n          anotherFunc({\n            nested: {\n              one: x === 1 ? 1 : 0,\n              two: x === 2 ? 1 : 0\n            }\n          })\n        })\n      })()',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(({x, y}) => { if (y) { throw new Error(x || y) } })',
      code: '\n      hey.then(({x, y}) => {\n        if (y) {\n          throw new Error(x || y)\n        }\n      })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(({x, y}) => { if (y) { return x } })',
      code: '\n      hey.then(({x, y}) => {\n        if (y) {\n          return x\n        }\n      })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: 'upstream: hey.then(x => { invalid = x })',
      code: 'hey.then(x => { invalid = x })',
      errors: [{ messageId: 'thenShouldReturn' }],
    },
    {
      name: "upstream: hey.then(x => { invalid['x'] = x })",
      code: "hey.then(x => { invalid['x'] = x })",
      errors: [{ messageId: 'thenShouldReturn' }],
    },
  ],
});
