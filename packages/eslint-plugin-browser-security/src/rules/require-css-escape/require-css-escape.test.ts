import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import * as vitest from 'vitest';

RuleTester.afterAll = vitest.afterAll;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.describe = vitest.describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

import { requireCssEscape } from './index';

const err = [{ messageId: 'requireCssEscape' as const }];

ruleTester.run('require-css-escape', requireCssEscape, {
  valid: [
    { name: 'static selector', code: "document.querySelector('#main');" },
    {
      name: 'escaped template',
      code: 'document.querySelector(`#${CSS.escape(id)}`);',
    },
    {
      name: 'window.CSS.escape',
      code: 'el.closest(`.${window.CSS.escape(c)}`);',
    },
    {
      name: 'escaped concatenation',
      code: "el.matches('[data-id=\"' + CSS.escape(id) + '\"]');",
    },
    { name: 'plain variable', code: 'document.querySelectorAll(selector);' },
    {
      name: 'template without expressions',
      code: 'document.querySelector(`#main`);',
    },
    { name: 'not a selector method', code: 'el.getAttribute(`x-${name}`);' },
    { name: 'a call to a bare function', code: 'querySelector(`#${id}`);' },
    { name: 'no argument', code: 'el.querySelector();' },
    { name: 'a non-plus binary', code: 'el.querySelector(a - b);' },
  ],
  invalid: [
    {
      name: 'an escape method that is not CSS.escape',
      code: 'el.querySelector(`#${other.escape(id)}`);',
      errors: err,
    },
    {
      name: 'a computed callee on CSS',
      code: 'el.querySelector(`#${CSS[m](id)}`);',
      errors: err,
    },
    {
      name: 'template',
      code: 'document.querySelector(`#${id}`);',
      errors: err,
    },
    {
      name: 'every unescaped expression is reported',
      code: 'el.querySelector(`#${a}${b}`);',
      errors: [
        { messageId: 'requireCssEscape', column: 22 },
        { messageId: 'requireCssEscape', column: 26 },
      ],
    },
    {
      name: 'concatenation',
      code: "document.querySelectorAll('.' + name);",
      errors: err,
    },
    {
      name: 'three-term concatenation',
      code: "el.matches('[a=\"' + v + '\"]');",
      errors: err,
    },
    { name: 'closest', code: 'el.closest(`[data-id="${id}"]`);', errors: err },
    {
      name: 'a member expression value',
      code: 'el.querySelector(`#${user.id}`);',
      errors: err,
    },
    {
      name: 'call that is not CSS.escape',
      code: 'el.querySelector(`#${encodeURIComponent(id)}`);',
      errors: err,
    },
    {
      name: 'partly escaped',
      code: 'el.querySelector(`#${CSS.escape(a)} ${b}`);',
      errors: err,
    },
  ],
});
