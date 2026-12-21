import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { preferAbortSignalTimeout } from '../rules/prefer-abort-signal-timeout';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-abort-signal-timeout', preferAbortSignalTimeout, {
  valid: [
    {
      name: 'computed non-abort method',
      code: 'const c = new AbortController(); setTimeout(() => c["x"](), 5);',
    },
    {
      name: 'computed non-signal use',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), 5); use(c["other"]);',
    },
    {
      name: 'already AbortSignal.timeout',
      code: 'fetch(u, { signal: AbortSignal.timeout(5000) });',
    },
    {
      name: 'controller never timed',
      code: 'const c = new AbortController(); f(c.signal);',
    },
    {
      name: 'timer does something else',
      code: 'const c = new AbortController(); setTimeout(() => done(), 10);',
    },
    {
      name: 'timer aborts a different controller',
      code: 'const c = new AbortController(); setTimeout(() => other.abort(), 10);',
    },
    {
      name: 'abort with a custom reason',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(new Error("x")), 10); f(c.signal);',
    },
    {
      name: 'callback does more than abort',
      code: 'const c = new AbortController(); setTimeout(() => { log(); c.abort(); }, 10);',
    },
    {
      name: 'timer handle is kept',
      code: 'const c = new AbortController(); const t = setTimeout(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'controller aborted manually elsewhere',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), 10); button.onclick = () => c.abort(); f(c.signal);',
    },
    {
      name: 'controller passed whole',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), 10); register(c);',
    },
    {
      name: 'setTimeout is shadowed',
      code: 'function f(setTimeout) { const c = new AbortController(); setTimeout(() => c.abort(), 10); }',
    },
    {
      name: 'extra setTimeout args',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), 10, 1);',
    },
    {
      name: 'callback is an identifier',
      code: 'const c = new AbortController(); setTimeout(cancel, 10);',
    },
    {
      name: 'timer in a different block',
      code: 'const c = new AbortController(); if (x) { setTimeout(() => c.abort(), 10); }',
    },
    {
      name: 'async callback',
      code: 'const c = new AbortController(); setTimeout(async () => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'callback body is not an expression statement',
      code: 'const c = new AbortController(); setTimeout(() => { return c.abort(); }, 10); f(c.signal);',
    },
    {
      name: 'init is a call',
      code: 'const c = make(); setTimeout(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'init is another constructor',
      code: 'const c = new Other(); setTimeout(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'init is a member constructor',
      code: 'const c = new ns.AbortController(); setTimeout(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'constructor with an argument',
      code: 'const c = new AbortController(x); setTimeout(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'no initialiser',
      code: 'let c; setTimeout(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'two declarators',
      code: 'const c = new AbortController(), d = 1; setTimeout(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'timer before the declaration',
      code: 'function f() { setTimeout(() => c.abort(), 10); const c = new AbortController(); }',
    },
    {
      name: 'callback with a parameter',
      code: 'const c = new AbortController(); setTimeout((e) => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'generator callback',
      code: 'const c = new AbortController(); setTimeout(function* () { c.abort(); }, 10); f(c.signal);',
    },
    {
      name: 'abort then more work',
      code: 'const c = new AbortController(); setTimeout(() => { c.abort(); log(); }, 10); f(c.signal);',
    },
    {
      name: 'empty callback',
      code: 'const c = new AbortController(); setTimeout(() => {}, 10); f(c.signal);',
    },
    {
      name: 'callback is not a call',
      code: 'const c = new AbortController(); setTimeout(() => c, 10); f(c.signal);',
    },
    {
      name: 'optional abort call',
      code: 'const c = new AbortController(); setTimeout(() => c.abort?.(), 10); f(c.signal);',
    },
    {
      name: 'callback calls a bare function',
      code: 'const c = new AbortController(); setTimeout(() => abort(), 10); f(c.signal);',
    },
    {
      name: 'computed abort',
      code: 'const c = new AbortController(); setTimeout(() => c[abort](), 10); f(c.signal);',
    },
    {
      name: 'other method',
      code: 'const c = new AbortController(); setTimeout(() => c.stop(), 10); f(c.signal);',
    },
    {
      name: 'another timer function',
      code: 'const c = new AbortController(); setInterval(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'timer is a member call',
      code: 'const c = new AbortController(); win.setTimeout(() => c.abort(), 10); f(c.signal);',
    },
    {
      name: 'no delay',
      code: 'const c = new AbortController(); setTimeout(() => c.abort()); f(c.signal);',
    },
    {
      name: 'spread delay',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), ...rest); f(c.signal);',
    },
    {
      name: 'controller read as a computed key',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), 10); obj[c];',
    },
    {
      name: 'controller property other than signal',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), 10); use(c.other);',
    },
    {
      name: 'controller computed signal',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), 10); use(c[signal]);',
    },
  ],
  invalid: [
    {
      name: 'arrow expression body',
      code: 'const c = new AbortController(); setTimeout(() => c.abort(), 5000); fetch(u, { signal: c.signal });',
      errors: [{ messageId: 'preferAbortSignalTimeout' }],
    },
    {
      name: 'arrow block body',
      code: 'const c = new AbortController(); setTimeout(() => { c.abort(); }, ms);',
      errors: [{ messageId: 'preferAbortSignalTimeout' }],
    },
    {
      name: 'function expression',
      code: 'const c = new AbortController(); setTimeout(function () { c.abort(); }, 100); use(c.signal);',
      errors: [{ messageId: 'preferAbortSignalTimeout' }],
    },
    {
      name: 'inside a function body',
      code: 'function f() { const c = new AbortController(); setTimeout(() => c.abort(), 1); return c.signal; }',
      errors: [{ messageId: 'preferAbortSignalTimeout' }],
    },
    {
      name: 'let declaration with statements between',
      code: 'let c = new AbortController(); prep(); setTimeout(() => c.abort(), 1); use(c.signal);',
      errors: [{ messageId: 'preferAbortSignalTimeout' }],
    },
    {
      name: 'a declaration and unrelated statements before the timer',
      code: 'const c = new AbortController(); const x = 1; y = 2; foo(); a.b(); setTimeout(() => c.abort(), 10); f(c.signal);',
      errors: [{ messageId: 'preferAbortSignalTimeout' }],
    },
    {
      name: 'computed spellings: c["abort"]() and c["signal"]',
      code: 'const c = new AbortController(); setTimeout(() => c["abort"](), 5000); fetch(u, { signal: c["signal"] });',
      errors: [{ messageId: 'preferAbortSignalTimeout' }],
    },
  ],
});
