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

import { createHash } from 'node:crypto';
import { noInvalidSriIntegrity, isValidIntegrity } from './index';

const digest = (alg: string) =>
  `${alg}-${createHash(alg).update('x').digest('base64')}`;
const s256 = digest('sha256');
const s384 = digest('sha384');
const s512 = digest('sha512');
const err = [{ messageId: 'invalidIntegrity' as const }];

ruleTester.run('no-invalid-sri-integrity', noInvalidSriIntegrity, {
  valid: [
    { name: 'sha256', code: `<script src="a.js" integrity="${s256}" />` },
    {
      name: 'sha384 link',
      code: `<link rel="stylesheet" integrity="${s384}" />`,
    },
    { name: 'sha512 assignment', code: `el.integrity = '${s512}';` },
    {
      name: 'two tokens',
      code: `el.setAttribute('integrity', '${s256} ${s384}');`,
    },
    {
      name: 'options suffix',
      code: `el.integrity = '${s384}?ct=application/javascript';`,
    },
    { name: 'dynamic value', code: '<script integrity={hash} />' },
    {
      name: 'expression container with valid hash',
      code: `<script integrity={'${s256}'} />`,
    },
    { name: 'not a script element', code: '<div integrity="nope" />' },
    { name: 'spread attribute', code: '<script {...props} />' },
    { name: 'other attribute', code: '<script src="a.js" async />' },
    { name: 'valueless integrity', code: '<script integrity />' },
    { name: 'empty container', code: '<script integrity={/* x */} />' },
    { name: 'other property', code: "el.src = 'nope';" },
    { name: 'other setAttribute', code: "el.setAttribute('src', 'nope');" },
    { name: 'plain call', code: "setAttribute('integrity', 'nope');" },
    { name: 'compound assignment', code: "el.integrity += 'nope';" },
    {
      name: 'member call on a non-attribute method',
      code: "el.append('integrity');",
    },
  ],
  invalid: [
    { name: 'empty', code: '<script integrity="" />', errors: err },
    {
      name: 'wrong algorithm',
      code: `<script integrity="md5-${s256.slice(7)}" />`,
      errors: err,
    },
    {
      name: 'sha1',
      code: "el.integrity = 'sha1-2jmj7l5rSw0yVb/vlWAYkK/YBwk=';",
      errors: err,
    },
    {
      name: 'truncated digest',
      code: `<script integrity="${s256.slice(0, -6)}" />`,
      errors: err,
    },
    {
      name: 'sha384 digest labelled sha256',
      code: `<script integrity="sha256-${s384.slice(7)}" />`,
      errors: err,
    },
    {
      name: 'no algorithm',
      code: `<script integrity="${s256.slice(7)}" />`,
      errors: err,
    },
    {
      name: 'one bad token of two',
      code: `el.setAttribute('integrity', '${s256} sha384-abc');`,
      errors: err,
    },
    {
      name: 'expression container',
      code: "<link integrity={'nope'} />",
      errors: err,
    },
    { name: 'template', code: 'el.integrity = `nope`;', errors: err },
  ],
});

vitest.describe('isValidIntegrity', () => {
  vitest.it('rejects bad padding and accepts base64url', () => {
    vitest.expect(isValidIntegrity(`${s256}=`)).toBe(false);
    vitest
      .expect(isValidIntegrity(s256.replace(/\+/g, '-').replace(/\//g, '_')))
      .toBe(true);
    vitest.expect(isValidIntegrity('')).toBe(false);
  });
});
