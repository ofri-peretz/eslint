import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferCombinedGuards } from '../rules/prefer-combined-guards';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2025,
    sourceType: 'module',
  },
});

ruleTester.run('prefer-combined-guards', preferCombinedGuards, {
  valid: [
    { name: 'already combined', code: 'function f() { if (a || b) return; }' },
    {
      name: 'different exits',
      code: 'function f() { if (a) return 1; if (b) return 2; }',
    },
    {
      name: 'else branch',
      code: 'function f() { if (a) return; else log(); if (b) return; }',
    },
    {
      name: 'statement between',
      code: 'function f() { if (a) return; log(); if (b) return; }',
    },
    {
      name: 'multi statement body',
      code: 'function f() { if (a) { log(); return; } if (b) { log(); return; } }',
    },
    {
      name: 'not an exit',
      code: 'function f() { if (a) log(); if (b) log(); }',
    },
    {
      name: 'throw with different message',
      code: 'function f() { if (a) throw new Error("a"); if (b) throw new Error("b"); }',
    },
    { name: 'single guard', code: 'function f() { if (a) return; }' },
    {
      name: 'else on the second',
      code: 'function f() { if (a) return; if (b) return; else log(); }',
    },
    {
      name: 'different continue labels',
      code: 'outer: for (;;) { inner: for (;;) { if (a) continue outer; if (b) continue inner; } }',
    },
    {
      name: 'and test by default',
      code: 'function f() { if (a && b) return; if (c) return; }',
    },
    {
      name: 'nullish test by default',
      code: 'function f() { if (a ?? b) return; if (c) return; }',
    },
    {
      name: 'TypeScript without types and a referenced exit',
      code: 'function f() { if (a) return x; if (b) return x; }',
    },
  ],
  invalid: [
    {
      name: 'string-subscript exit',
      code: 'if (a) process["exit"](1); if (b) process["exit"](1);',
      output: 'if (a || b) process["exit"](1);',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'two returns',
      code: 'function f() { if (a) return; if (b) return; }',
      output: 'function f() { if (a || b) return; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'braces and no braces',
      code: 'function f() { if (a) { return 1; } if (b) return 1; }',
      output: 'function f() { if (a || b) return 1; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'throws',
      code: 'function f() { if (!a) throw 1; if (!b) throw 1; }',
      output: 'function f() { if (!a || !b) throw 1; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'continue in loop',
      code: 'for (const x of xs) { if (x.a) continue; if (x.b) continue; use(x); }',
      output: 'for (const x of xs) { if (x.a || x.b) continue; use(x); }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'three guards report twice',
      code: 'function f() { if (a) return; if (b) return; if (c) return; }',
      output: [
        'function f() { if (a || b) return; if (c) return; }',
        'function f() { if (a || b || c) return; }',
      ],
      errors: [
        { messageId: 'preferCombined' },
        { messageId: 'preferCombined' },
      ],
    },
    {
      name: 'switch case',
      code: 'switch (k) { case 1: if (a) break; if (b) break; }',
      output: 'switch (k) { case 1: if (a || b) break; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'process.exit',
      code: 'if (a) process.exit(1);\nif (b) process.exit(1);',
      output: 'if (a || b) process.exit(1);',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'comment blocks the fix',
      code: 'function f() { if (a) return; /* why */ if (b) return; }',
      output: null,
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'compound tests behind the option',
      code: 'function f() { if (a && b) return; if (c ?? d) return; }',
      options: [{ checkCompoundConditions: true }],
      output: 'function f() { if (a && b || (c ?? d)) return; }',
      errors: [{ messageId: 'preferCombined' }],
    },
  ],
});

ruleTester.run('prefer-combined-guards (branches)', preferCombinedGuards, {
  valid: [
    {
      name: 'a body ending in a declaration',
      code: 'if (a) { let x = 1; } if (b) { let x = 1; }',
    },
    { name: 'a body ending in an update', code: 'if (a) x++; if (b) x++;' },
    {
      name: 'optional process.exit call',
      code: 'if (a) process.exit?.(1); if (b) process.exit?.(1);',
    },
    {
      name: 'a local process object',
      code: 'const process = make();\nif (a) process.exit(1); if (b) process.exit(1);',
    },
    {
      name: 'a nested tagged template in the value',
      code: 'function f() { if (a) return g(t`x`); if (b) return g(t`x`); }',
    },
    {
      name: 'conditional condition',
      code: 'function f() { if (a ? b : c) return; if (d) return; }',
    },
    {
      name: 'assignment condition',
      code: 'function f() { if (a = b) return; if (d) return; }',
    },
    {
      name: 'sequence condition',
      code: 'function f() { if ((a, b)) return; if (d) return; }',
    },
    {
      name: 'arrow condition',
      code: 'function f() { if (() => a) return; if (d) return; }',
    },
    {
      name: 'yield condition',
      code: 'function* f() { if (yield a) return; if (b) return; }',
    },
    {
      name: 'returning this',
      code: 'function f() { if (a) return this; if (b) return this; }',
    },
    {
      name: 'returning a variable',
      code: 'function f() { if (a) return v; if (b) return v; }',
    },
    {
      name: 'returning a computed member',
      code: 'function f() { if (a) return "s"[i]; if (b) return "s"[i]; }',
    },
    {
      name: 'returning a computed key',
      code: 'function f() { if (a) return { [k]: 1 }; if (b) return { [k]: 1 }; }',
    },
    {
      name: 'returning a shorthand property',
      code: 'function f() { if (a) return { k }; if (b) return { k }; }',
    },
    {
      name: 'guards that are not in a statement list',
      code: 'function f() { if (x) if (a) return; }',
    },
  ],
  invalid: [
    {
      name: 'as condition',
      code: 'function f() { if (a as boolean) return; if (b) return; }',
      output: 'function f() { if ((a as boolean) || b) return; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'satisfies condition',
      code: 'function f() { if (a satisfies boolean) return; if (b) return; }',
      output: 'function f() { if ((a satisfies boolean) || b) return; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'non-null condition',
      code: 'function f() { if (a!) return; if (b) return; }',
      output: 'function f() { if ((a!) || b) return; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'type assertion condition',
      code: 'function f() { if (<boolean>a) return; if (b) return; }',
      output: 'function f() { if ((<boolean>a) || b) return; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'await condition',
      code: 'function f() { if (await a) return; if (b) return; }',
      output: 'function f() { if (await a || b) return; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'returning a static member',
      code: 'function f() { if (a) return "s".length; if (b) return "s".length; }',
      output: 'function f() { if (a || b) return "s".length; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'returning a plain key',
      code: 'function f() { if (a) return { k: 1 }; if (b) return { k: 1 }; }',
      output: 'function f() { if (a || b) return { k: 1 }; }',
      errors: [{ messageId: 'preferCombined' }],
    },
    {
      name: 'untyped JavaScript may return a variable',
      code: 'function f() { if (a) return v; if (b) return v; }',
      output: 'function f() { if (a || b) return v; }',
      filename: 'file.js',
      errors: [{ messageId: 'preferCombined' }],
    },
  ],
});
