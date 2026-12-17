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

import { noJavascriptUrl, isJavascriptUrl } from './index';

const err = [{ messageId: 'javascriptUrl' as const }];

ruleTester.run('no-javascript-url', noJavascriptUrl, {
  valid: [
    { name: 'valueless href attribute', code: '<a href>x</a>' },
    {
      name: 'destructuring target is not a url sink',
      code: '[a] = ["javascript:x"];',
    },
    { name: 'computed unknown property', code: 'a[b] = "javascript:x";' },
    { name: 'https href', code: '<a href="https://example.com">x</a>' },
    { name: 'dynamic href', code: '<a href={url}>x</a>' },
    {
      name: 'a sanitizer that names the scheme',
      code: "const clean = url.replace('javascript:', '');",
    },
    {
      name: 'a guard comparing the scheme',
      code: "if (u.startsWith('javascript:')) throw new Error('no');",
    },
    { name: 'non-url attribute', code: '<a title="javascript:void(0)">x</a>' },
    { name: 'mailto assignment', code: "el.href = 'mailto:a@b.c';" },
    { name: 'empty expression container', code: '<a href={/* none */}>x</a>' },
    {
      name: 'open of a normal url',
      code: "window.open('https://example.com');",
    },
    {
      name: 'assign on a non-location',
      code: "Object.assign('javascript:x', {});",
    },
    {
      name: 'setAttribute of a non-url attr',
      code: "el.setAttribute('title', 'javascript:x');",
    },
    { name: 'plain function call', code: "run('javascript:x');" },
    { name: 'other assignment operator', code: "el.href += 'javascript:x';" },
  ],
  invalid: [
    {
      name: 'JSX href',
      code: '<a href="javascript:alert(1)">x</a>',
      errors: err,
    },
    {
      name: 'JSX expression',
      code: "<a href={'javascript:void(0)'}>x</a>",
      errors: err,
    },
    {
      name: 'JSX template',
      code: '<a href={`javascript:void(0)`}>x</a>',
      errors: err,
    },
    {
      name: 'mixed case',
      code: '<a href="JaVaScRiPt:alert(1)">x</a>',
      errors: err,
    },
    {
      name: 'leading space',
      code: '<a href=" javascript:alert(1)">x</a>',
      errors: err,
    },
    {
      name: 'embedded newline',
      code: "el.href = 'java\\nscript:alert(1)';",
      errors: err,
    },
    {
      name: 'form action',
      code: '<form action="javascript:go()" />',
      errors: err,
    },
    {
      name: 'namespaced xlink:href',
      code: '<use xlink:href="javascript:x" />',
      errors: err,
    },
    {
      name: 'assignment to location',
      code: "location = 'javascript:alert(1)';",
      errors: err,
    },
    {
      name: 'assignment to location.href',
      code: "window.location.href = 'javascript:alert(1)';",
      errors: err,
    },
    {
      name: 'location.assign',
      code: "location.assign('javascript:alert(1)');",
      errors: err,
    },
    {
      name: 'document.location.replace',
      code: "document.location.replace('javascript:alert(1)');",
      errors: err,
    },
    {
      name: 'window.open',
      code: "window.open('javascript:alert(1)');",
      errors: err,
    },
    { name: 'bare open', code: "open('javascript:alert(1)');", errors: err },
    {
      name: 'setAttribute',
      code: "a.setAttribute('href', 'javascript:alert(1)');",
      errors: err,
    },
    { name: 'img src', code: "img.src = 'javascript:alert(1)';", errors: err },
  ],
});

vitest.describe('isJavascriptUrl', () => {
  vitest.it('strips what the URL parser strips', () => {
    vitest.expect(isJavascriptUrl('\u0001 javascript:x')).toBe(true);
    vitest.expect(isJavascriptUrl('xjavascript:x')).toBe(false);
  });
});
