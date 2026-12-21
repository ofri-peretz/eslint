import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { preferAbortSignalAny } from '../rules/prefer-abort-signal-any';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('prefer-abort-signal-any', preferAbortSignalAny, {
  valid: [
    {
      name: 'computed other member is not a signal use',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); use(c["other"]);',
    },
    {
      name: 'computed non-addEventListener method',
      code: 'const c = new AbortController(); a["on"]("abort", () => c.abort()); b["on"]("abort", () => c.abort());',
    },
    {
      name: 'computed non-once option key',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(), { ["capture"]: true }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'computed non-reason argument',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(a["other"])); b.addEventListener("abort", () => c.abort(b["other"]));',
    },
    {
      name: 'computed non-abort method on the controller',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c["x"]()); b.addEventListener("abort", () => c["x"]());',
    },
    {
      name: 'already AbortSignal.any',
      code: 'const s = AbortSignal.any([a, b]);',
    },
    {
      name: 'only one source',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); use(c.signal);',
    },
    {
      name: 'same source twice',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); a.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'not the abort event',
      code: 'const c = new AbortController(); a.addEventListener("click", () => c.abort()); b.addEventListener("click", () => c.abort());',
    },
    {
      name: 'handler does extra work',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => { log(); c.abort(); }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'abort with an unrelated reason',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort("x")); b.addEventListener("abort", () => c.abort("x"));',
    },
    {
      name: 'controller also aborted manually',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); stop.onclick = () => c.abort();',
    },
    {
      name: 'capture option',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(), { capture: true }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'controller passed whole',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); register(c);',
    },
    {
      name: 'handlers abort another controller',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => d.abort()); b.addEventListener("abort", () => d.abort());',
    },
    {
      name: 'async handler',
      code: 'const c = new AbortController(); a.addEventListener("abort", async () => c.abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'handler body is not an expression statement',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => { return c.abort(); }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'abort with two arguments',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(a.reason, 1)); b.addEventListener("abort", () => c.abort(b.reason, 1));',
    },
    {
      name: 'addEventListener with four arguments',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(), { once: true }, 1); b.addEventListener("abort", () => c.abort(), { once: true }, 1);',
    },
    {
      name: 'handler is an identifier',
      code: 'const c = new AbortController(); a.addEventListener("abort", cancel); b.addEventListener("abort", cancel);',
    },
    {
      name: 'init is a call',
      code: 'const c = makeController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'init is another constructor',
      code: 'const c = new Other(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'init is a member constructor',
      code: 'const c = new ns.AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'constructor with an argument',
      code: 'const c = new AbortController(x); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'no initialiser',
      code: 'let c; a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'two declarators',
      code: 'const c = new AbortController(), d = 1; a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'handlers registered before the declaration',
      code: 'function f() { a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); const c = new AbortController(); }',
    },
    {
      name: 'handler with a parameter',
      code: 'const c = new AbortController(); a.addEventListener("abort", (e) => c.abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'generator handler',
      code: 'const c = new AbortController(); a.addEventListener("abort", function* () { c.abort(); }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'abort then more work',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => { c.abort(); log(); }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'empty handler',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => {}); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'handler is not a call',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'optional abort call',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort?.()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'handler calls a bare function',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => abort()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'computed abort',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c[abort]()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'other method',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.stop()); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'private member abort',
      code: 'class K { #abort = 1; m(a, b) { const c = new AbortController(); a.addEventListener("abort", () => c.#abort()); b.addEventListener("abort", () => c.#abort()); } }',
    },
    {
      name: 'reason of the wrong source',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(b.reason)); b.addEventListener("abort", () => c.abort(a.reason));',
    },
    {
      name: 'reason is a bare identifier',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(reason)); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'computed reason',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(a[reason])); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'other property than reason',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(a.other)); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'options passed by identifier',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(), opts); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'options with capture next to once',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(), { once: true, capture: true }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'options with a spread',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(), { once: true, ...rest }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'options with a computed key',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(), { [once]: true }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'options with a string key',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(), { "capture": true }); b.addEventListener("abort", () => c.abort());',
    },
    {
      name: 'event type is not a literal',
      code: 'const c = new AbortController(); a.addEventListener(evt, () => c.abort()); b.addEventListener(evt, () => c.abort());',
    },
    {
      name: 'another method name',
      code: 'const c = new AbortController(); a.on("abort", () => c.abort()); b.on("abort", () => c.abort());',
    },
    {
      name: 'optional addEventListener',
      code: 'const c = new AbortController(); a.addEventListener?.("abort", () => c.abort()); b.addEventListener?.("abort", () => c.abort());',
    },
    {
      name: 'a bare addEventListener',
      code: 'const c = new AbortController(); addEventListener("abort", () => c.abort()); other("abort", () => c.abort());',
    },
    {
      name: 'controller read as a computed key',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); obj[c];',
    },
    {
      name: 'controller property other than signal',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); use(c.other);',
    },
    {
      name: 'controller computed signal',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); use(c[signal]);',
    },
  ],
  invalid: [
    {
      name: 'two signals',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); fetch(u, { signal: c.signal });',
      errors: [{ messageId: 'preferAbortSignalAny' }],
    },
    {
      name: 'forwarding the reason, once option',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(a.reason), { once: true }); b.addEventListener("abort", () => { c.abort(b.reason); }, { once: true }); use(c.signal);',
      errors: [{ messageId: 'preferAbortSignalAny' }],
    },
    {
      name: 'three signals, member sources, function expression',
      code: 'const c = new AbortController(); x.signal.addEventListener("abort", () => c.abort()); y.signal.addEventListener("abort", function () { c.abort(); }); z.addEventListener("abort", () => c.abort());',
      errors: [{ messageId: 'preferAbortSignalAny' }],
    },
    {
      name: 'inside a function',
      code: 'function link(a, b) { const c = new AbortController(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); return c.signal; }',
      errors: [{ messageId: 'preferAbortSignalAny' }],
    },
    {
      name: 'unrelated statements between the listeners',
      code: 'const c = new AbortController(); let y = 1; y = 2; foo(); a.b.c(); a.addEventListener("abort", () => c.abort()); b.addEventListener("abort", () => c.abort()); use(c.signal);',
      errors: [{ messageId: 'preferAbortSignalAny' }],
    },
    {
      name: 'the reason forwarded from each own source',
      code: 'const c = new AbortController(); a.addEventListener("abort", () => c.abort(a.reason)); b.addEventListener("abort", () => c.abort(b.reason));',
      errors: [{ messageId: 'preferAbortSignalAny' }],
    },
    {
      name: 'computed spellings: o["abort"], o["reason"], o["addEventListener"], { ["once"] }, c["signal"]',
      code: 'const c = new AbortController(); a["addEventListener"]("abort", () => c["abort"](a["reason"]), { ["once"]: true }); b["addEventListener"]("abort", () => c["abort"](), { [`once`]: true }); use(c["signal"]);',
      errors: [{ messageId: 'preferAbortSignalAny' }],
    },
  ],
});
