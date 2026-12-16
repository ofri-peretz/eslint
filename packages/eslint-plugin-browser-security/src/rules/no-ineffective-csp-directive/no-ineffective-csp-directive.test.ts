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

import { noIneffectiveCspDirective, headerOnlyDirectives } from './index';

const err = (directive: string) => [
  { messageId: 'ineffectiveDirective' as const, data: { directive } },
];

ruleTester.run('no-ineffective-csp-directive', noIneffectiveCspDirective, {
  valid: [
    {
      name: 'dynamic http-equiv attribute',
      code: '<meta httpEquiv={kind} content="sandbox" />',
    },
    {
      name: 'dynamic http-equiv via setAttribute',
      code: "m.setAttribute('http-equiv', kind); m.setAttribute('content', \"sandbox\");",
    },
    {
      name: 'content without a value via setAttribute',
      code: "m.setAttribute('content');",
    },
    {
      name: 'dynamic attribute name via setAttribute',
      code: 'm.setAttribute(name, "sandbox");',
    },
    {
      name: 'compound assignment is ignored',
      code: 'm.content += "sandbox"; x = 1;',
    },
    {
      name: 'supported directives in meta',
      code: `<meta httpEquiv="Content-Security-Policy" content="default-src 'self'; img-src https:" />`,
    },
    {
      name: 'frame-ancestors outside a CSP meta',
      code: '<meta name="x" content="frame-ancestors none" />',
    },
    {
      name: 'a non-meta element',
      code: '<div http-equiv="Content-Security-Policy" content="frame-ancestors none" />',
    },
    {
      name: 'dynamic content',
      code: '<meta httpEquiv="Content-Security-Policy" content={policy} />',
    },
    {
      name: 'meta without http-equiv',
      code: '<meta content="frame-ancestors none" />',
    },
    {
      name: 'spread attribute and valueless attr',
      code: '<meta {...rest} charSet />',
    },
    {
      name: 'meta with an empty content container',
      code: '<meta httpEquiv="Content-Security-Policy" content={/* x */} />',
    },
    {
      name: 'DOM meta with supported policy',
      code: "const m = document.createElement('meta'); m.httpEquiv = 'Content-Security-Policy'; m.content = \"default-src 'self'\";",
    },
    {
      name: 'content assigned without http-equiv',
      code: "const m = document.createElement('meta'); m.content = 'frame-ancestors none';",
    },
    {
      name: 'non-identifier receiver',
      code: "a.b.httpEquiv = 'Content-Security-Policy'; a.b.content = 'sandbox';",
    },
    { name: 'computed assignment target', code: "m[k] = 'sandbox';" },
    {
      name: 'plain function call',
      code: "setAttribute('content', 'sandbox');",
    },
    {
      name: 'a prose mention',
      code: "const msg = 'frame-ancestors is header only';",
    },
  ],
  invalid: [
    {
      name: 'frame-ancestors',
      code: `<meta httpEquiv="Content-Security-Policy" content="frame-ancestors 'none'" />`,
      errors: err('frame-ancestors'),
    },
    {
      name: 'report-uri, kebab attr',
      code: '<meta http-equiv="content-security-policy" content="default-src \'self\'; report-uri /r" />',
      errors: err('report-uri'),
    },
    {
      name: 'report-to',
      code: '<meta httpEquiv="Content-Security-Policy" content="report-to csp" />',
      errors: err('report-to'),
    },
    {
      name: 'sandbox in an expression container',
      code: `<meta httpEquiv="Content-Security-Policy" content={'sandbox allow-scripts'} />`,
      errors: err('sandbox'),
    },
    {
      name: 'report-only meta',
      code: '<meta httpEquiv="Content-Security-Policy-Report-Only" content="SANDBOX" />',
      errors: err('sandbox'),
    },
    {
      name: 'two ineffective directives',
      code: '<meta httpEquiv="Content-Security-Policy" content="sandbox; frame-ancestors none" />',
      errors: [...err('sandbox'), ...err('frame-ancestors')],
    },
    {
      name: 'DOM assignments',
      code: "const m = document.createElement('meta'); m.httpEquiv = 'Content-Security-Policy'; m.content = 'sandbox';",
      errors: err('sandbox'),
    },
    {
      name: 'DOM setAttribute',
      code: "m.setAttribute('http-equiv', 'Content-Security-Policy'); m.setAttribute('content', 'frame-ancestors none');",
      errors: err('frame-ancestors'),
    },
  ],
});

vitest.describe('headerOnlyDirectives', () => {
  vitest.it('matches whole directive names only', () => {
    vitest
      .expect(headerOnlyDirectives("script-src 'self'; sandbox"))
      .toEqual(['sandbox']);
    vitest.expect(headerOnlyDirectives('sandboxed-thing x')).toEqual([]);
    vitest.expect(headerOnlyDirectives(';;')).toEqual([]);
  });
});
