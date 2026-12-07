/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noInlineListenerRemoval } from './no-inline-listener-removal';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-inline-listener-removal', noInlineListenerRemoval, {
  valid: [
    {
      name: 'removing the same stored reference',
      code: "el.removeEventListener('click', onClick);",
    },
    {
      name: 'removing a member reference',
      code: "el.removeEventListener('click', this.onClick);",
    },
    {
      name: 'adding an inline listener is fine',
      code: "el.addEventListener('click', () => go());",
    },
    {
      name: 'a call that is not bind',
      code: "el.removeEventListener('click', handlerFor('x'));",
    },
    { name: 'only an event name', code: "el.removeEventListener('click');" },
    {
      name: 'a computed method name that is not a static string',
      code: "el[method]('click', () => go());",
    },
  ],
  invalid: [
    {
      name: 'the bracket spelling of removeEventListener',
      code: "el['removeEventListener']('click', () => go());",
      errors: [{ messageId: 'inlineListenerRemoval' }],
    },
    {
      name: 'the bracket spelling of bind',
      code: "el.removeEventListener('click', f['bind'](this));",
      errors: [{ messageId: 'inlineListenerRemoval' }],
    },
    {
      name: 'an arrow function was never added',
      code: "el.removeEventListener('click', () => go());",
      errors: [{ messageId: 'inlineListenerRemoval' }],
    },
    {
      name: 'a function expression was never added',
      code: "window.removeEventListener('resize', function () { go(); }, false);",
      errors: [{ messageId: 'inlineListenerRemoval' }],
    },
    {
      name: 'bind returns a new function each call',
      code: "el.removeEventListener('click', this.onClick.bind(this));",
      errors: [{ messageId: 'inlineListenerRemoval' }],
    },
  ],
});
