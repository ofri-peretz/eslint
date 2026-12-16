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

import { noDocumentCookie } from './index';

const err = [{ messageId: 'documentCookie' as const }];

ruleTester.run('no-document-cookie', noDocumentCookie, {
  valid: [
    { name: 'a read', code: 'const c = document.cookie;' },
    {
      name: 'the Cookie Store API',
      code: "cookieStore.set({ name: 'a', value: 'b' });",
    },
    {
      name: 'a local object named cookie',
      code: "const o = {}; o.cookie = 'a=b';",
    },
    {
      name: 'a shadowed receiver that is not document',
      code: "other.cookie = 'a=b';",
    },
    { name: 'a computed unrelated key', code: "document[key] = 'a=b';" },
  ],
  invalid: [
    { name: 'assignment', code: "document.cookie = 'a=b';", errors: err },
    {
      name: 'window.document',
      code: "window.document.cookie = 'a=b';",
      errors: err,
    },
    {
      name: 'globalThis.document',
      code: "globalThis.document.cookie = 'a=b';",
      errors: err,
    },
    {
      name: 'compound assignment',
      code: "document.cookie += '; Secure';",
      errors: err,
    },
    {
      name: 'dynamic value',
      code: "document.cookie = name + '=' + value;",
      errors: err,
    },
    { name: 'computed key', code: "document['cookie'] = 'a=b';", errors: err },
  ],
});
