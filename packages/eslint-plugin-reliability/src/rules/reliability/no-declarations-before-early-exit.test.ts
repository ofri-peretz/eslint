/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noDeclarationsBeforeEarlyExit } from './no-declarations-before-early-exit';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2024,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run(
  'no-declarations-before-early-exit',
  noDeclarationsBeforeEarlyExit,
  {
    valid: [
      {
        name: 'statements after an unconditional return are dead and not analysed',
        code: 'function f(x) { return; const a = 1; if (x) return; use(a); }',
      },
      {
        name: 'allows: function f(s) { if (s) return; const r = 1; return r; }',
        code: 'function f(s) { if (s) return; const r = 1; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; use(r); if (s) return; }',
        code: 'function f(s) { const r = 1; use(r); if (s) return; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) return; }',
        code: 'function f(s) { const r = 1; if (s) return; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) return r; return 2; }',
        code: 'function f(s) { const r = 1; if (s) return r; return 2; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) log(); return r; }',
        code: 'function f(s) { const r = 1; if (s) log(); return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) return; else throw e; return r; }',
        code: 'function f(s) { const r = 1; if (s) return; else throw e; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; log(); return r; }',
        code: 'function f(s) { const r = 1; log(); return r; }',
      },
      {
        name: 'allows: function f(s) { var r = 1; if (s) return; return r; }',
        code: 'function f(s) { var r = 1; if (s) return; return r; }',
      },
      {
        name: 'allows: function f(s) { using r = g(); if (s) return; return r; }',
        code: 'function f(s) { using r = g(); if (s) return; return r; }',
      },
      {
        name: 'allows: declare const r: number; if (s) throw e; r;',
        code: 'declare const r: number; if (s) throw e; r;',
      },
      {
        name: 'allows: function f(s) { const { r } = g(); if (s) return; return r; }',
        code: 'function f(s) { const { r } = g(); if (s) return; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = g(); log(); if (s) return; return r; }',
        code: 'function f(s) { const r = g(); log(); if (s) return; return r; }',
      },
      {
        name: 'allows: async function f(s) { const r = await g(); if (s) return; return r; }',
        code: 'async function f(s) { const r = await g(); if (s) return; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = useThing(); if (s) return; return r; }',
        code: 'function f(s) { const r = useThing(); if (s) return; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = React.useMemo(g, []); if (s) return; return r; }',
        code: 'function f(s) { const r = React.useMemo(g, []); if (s) return; return r; }',
      },
      {
        name: 'allows: function f(a) { const r = a.pop(); if (a.length) return; return r; }',
        code: 'function f(a) { const r = a.pop(); if (a.length) return; return r; }',
      },
      {
        name: 'allows: function f(a) { const r = a[0]; if (a.shift()) return; return r; }',
        code: 'function f(a) { const r = a[0]; if (a.shift()) return; return r; }',
      },
      {
        name: 'allows: function f(a) { const r = delete a.x; if (a) return; return r; }',
        code: 'function f(a) { const r = delete a.x; if (a) return; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; function g() { return r; } if (g2()) return; g(); }',
        code: 'function f(s) { const r = 1; function g() { return r; } if (g2()) return; g(); }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) return; const t: typeof r = 2; return t; }',
        code: 'function f(s) { const r = 1; if (s) return; const t: typeof r = 2; return t; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) { switch (s) { case 1: return; } }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { switch (s) { case 1: return; } }; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) { switch (s) { case 1: break; default: return; } }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { switch (s) { case 1: break; default: return; } }; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) { switch (s) { default: log(); } }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { switch (s) { default: log(); } }; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (s) { try { return; } catch {} }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { try { return; } catch {} }; return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (!s) { while (true) { if (poll()) break; } } return r; }',
        code: 'function f(s) { const r = 1; if (!s) { while (true) { if (poll()) break; } } return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (!s) { a: for (;;) { for (;;) { continue a; } } } return r; }',
        code: 'function f(s) { const r = 1; if (!s) { a: for (;;) { for (;;) { continue a; } } } return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (!s) { while (s.busy) poll(); } return r; }',
        code: 'function f(s) { const r = 1; if (!s) { while (s.busy) poll(); } return r; }',
      },
      {
        name: 'allows: function f(s, process) { const r = 1; if (!s) { process.exit(1); } return r; }',
        code: 'function f(s, process) { const r = 1; if (!s) { process.exit(1); } return r; }',
      },
      {
        name: 'allows: function f(s) { const r = 1; if (!s) { process.on(s); } return r; }',
        code: 'function f(s) { const r = 1; if (!s) { process.on(s); } return r; }',
      },
    ],
    invalid: [
      {
        name: 'a use inside an arrow callback after the exit does not hoist the declaration',
        code: 'function f(x) { const a = 1; if (x) return; run(() => a); }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) return; return r; }',
        code: 'function f(s) { const r = 1; if (s) return; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { let r; if (s) throw e; r = 2; return r; }',
        code: 'function f(s) { let r; if (s) throw e; r = 2; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = `a`; log(); if (s) return; return r; }',
        code: 'function f(s) { const r = `a`; log(); if (s) return; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = g(); if (s) return; return r; }',
        code: 'function f(s) { const r = g(); if (s) return; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: const r = 1; if (s) throw e; r;',
        code: 'const r = 1; if (s) throw e; r;',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: for (const x of y) { const r = 1; if (x) continue; use(r); }',
        code: 'for (const x of y) { const r = 1; if (x) continue; use(r); }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: for (const x of y) { const r = 1; if (x) break; else log(); use(r); }',
        code: 'for (const x of y) { const r = 1; if (x) break; else log(); use(r); }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) log(); else return; return r; }',
        code: 'function f(s) { const r = 1; if (s) log(); else return; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) { log(); return; }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { log(); return; }; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) { if (t) return; else throw e; }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { if (t) return; else throw e; }; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) { switch (s) { case 1: log(); default: return; } }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { switch (s) { case 1: log(); default: return; } }; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) { switch (s) { default: for (;;) { break; } return; } }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { switch (s) { default: for (;;) { break; } return; } }; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) { try {} finally { return; } }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { try {} finally { return; } }; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) { try { return; } catch { throw e; } }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { try { return; } catch { throw e; } }; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) { try { return; } finally { log(); } }; return r; }',
        code: 'function f(s) { const r = 1; if (s) { try { return; } finally { log(); } }; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(a, s) { const r = a[0]; if (s) return; return r; }',
        code: 'function f(a, s) { const r = a[0]; if (s) return; return r; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      {
        name: 'reports: function f(s) { const r = 1; if (s) return; function g() { return r; } return g; }',
        code: 'function f(s) { const r = 1; if (s) return; function g() { return r; } return g; }',
        errors: [{ messageId: 'declarationBeforeExit' }],
      },
      ...[
        'function f(s) { const r = 1; if (!s) { process.exit(1); } return r; }',
        'function f(s) { const r = 1; if (!s) process.abort(); return r; }',
        'function f(s) { const r = 1; if (!s) { while (true) { poll(); } } return r; }',
        'function f(s) { const r = 1; if (!s) { do { poll(); } while (1); } return r; }',
        'function f(s) { const r = 1; if (!s) { for (;;) poll(); } return r; }',
        'function f(s) { const r = 1; if (s) { for (;;) { return; } }; return r; }',
      ].map((code) => ({
        code,
        errors: [{ messageId: 'declarationBeforeExit' as const }],
      })),
      {
        name: 'reports: function f(s) { const a = 1, b = 2; if (s) return; return a + b; }',
        code: 'function f(s) { const a = 1, b = 2; if (s) return; return a + b; }',
        errors: [
          { messageId: 'declarationBeforeExit' },
          { messageId: 'declarationBeforeExit' },
        ],
      },
    ],
  },
);
