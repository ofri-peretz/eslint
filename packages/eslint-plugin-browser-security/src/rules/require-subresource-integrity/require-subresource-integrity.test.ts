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

import { requireSubresourceIntegrity } from './index';

const err = [{ messageId: 'missingIntegrity' as const }];
const HASH =
  'sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC';

ruleTester.run('require-subresource-integrity', requireSubresourceIntegrity, {
  valid: [
    {
      name: 'a member-expression tag',
      code: `<Foo.script src="https://cdn.example.com/a.js" />`,
    },
    {
      name: 'another method on a created element',
      code: `const s = document.createElement('script');
s.remove();`,
    },
    {
      name: 'a link with no rel',
      code: `<link href="https://cdn.example.com/a.css" />`,
    },
    {
      name: 'a script with a valueless attribute and no src',
      code: `<script async />`,
    },
    {
      name: 'an empty expression container',
      code: `<script src={/* later */} />`,
    },
    {
      name: 'a createElement with a dynamic tag',
      code: `const s = document.createElement(tag);
s.src = 'https://cdn.example.com/a.js';`,
    },
    {
      name: 'a compound assignment is not a load',
      code: `const s = document.createElement('script');
s.src += 'https://cdn.example.com/a.js';`,
    },
    {
      name: 'a computed property that is not known',
      code: `const s = document.createElement('script');
s[key] = 'https://cdn.example.com/a.js';`,
    },
    {
      name: 'setAttribute with a dynamic name',
      code: `const s = document.createElement('script');
s.setAttribute(name, 'https://cdn.example.com/a.js');`,
    },
    {
      name: 'a rel that is not known',
      code: `const l = document.createElement('link');
l.rel = kind;
l.href = 'https://cdn.example.com/a.css';`,
    },
    {
      name: 'element handed to a computed method',
      code: `const s = document.createElement('script');
s.src = 'https://cdn.example.com/a.js';
helpers[kind](s);`,
    },
    {
      name: 'a plain assignment to a variable',
      code: `let s;
s = 'https://cdn.example.com/a.js';`,
    },
    {
      name: 'http script is left to the transport rules',
      code: '<script src="http://cdn.example.com/a.js" />',
    },
    {
      name: 'script with integrity',
      code: `<script src="https://cdn.example.com/a.js" integrity="${HASH}" crossOrigin="anonymous" />`,
    },
    {
      name: 'stylesheet with integrity',
      code: `<link rel="stylesheet" href="https://cdn.example.com/a.css" integrity="${HASH}" />`,
    },
    {
      name: 'same-origin relative script',
      code: '<script src="/static/a.js" />',
    },
    {
      name: 'same-origin relative path without slash',
      code: '<script src="a.js" />',
    },
    {
      name: 'loopback host',
      code: '<script src="https://localhost:3000/a.js" />',
    },
    {
      name: 'ipv4 loopback',
      code: '<script src="https://127.0.0.1/a.js" />',
    },
    {
      name: 'a link that is not a stylesheet',
      code: '<link rel="preconnect" href="https://cdn.example.com" />',
    },
    {
      name: 'a link with an icon rel',
      code: '<link rel="icon" href="https://cdn.example.com/f.ico" />',
    },
    {
      name: 'dynamic src is not known',
      code: '<script src={url} />',
    },
    {
      name: 'a spread may carry integrity',
      code: '<script src="https://cdn.example.com/a.js" {...props} />',
    },
    {
      name: 'not a script element',
      code: '<img src="https://cdn.example.com/a.png" />',
    },
    {
      name: 'a component named Script',
      code: '<Script src="https://cdn.example.com/a.js" />',
    },
    {
      name: 'imperative script with integrity property',
      code: `const s = document.createElement('script');
s.src = 'https://cdn.example.com/a.js';
s.integrity = '${HASH}';
document.head.appendChild(s);`,
    },
    {
      name: 'imperative script with integrity attribute',
      code: `const s = document.createElement('script');
s.setAttribute('src', 'https://cdn.example.com/a.js');
s.setAttribute('integrity', '${HASH}');
document.head.appendChild(s);`,
    },
    {
      name: 'imperative same-origin script',
      code: `const s = document.createElement('script');
s.src = '/a.js';
document.head.appendChild(s);`,
    },
    {
      name: 'element handed to a helper that may set integrity',
      code: `const s = document.createElement('script');
s.src = 'https://cdn.example.com/a.js';
withIntegrity(s);`,
    },
    {
      name: 'imperative link that is not a stylesheet',
      code: `const l = document.createElement('link');
l.rel = 'preload';
l.href = 'https://cdn.example.com/a.woff2';`,
    },
    {
      name: 'a created div',
      code: `const d = document.createElement('div');
d.src = 'https://cdn.example.com/a.js';`,
    },
    {
      name: 'a created element never pointed at a URL',
      code: `const s = document.createElement('script');
s.textContent = 'run()';`,
    },
    {
      name: 'a plain object with a src property',
      code: `const o = {};
o.src = 'https://cdn.example.com/a.js';`,
    },
    {
      name: 'protocol relative loopback',
      code: '<script src="//localhost/a.js" />',
    },
  ],
  invalid: [
    {
      name: 'a namespaced attribute does not hide the src',
      code: '<script data:x="1" src="https://cdn.example.com/a.js" />',
      errors: err,
    },
    {
      name: 'cross-origin script',
      code: '<script src="https://cdn.example.com/a.js" />',
      errors: err,
    },
    {
      name: 'protocol-relative script',
      code: '<script src="//cdn.example.com/a.js" />',
      errors: err,
    },
    {
      name: 'upper-case scheme',
      code: '<script src="HTTPS://cdn.example.com/a.js" />',
      errors: err,
    },
    {
      name: 'src in an expression container',
      code: '<script src={"https://cdn.example.com/a.js"} />',
      errors: err,
    },
    {
      name: 'cross-origin stylesheet',
      code: '<link rel="stylesheet" href="https://cdn.example.com/a.css" />',
      errors: err,
    },
    {
      name: 'stylesheet among several rel tokens',
      code: '<link rel="alternate stylesheet" href="https://cdn.example.com/a.css" />',
      errors: err,
    },
    {
      name: 'imperative script via property',
      code: `const s = document.createElement('script');
s.src = 'https://cdn.example.com/a.js';
document.head.appendChild(s);`,
      errors: err,
    },
    {
      name: 'imperative script via setAttribute',
      code: `const s = document.createElement('script');
s.setAttribute('src', 'https://cdn.example.com/a.js');
document.body.append(s);`,
      errors: err,
    },
    {
      name: 'imperative stylesheet',
      code: `const l = document.createElement('link');
l.rel = 'stylesheet';
l.href = 'https://cdn.example.com/a.css';
document.head.appendChild(l);`,
      errors: err,
    },
    {
      name: 'imperative stylesheet via setAttribute',
      code: `const l = document.createElement('LINK');
l.setAttribute('rel', 'stylesheet');
l.setAttribute('href', '//cdn.example.com/a.css');`,
      errors: err,
    },
    {
      name: 'insertion does not count as configuring it',
      code: `const s = document.createElement('script');
s.src = 'https://cdn.example.com/a.js';
parent.insertBefore(s, anchor);`,
      errors: err,
    },
  ],
});
