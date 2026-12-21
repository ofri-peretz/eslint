import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferAddEventListenerOptions } from '../rules/prefer-add-event-listener-options';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run(
  'prefer-add-event-listener-options',
  preferAddEventListenerOptions,
  {
    valid: [
      {
        name: 'numeric third argument',
        code: 'el.addEventListener("a", f, 1);',
      },
      {
        name: 'null third argument',
        code: 'el.addEventListener("a", f, null);',
      },
      { name: 'no third argument', code: 'el.addEventListener("a", f);' },
      {
        name: 'spread among three arguments',
        code: 'el.addEventListener("a", ...rest, true);',
      },
      {
        name: 'options object',
        code: 'el.addEventListener("a", f, { capture: true });',
      },
      {
        name: 'passive options',
        code: 'el.addEventListener("a", f, { passive: true });',
      },
      {
        name: 'a variable, not provably boolean',
        code: 'el.addEventListener("a", f, useCapture);',
      },
      {
        name: 'a non-boolean literal',
        code: 'el.addEventListener("a", f, 1);',
      },
      {
        name: 'removeEventListener is not addEventListener',
        code: 'el.removeEventListener("a", f, true);',
      },
      {
        name: 'plain function, not a member call',
        code: 'addEventListener("a", f, true);',
      },
      {
        name: 'computed non-addEventListener member',
        code: 'el["on"]("a", f, true);',
      },
      {
        name: 'fourth wantsUntrusted argument',
        code: 'el.addEventListener("a", f, true, true);',
      },
      {
        name: 'spread arguments',
        code: 'el.addEventListener(...args, true);',
      },
      {
        name: 'private name',
        code: 'class A { #addEventListener() {} m() { this.#addEventListener("a", f, true); } }',
      },
    ],
    invalid: [
      {
        name: 'true',
        code: 'el.addEventListener("click", f, true);',
        output: 'el.addEventListener("click", f, { capture: true });',
        errors: [{ messageId: 'preferOptions' }],
      },
      {
        name: 'false',
        code: 'window.addEventListener("scroll", f, false);',
        output: 'window.addEventListener("scroll", f, { capture: false });',
        errors: [{ messageId: 'preferOptions' }],
      },
      {
        name: 'computed callee spelling',
        code: 'el["addEventListener"]("click", f, true);',
        output: 'el["addEventListener"]("click", f, { capture: true });',
        errors: [{ messageId: 'preferOptions' }],
      },
      {
        name: 'chained receiver',
        code: 'document.body.addEventListener("x", () => {}, true);',
        output:
          'document.body.addEventListener("x", () => {}, { capture: true });',
        errors: [{ messageId: 'preferOptions' }],
      },
    ],
  },
);
