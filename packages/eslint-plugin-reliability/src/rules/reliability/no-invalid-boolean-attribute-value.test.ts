/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidBooleanAttributeValue } from './no-invalid-boolean-attribute-value';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run(
  'no-invalid-boolean-attribute-value',
  noInvalidBooleanAttributeValue,
  {
    valid: [
      {
        name: "allows: document.createElement('button').setAttribute('disabled', 'DISABLED');",
        code: "document.createElement('button').setAttribute('disabled', 'DISABLED');",
      },
      {
        name: "allows: document.createElement('BUTTON').setAttribute('DISABLED', 'False');",
        code: "document.createElement('BUTTON').setAttribute('DISABLED', 'False');",
      },
      {
        name: "allows: el.closest('details.x').setAttribute('open', 0);",
        code: "el.closest('details.x').setAttribute('open', 0);",
      },
      {
        name: "allows: document.querySelector('form > input[type=checkbox]').setAttribute('checked', 'true');",
        code: "document.querySelector('form > input[type=checkbox]').setAttribute('checked', 'true');",
      },
      {
        name: "allows: document.createElement('input').setAttribute('disabled', '');",
        code: "document.createElement('input').setAttribute('disabled', '');",
      },
      {
        name: "allows: document.createElement('input').setAttribute('Disabled', 'disabled');",
        code: "document.createElement('input').setAttribute('Disabled', 'disabled');",
      },
      {
        name: "allows: document.createElement('div').setAttribute('disabled', 'false');",
        code: "document.createElement('div').setAttribute('disabled', 'false');",
      },
      {
        name: "allows: document.createElement('input').setAttribute('value', 'false');",
        code: "document.createElement('input').setAttribute('value', 'false');",
      },
      {
        name: "allows: document.createElement('input').setAttribute('disabled', v);",
        code: "document.createElement('input').setAttribute('disabled', v);",
      },
      {
        name: "allows: el.setAttribute('disabled', 'false');",
        code: "el.setAttribute('disabled', 'false');",
      },
      {
        name: "allows: document.querySelector('a').setAttribute('autofocus', 'false');",
        code: "document.querySelector('a').setAttribute('autofocus', 'false');",
      },
      {
        name: "allows: document.querySelector('input, div').setAttribute('disabled', 'false');",
        code: "document.querySelector('input, div').setAttribute('disabled', 'false');",
      },
      {
        name: "allows: document.querySelector(sel).setAttribute('disabled', 'false');",
        code: "document.querySelector(sel).setAttribute('disabled', 'false');",
      },
      {
        name: "allows: make('input').setAttribute('disabled', 'false');",
        code: "make('input').setAttribute('disabled', 'false');",
      },
      {
        name: "allows: el.setAttribute('disabled');",
        code: "el.setAttribute('disabled');",
      },
      {
        name: "allows: el.setAttribute(...a, 'x');",
        code: "el.setAttribute(...a, 'x');",
      },
      {
        name: "allows: el.setAttribute(name, 'false');",
        code: "el.setAttribute(name, 'false');",
      },
      {
        name: "allows: el.setAttribute(1, 'false');",
        code: "el.setAttribute(1, 'false');",
      },
      {
        name: "allows: el.removeAttribute('disabled', 'x');",
        code: "el.removeAttribute('disabled', 'x');",
      },
      {
        name: "allows: function f(el: Widget) { el.setAttribute('disabled', 'false'); }",
        code: "function f(el: Widget) { el.setAttribute('disabled', 'false'); }",
      },
    ],
    invalid: [
      {
        name: "reports: const name = 'disabled'; const value = 'false'; document.createElement('button').setAttribute(name, value);",
        code: "const name = 'disabled'; const value = 'false'; document.createElement('button').setAttribute(name, value);",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: "reports: const m = 'setAttribute'; document.createElement('button')[m]('disabled', 'false');",
        code: "const m = 'setAttribute'; document.createElement('button')[m]('disabled', 'false');",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: "reports: document.createElement('template').setAttribute('shadowrootserializable', 'true');",
        code: "document.createElement('template').setAttribute('shadowrootserializable', 'true');",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: "reports: document.createElement('input').setAttribute('disabled', 'false');",
        code: "document.createElement('input').setAttribute('disabled', 'false');",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: "reports: const b = document.createElement('BUTTON'); b['setAttribute']('disabled', false);",
        code: "const b = document.createElement('BUTTON'); b['setAttribute']('disabled', false);",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: "reports: document.createElement('div').setAttribute('inert', 'false');",
        code: "document.createElement('div').setAttribute('inert', 'false');",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: "reports: function f(i: HTMLInputElement) { i.setAttribute('required', !ok); }",
        code: "function f(i: HTMLInputElement) { i.setAttribute('required', !ok); }",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: "reports: function f(i: HTMLInputElement) { i.setAttribute('readonly', a === b); }",
        code: "function f(i: HTMLInputElement) { i.setAttribute('readonly', a === b); }",
        errors: [{ messageId: 'invalidValue' }],
      },
    ],
  },
);

const typedTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

typedTester.run(
  'no-invalid-boolean-attribute-value (typed)',
  noInvalidBooleanAttributeValue,
  {
    valid: [],
    invalid: [
      {
        name: "reports: declare function get(): HTMLInputElement; const i = get(); i.setAttribute('disabled', 'no');",
        code: "declare function get(): HTMLInputElement; const i = get(); i.setAttribute('disabled', 'no');",
        filename: 'file.ts',
        errors: [{ messageId: 'invalidValue' }],
      },
    ],
  },
);

ruleTester.run(
  'no-invalid-boolean-attribute-value (edges)',
  noInvalidBooleanAttributeValue,
  {
    valid: [
      {
        name: 'leaves a selector for a tag SVG shares',
        code: "document.querySelector('a').setAttribute('disabled', 'false');",
      },
      {
        name: 'stops following a let that is written again',
        code: "let el = document.createElement('input'); el = other; el.setAttribute('disabled', 'false');",
      },
      {
        name: 'leaves a let that could be given another element',
        code: "let el = document.createElement('input'); el.setAttribute('disabled', 'false');",
      },
      {
        name: "leaves another object's document",
        code: "frame.document.createElement('input').setAttribute('disabled', 'false');",
      },
      {
        name: 'leaves createElement with an is option',
        code: "document.createElement('input', { is: 'x-y' }).setAttribute('disabled', 'false');",
      },
      {
        name: 'leaves createElementNS in another namespace',
        code: "document.createElementNS('http://www.w3.org/2000/svg', 'input').setAttribute('disabled', 'false');",
      },
      {
        name: 'keeps the case of a createElementNS name',
        code: "document.createElementNS('http://www.w3.org/1999/xhtml', 'INPUT').setAttribute('disabled', 'false');",
      },
      {
        name: 'allows a sequence as a deliberate value',
        code: "document.createElement('input').setAttribute('disabled', (f(), false));",
      },
      {
        name: 'allows void of a side effect',
        code: "document.createElement('input').setAttribute('disabled', void f());",
      },
    ],
    invalid: [
      {
        name: 'decodes a CSS escape in a selector',
        code: "document.querySelector('\\\\69 nput').setAttribute('disabled', 'false');",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: 'reads window.document',
        code: "window.document.createElement('input').setAttribute('disabled', 'false');",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: 'reads createElementNS in the HTML namespace',
        code: "document.createElementNS('http://www.w3.org/1999/xhtml', 'input').setAttribute('disabled', 'false');",
        errors: [{ messageId: 'invalidValue' }],
      },
      {
        name: 'reports void 0',
        code: "document.createElement('input').setAttribute('disabled', void 0);",
        errors: [{ messageId: 'invalidValue' }],
      },
    ],
  },
);
