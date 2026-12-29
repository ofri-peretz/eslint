/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessElse } from './no-useless-else';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-else', noUselessElse, {
  valid: [
    {
      name: 'allows an else when the if branch can fall through',
      code: 'function f() { if (a) { b(); } else { c(); } }',
    },
    {
      name: 'allows code after an early return with no else',
      code: 'function f() { if (a) return; c(); }',
    },
    {
      name: 'allows an else after continue when the if is not inside a block',
      code: 'while (x) if (a) continue; else b();',
    },
    {
      name: 'allows an else when a nested return is only conditional',
      code: 'function f() { if (a) { if (b) return; } else c(); }',
    },
    {
      name: 'silent: function f(x) { return; if (x) { return 1; } else { run(); } }',
      code: 'function f(x) { return; if (x) { return 1; } else { run(); } }',
    },
  ],
  invalid: [
    {
      name: 'reports an exit spelled as a string subscript',
      code: "function f(x) { if (x) { process['exit'](1); } else { run(); } }",
      errors: [{ messageId: 'uselessElse' }],
    },
    {
      name: 'reports: function f() { if (a) return 1; else { const x = 2; return x; } }',
      code: 'function f() { if (a) return 1; else { const x = 2; return x; } }',
      errors: [{ messageId: 'uselessElse' }],
    },
    {
      name: 'reports: function f(x) { if (x) { process.exit(1); } else { run(); } }',
      code: 'function f(x) { if (x) { process.exit(1); } else { run(); } }',
      errors: [{ messageId: 'uselessElse' }],
    },
    {
      name: 'reports an else after a returning block',
      code: 'function f() { if (a) { return 1; } else { b(); } }',
      errors: [{ messageId: 'uselessElse' }],
    },
    {
      name: 'reports an else if after a throw',
      code: 'function f() { if (a) throw e; else if (b) c(); }',
      errors: [{ messageId: 'uselessElse' }],
    },
    {
      name: 'reports an else after a break',
      code: 'for (;;) { if (a) break; else b(); }',
      errors: [{ messageId: 'uselessElse' }],
    },
    {
      name: 'reports both the inner and the outer else in nested returning branches',
      code: 'function f() { if (a) { if (b) return; else return 2; } else c(); }',
      errors: [{ messageId: 'uselessElse' }, { messageId: 'uselessElse' }],
    },
  ],
});

/** `if (a) { … } else b();`, inside a loop so that `break` is legal. */
const wrap = (branch: string): string =>
  `async function f(a, x) { while (a) { if (a) { ${branch} } else b(); } }`;
const report = { messageId: 'uselessElse' as const };

ruleTester.run('no-useless-else completion of the branch', noUselessElse, {
  valid: [
    ...[
      'x && process.exit();',
      'null ?? process.exit();',
      'x += process.exit();',
      'x ? process.exit() : 1;',
      'process.exit?.();',
      'process?.exit();',
      'o.exit();',
      'process.on();',
      'if (false) return;',
      'const y = 1;',
      'try { return g(); } catch {}',
      'try { process.exit(g()); } catch {}',
      'try { ; return; } catch {}',
      'try { g(); } finally {}',
      'l: { break l; }',
      'while (x) {}',
      'while (true) { break; }',
      'l: while (true) { break l; }',
      'for (; x;) {}',
      'for (const k of x) return;',
      'for (const k in x) return;',
      'do {} while (x);',
      'do { break; } while (true);',
      'switch (x) {}',
      'switch (x) { case 1: return; }',
      'switch (x) { case 1: break; default: return; }',
      'switch (x) { case 1: return; default: g(); }',
      'class C {}',
      'x + y;',
      'if (y) g(); else return;',
      'do { continue; } while (x);',
      'l: do { continue l; } while (x);',
      'try { if (x) return g(); return; } catch {}',
    ].map((branch) => ({
      name: `silent: the branch can fall through: ${branch}`,
      code: wrap(branch),
    })),
    {
      name: 'silent: a local `process` is not the global',
      code: 'function f(a, process) { if (a) { process.exit(); } else b(); }',
    },
    {
      name: 'silent: dead code inside a switch case',
      code: 'switch (x) { case 1: throw x; if (a) throw x; else b(); }',
    },
  ],
  invalid: [
    ...[
      'g(process.exit());',
      'g(...process.exit());',
      '!process.exit();',
      'await process.exit();',
      '[process.exit()];',
      '0, process.exit();',
      'x = process.exit();',
      'process.exit() + 1;',
      '1 + process.exit();',
      'true && process.exit();',
      'false || process.exit();',
      'process.exit() || b;',
      'process.exit() ? 1 : 2;',
      'x ? process.exit() : process.exit(1);',
      'const x = process.exit();',
      'if (process.exit()) b();',
      'if (false) b(); else return;',
      'try { return; } catch {}',
      'try { return 1; } catch {}',
      'try { process.exit(); } catch {}',
      'try { process.exit(x ? 1 : 2); } catch {}',
      'try { return g(); } catch { return; }',
      'try { g(); } finally { return; }',
      'try { return; } finally { g(); }',
      'l: { return; }',
      'while (true) {}',
      'for (;;) {}',
      'l: while (true) { continue l; }',
      'do { return; } while (x);',
      'do {} while (true);',
      'do {} while (process.exit());',
      'do { continue; } while (true);',
      'switch (x) { default: return; }',
      'switch (x) { case 1: default: throw x; }',
      'switch (process.exit()) {}',
      '[1, process.exit()];',
      'const z = process.exit(), w = 1;',
      'try { if (x) return; return; } catch {}',
    ].map((branch) => ({
      name: `reports: the branch always leaves: ${branch}`,
      code: wrap(branch),
      errors: [report],
    })),
    ...['if (true) return; else b();'].map((branch) => ({
      name: `reports twice: ${branch}`,
      code: wrap(branch),
      errors: [report, report],
    })),
    {
      name: 'reports at the top level of a program',
      code: 'if (a) process.exit(); else b();',
      errors: [report],
    },
    {
      name: 'reports inside a switch case',
      code: 'switch (x) { case 1: if (a) throw x; else b(); }',
      errors: [report],
    },
    {
      name: 'reports inside a static block',
      code: 'class C { static { if (a) throw x; else b(); } }',
      errors: [report],
    },
  ],
});
