import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import * as vitest from 'vitest';

import { noUnsafeDompurifyConfig } from './index';

RuleTester.afterAll = vitest.afterAll;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.describe = vitest.describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const err = [{ messageId: 'unsafeConfig' as const }];
const strict = [{ strict: true }] as const;
const head = `import DOMPurify from 'dompurify';\n`;
const factory = `import createDOMPurify from 'dompurify';\n`;
const bad = `{ SANITIZE_DOM: false }`;
const call = (config: string) => `${head}DOMPurify.sanitize(html, ${config});`;

ruleTester.run('no-unsafe-dompurify-config options', noUnsafeDompurifyConfig, {
  valid: [
    {
      name: 'should accept SAFE_FOR_XML left on',
      code: call(`{ SAFE_FOR_XML: true }`),
    },
    {
      name: 'should accept a tag DOMPurify allows by default when not strict',
      code: call(`{ ALLOWED_TAGS: ['form', 'style', 'svg', 'math'] }`),
    },
    {
      name: 'should accept WHOLE_DOCUMENT when not strict',
      code: call(`{ WHOLE_DOCUMENT: true }`),
    },
    {
      name: 'should accept RETURN_TRUSTED_TYPE false when not strict',
      code: call(`{ RETURN_TRUSTED_TYPE: false }`),
    },
    {
      name: 'should accept WHOLE_DOCUMENT false when strict',
      code: call(`{ WHOLE_DOCUMENT: false }`),
      options: strict,
    },
    {
      name: 'should accept RETURN_TRUSTED_TYPE true when strict',
      code: call(`{ RETURN_TRUSTED_TYPE: true }`),
      options: strict,
    },
    {
      name: 'should accept a formatting tag when strict',
      code: call(`{ ADD_TAGS: ['b'] }`),
      options: strict,
    },
    {
      name: 'should accept a non-URL attribute marked URI safe',
      code: call(`{ ADD_URI_SAFE_ATTR: ['data-id'] }`),
    },
    {
      name: 'should accept a URI regexp whose every branch is anchored',
      code: call(`{ ALLOWED_URI_REGEXP: /^https:|^mailto:/i }`),
    },
    {
      name: 'should accept a URI regexp anchored inside a group',
      code: call(`{ ALLOWED_URI_REGEXP: /(?:^https:|(^tel:))[0-9|]+/ }`),
    },
    {
      name: 'should accept a URI regexp anchored in a named group',
      code: call(`{ ALLOWED_URI_REGEXP: /(?<scheme>^https:)/ }`),
    },
    {
      name: 'should read brackets, escapes and pipes inside a group as text',
      code: call(`{ ALLOWED_URI_REGEXP: /(^a[)|\\]]\\)|^b)/ }`),
    },
    {
      name: 'should ignore an instance of an unrelated package',
      code: `import create from 'my-purify';\ncreate(window).sanitize(html, ${bad});`,
    },
    {
      name: 'should ignore the result of a purifier method',
      code: `${head}DOMPurify.addHook(a).sanitize(html, ${bad});`,
    },
    {
      name: 'should ignore a variable assigned twice',
      code: `${factory}let p;\np = createDOMPurify(window);\np = other;\np.sanitize(html, ${bad});`,
    },
    {
      name: 'should ignore a const-like variable that is later reassigned',
      code: `${factory}let p = createDOMPurify(window);\np = other;\np.sanitize(html, ${bad});`,
    },
    {
      name: 'should ignore a variable that is never assigned',
      code: `${head}let p;\np.sanitize(html, ${bad});`,
    },
    {
      name: 'should ignore a variable whose only write has no value',
      code: `${head}let p;\np++;\np.sanitize(html, ${bad});`,
    },
    {
      name: 'should end on a variable assigned from itself',
      code: `${head}let p;\np = p.x;\np.sanitize(html, ${bad});`,
    },
    {
      name: 'should ignore a parameter',
      code: `${head}function f(p) { p.sanitize(html, ${bad}); }`,
    },
    {
      name: 'should ignore an array-destructured instance member',
      code: `${factory}const [clean] = createDOMPurify(window);\nclean(html, ${bad});`,
    },
    {
      name: 'should ignore a rest element taken from an instance',
      code: `${factory}const { ...rest } = createDOMPurify(window);\nrest(html, ${bad});`,
    },
    {
      name: 'should ignore a nested destructuring of an instance',
      code: `${factory}const { a: { clean } } = createDOMPurify(window);\nclean(html, ${bad});`,
    },
    {
      name: 'should ignore a runtime key destructured from an instance',
      code: `${factory}const { [key]: clean } = createDOMPurify(window);\nclean(html, ${bad});`,
    },
    {
      name: 'should ignore a method that only Object.prototype defines',
      code: `${head}import { toString } from 'dompurify';\ntoString(html, ${bad});`,
    },
    {
      name: 'should ignore an unknown member of an instance',
      code: `${factory}const { isSupported } = createDOMPurify(window);\nisSupported(html, ${bad});`,
    },
  ],
  invalid: [
    {
      name: 'should report SAFE_FOR_XML turned off',
      code: call(`{ SAFE_FOR_XML: false }`),
      errors: err,
    },
    {
      name: 'should report a meta tag being added',
      code: call(`{ ADD_TAGS: ['meta'] }`),
      errors: err,
    },
    {
      name: 'should report a link tag being allowed',
      code: call(`{ ALLOWED_TAGS: ['link'] }`),
      errors: err,
    },
    {
      name: 'should report a form tag when strict',
      code: call(`{ ADD_TAGS: ['FORM'] }`),
      options: strict,
      errors: err,
    },
    {
      name: 'should report WHOLE_DOCUMENT when strict',
      code: call(`{ WHOLE_DOCUMENT: true }`),
      options: strict,
      errors: err,
    },
    {
      name: 'should report RETURN_TRUSTED_TYPE false when strict',
      code: call(`{ RETURN_TRUSTED_TYPE: false }`),
      options: strict,
      errors: err,
    },
    {
      name: 'should report an event handler name with a suffix',
      code: call(`{ ADD_ATTR: ['onPointer-down'] }`),
      errors: err,
    },
    {
      name: 'should report href marked URI safe',
      code: call(`{ ADD_URI_SAFE_ATTR: ['HREF'] }`),
      errors: err,
    },
    {
      name: 'should report a URI regexp with no anchor',
      code: call(`{ ALLOWED_URI_REGEXP: /https:/ }`),
      errors: err,
    },
    {
      name: 'should report a URI regexp with one unanchored branch',
      code: call(`{ ALLOWED_URI_REGEXP: /^https:|mailto:/ }`),
      errors: err,
    },
    {
      name: 'should report a URI regexp anchored only in an optional group',
      code: call(`{ ALLOWED_URI_REGEXP: /(^https)?:x/ }`),
      errors: err,
    },
    {
      name: 'should report a URI regexp that starts with a lookahead',
      code: call(`{ ALLOWED_URI_REGEXP: /(?=https:)/ }`),
      errors: err,
    },
    {
      name: 'should report an anchored URI regexp that accepts javascript',
      code: call(`{ ALLOWED_URI_REGEXP: /^[a-z]+:/ }`),
      errors: err,
    },
    {
      name: 'should report an instance called without being stored',
      code: `${factory}createDOMPurify(window).sanitize(html, ${bad});`,
      errors: err,
    },
    {
      name: 'should report a required factory called inline',
      code: `require('dompurify')(window).sanitize(html, ${bad});`,
      errors: err,
    },
    {
      name: 'should report an instance built with new',
      code: `${factory}new createDOMPurify(window).sanitize(html, ${bad});`,
      errors: err,
    },
    {
      name: 'should report an instance assigned after its declaration',
      code: `${factory}let p;\np = createDOMPurify(window);\np.sanitize(html, ${bad});`,
      errors: err,
    },
    {
      name: 'should report a method destructured from an instance',
      code: `${factory}const { sanitize: clean } = createDOMPurify(window);\nclean(html, ${bad});`,
      errors: err,
    },
    {
      name: 'should report a method taken off an instance',
      code: `${factory}const p = createDOMPurify(window);\nconst clean = p.sanitize;\nclean(html, ${bad});`,
      errors: err,
    },
    {
      name: 'should report a non-null asserted instance',
      code: `${factory}const p = createDOMPurify(window);\np!.sanitize(html, ${bad});`,
      errors: err,
    },
    {
      name: 'should report a parenthesised optional chain callee',
      code: `${head}(DOMPurify?.sanitize)(html, ${bad});`,
      errors: err,
    },
  ],
});
