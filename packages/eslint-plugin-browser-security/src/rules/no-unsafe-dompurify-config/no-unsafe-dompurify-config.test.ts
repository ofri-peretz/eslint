import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import * as vitest from 'vitest';

RuleTester.afterAll = vitest.afterAll;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.describe = vitest.describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

import { noUnsafeDompurifyConfig } from './index';

const err = [{ messageId: 'unsafeConfig' as const }];
const head = `import DOMPurify from 'dompurify';\n`;

ruleTester.run('no-unsafe-dompurify-config', noUnsafeDompurifyConfig, {
  valid: [
    {
      name: 'a name with no declaration of its own',
      code: `${head}function f() { arguments.sanitize(html, { SANITIZE_DOM: false }); }`,
    },
    {
      name: 'a tag list holding a name that is not known',
      code: `${head}DOMPurify.sanitize(html, { ADD_TAGS: [tag] });`,
    },
    {
      name: 'a member of a named export is not the purifier',
      code: `${head}import { hooks } from 'dompurify'; hooks.sanitize(html, { SANITIZE_DOM: false });`,
    },
    {
      name: 'a purifier held on an object nothing proves',
      code: `${head}this.purify.sanitize(html, { SANITIZE_DOM: false });`,
    },
    {
      name: 'a config name nothing declares',
      code: `${head}DOMPurify.sanitize(html, undeclared);`,
    },
    {
      name: 'a URI option that is not a regex literal',
      code: `${head}DOMPurify.sanitize(html, { ALLOWED_URI_REGEXP: pattern });`,
    },
    {
      name: 'an option that is not one of the protections',
      code: `${head}DOMPurify.sanitize(html, { RETURN_DOM: true });`,
    },
    {
      name: 'a spread and a computed option key',
      code: `${head}DOMPurify.sanitize(html, { ...base, [key]: true });`,
    },
    {
      name: 'a computed method that is not known',
      code: `${head}DOMPurify[method](html, { SANITIZE_DOM: false });`,
    },
    {
      name: 'a named import that takes no config',
      code: `${head}import { isValidAttribute } from 'dompurify'; isValidAttribute(a, b);`,
    },
    { name: 'defaults', code: `${head}DOMPurify.sanitize(html);` },
    {
      name: 'an allow-list of safe tags',
      code: `${head}DOMPurify.sanitize(html, { ALLOWED_TAGS: ['b', 'i', 'a'] });`,
    },
    {
      name: 'safe extra attribute',
      code: `${head}DOMPurify.sanitize(html, { ADD_ATTR: ['target'] });`,
    },
    {
      name: 'ALLOW_UNKNOWN_PROTOCOLS false',
      code: `${head}DOMPurify.sanitize(html, { ALLOW_UNKNOWN_PROTOCOLS: false });`,
    },
    {
      name: 'SANITIZE_DOM true',
      code: `${head}DOMPurify.sanitize(html, { SANITIZE_DOM: true });`,
    },
    {
      name: 'URI regexp that rejects javascript:',
      code: `${head}DOMPurify.sanitize(html, { ALLOWED_URI_REGEXP: /^https?:/i });`,
    },
    {
      name: 'a tag list that is dynamic',
      code: `${head}DOMPurify.sanitize(html, { ADD_TAGS: tags });`,
    },
    {
      name: 'a method with the same name on something else',
      code: `import DOMPurify from 'my-purify';
DOMPurify.sanitize(html, { ALLOW_UNKNOWN_PROTOCOLS: true });`,
    },
    {
      name: 'a local object named DOMPurify',
      code: `const DOMPurify = { sanitize() {} };
DOMPurify.sanitize(html, { SANITIZE_DOM: false });`,
    },
    {
      name: 'a global DOMPurify with no import',
      code: `DOMPurify.sanitize(html, { SANITIZE_DOM: false });`,
    },
    {
      name: 'other method on the package',
      code: `${head}DOMPurify.addHook('afterSanitizeAttributes', fn, { SANITIZE_DOM: false });`,
    },
    {
      name: 'config not a literal and not a const',
      code: `${head}DOMPurify.sanitize(html, makeConfig());`,
    },
    {
      name: 'a let config may be changed, so it is not read',
      code: `${head}let config = { SANITIZE_DOM: false };
config = safe;
DOMPurify.sanitize(html, config);`,
    },
    {
      name: 'a computed option name',
      code: `${head}DOMPurify.sanitize(html, { [name]: true });`,
    },
    {
      name: 'a spread in the config',
      code: `${head}DOMPurify.sanitize(html, { ...base });`,
    },
    {
      name: 'a bad regexp that is still not a literal',
      code: `${head}DOMPurify.sanitize(html, { ALLOWED_URI_REGEXP: pattern });`,
    },
    {
      name: 'a custom instance from another factory',
      code: `import DOMPurify from 'dompurify';
const purify = makePurifier(window);
purify.sanitize(html, { SANITIZE_DOM: false });`,
    },
    {
      name: 'setConfig with safe options',
      code: `${head}DOMPurify.setConfig({ ADD_ATTR: ['target'] });`,
    },
  ],
  invalid: [
    {
      name: 'unknown protocols allowed',
      code: `${head}DOMPurify.sanitize(html, { ALLOW_UNKNOWN_PROTOCOLS: true });`,
      errors: err,
    },
    {
      name: 'DOM clobbering protection off',
      code: `${head}DOMPurify.sanitize(html, { SANITIZE_DOM: false });`,
      errors: err,
    },
    {
      name: 'script added',
      code: `${head}DOMPurify.sanitize(html, { ADD_TAGS: ['script'] });`,
      errors: err,
    },
    {
      name: 'iframe allowed, mixed case',
      code: `${head}DOMPurify.sanitize(html, { ALLOWED_TAGS: ['b', 'IFRAME'] });`,
      errors: err,
    },
    {
      name: 'base tag allowed',
      code: `${head}DOMPurify.sanitize(html, { ADD_TAGS: ['base'] });`,
      errors: err,
    },
    {
      name: 'event handler attribute',
      code: `${head}DOMPurify.sanitize(html, { ADD_ATTR: ['onclick'] });`,
      errors: err,
    },
    {
      name: 'srcdoc attribute',
      code: `${head}DOMPurify.sanitize(html, { ALLOWED_ATTR: ['href', 'srcdoc'] });`,
      errors: err,
    },
    {
      name: 'URI regexp that accepts javascript:',
      code: `${head}DOMPurify.sanitize(html, { ALLOWED_URI_REGEXP: /.*/ });`,
      errors: err,
    },
    {
      name: 'config in a const',
      code: `${head}const config = { ALLOW_UNKNOWN_PROTOCOLS: true };
DOMPurify.sanitize(html, config);`,
      errors: err,
    },
    {
      name: 'setConfig',
      code: `${head}DOMPurify.setConfig({ SANITIZE_DOM: false });`,
      errors: err,
    },
    {
      name: 'string-keyed option',
      code: `${head}DOMPurify.sanitize(html, { 'SANITIZE_DOM': false });`,
      errors: err,
    },
    {
      name: 'isomorphic-dompurify',
      code: `import DOMPurify from 'isomorphic-dompurify';
DOMPurify.sanitize(html, { SANITIZE_DOM: false });`,
      errors: err,
    },
    {
      name: 'require',
      code: `const DOMPurify = require('dompurify');
DOMPurify.sanitize(html, { SANITIZE_DOM: false });`,
      errors: err,
    },
    {
      name: 'named import renamed',
      code: `import { sanitize as clean } from 'dompurify';
clean(html, { SANITIZE_DOM: false });`,
      errors: err,
    },
    {
      name: 'an instance from createDOMPurify',
      code: `import createDOMPurify from 'dompurify';
const purify = createDOMPurify(window);
purify.sanitize(html, { ALLOW_UNKNOWN_PROTOCOLS: true });`,
      errors: err,
    },
    {
      name: 'two unsafe options are two reports',
      code: `${head}DOMPurify.sanitize(html, { SANITIZE_DOM: false, ALLOW_UNKNOWN_PROTOCOLS: true });`,
      errors: [{ messageId: 'unsafeConfig' }, { messageId: 'unsafeConfig' }],
    },
  ],
});
