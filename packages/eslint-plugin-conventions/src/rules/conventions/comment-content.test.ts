import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { commentContent } from './comment-content';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

const errors = [{ messageId: 'violation' as const }];

ruleTester.run('comment-content', commentContent, {
  valid: [
    {
      name: 'accepts: correct spelling',
      code: '// The API returns JSON over HTTP.',
    },
    { name: 'accepts: part of a word', code: '// apis and jsonify' },
    {
      name: 'accepts: paths and file names',
      code: '// see src/api/url.ts, config.json and json.stringify',
    },
    { name: 'accepts: links', code: '// see https://github.com/a/b' },
    {
      name: 'accepts: code spans and quotes',
      code: '// pass `the url here` or "json" or \'css\'',
    },
    {
      name: 'accepts: calls, keys and assignments',
      code: '// url(x), json: true, url = x, css-loader, @github',
    },
    {
      name: 'accepts: JSDoc names and types',
      code: '/**\n * @param url the target\n * @param {Json} json body\n * @type {url}\n */',
    },
    {
      name: 'accepts: commented-out code',
      code: '// return url;\n// if (url) {\n// }\n// const f = () => url',
    },
    {
      name: 'accepts: fenced example',
      code: '/**\n * ```\n * fetch the url\n * ```\n */',
    },
    { name: 'accepts: eslint directive', code: '// eslint css and json' },
    { name: 'accepts: global directive', code: '/* global url */' },
    { name: 'accepts: globals directive', code: '/* globals url */' },
    {
      name: 'accepts: TypeScript directive',
      code: '// @ts-expect-error the url type',
    },
    {
      name: 'accepts: prettier directive',
      code: '// prettier-ignore the json table',
    },
    {
      name: 'accepts: empty table',
      code: '// the api',
      options: [{ extendDefaults: false }],
    },
    {
      name: 'accepts: defaults off',
      code: '// the api',
      options: [{ extendDefaults: false, terms: { npm: 'npm' } }],
    },
  ],
  invalid: [
    { name: 'reports: api', code: '// Uses api here', errors },
    { name: 'reports: css', code: '// Uses css here', errors },
    { name: 'reports: html', code: '// Uses html here', errors },
    { name: 'reports: http', code: '// Uses http here', errors },
    { name: 'reports: json', code: '// Uses json here', errors },
    { name: 'reports: url', code: '// Uses url here', errors },
    { name: 'reports: javascript', code: '// Uses javascript here', errors },
    { name: 'reports: typescript', code: '// Uses typescript here', errors },
    { name: 'reports: github', code: '// Uses github here', errors },
    { name: 'reports: graphql', code: '// Uses graphql here', errors },
    {
      name: 'reports: wrong mixed case at sentence end',
      code: '/* Written in Javascript. */',
      errors,
    },
    {
      name: 'reports: prose after a JSDoc name',
      code: '/** @param target the url to load */',
      errors,
    },
    {
      name: 'reports: prose after a fence closes',
      code: '/**\n * ```\n * x\n * ```\n * the api\n */',
      errors,
    },
    {
      name: 'reports: added term',
      code: '// Published to NPM',
      options: [{ terms: { npm: 'npm' } }],
      errors,
    },
  ],
});
