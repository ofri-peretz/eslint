/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidFileInputAccept } from './no-invalid-file-input-accept';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2024,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run('no-invalid-file-input-accept', noInvalidFileInputAccept, {
  valid: [
    {
      name: 'allows: const a = <input type="file" accept=".png, image/*" />;',
      code: 'const a = <input type="file" accept=".png, image/*" />;',
    },
    {
      name: 'allows: const a = <input type="file" accept="image/jpg" {...p} />;',
      code: 'const a = <input type="file" accept="image/jpg" {...p} />;',
    },
    {
      name: 'allows: const a = <input type="text" accept="png" />;',
      code: 'const a = <input type="text" accept="png" />;',
    },
    {
      name: 'allows: const a = <input accept="png" />;',
      code: 'const a = <input accept="png" />;',
    },
    {
      name: 'allows: const a = <input type={t} accept="png" />;',
      code: 'const a = <input type={t} accept="png" />;',
    },
    {
      name: 'allows: const a = <input type="file" accept={types} />;',
      code: 'const a = <input type="file" accept={types} />;',
    },
    {
      name: 'allows: const a = <input type="file" accept={} />;',
      code: 'const a = <input type="file" accept={} />;',
    },
    {
      name: 'allows: const a = <input type="file" />;',
      code: 'const a = <input type="file" />;',
    },
    {
      name: 'allows: const a = <input type="file" accept="" />;',
      code: 'const a = <input type="file" accept="" />;',
    },
    {
      name: 'allows: const a = <Input type="file" accept="png" />;',
      code: 'const a = <Input type="file" accept="png" />;',
    },
    {
      name: 'allows: const a = <a.input type="file" accept="png" />;',
      code: 'const a = <a.input type="file" accept="png" />;',
    },
    { name: 'allows: link.accept = "text";', code: 'link.accept = "text";' },
    {
      name: "allows: const i = document.createElement('a'); i.accept = 'png';",
      code: "const i = document.createElement('a'); i.accept = 'png';",
    },
    { name: "allows: i.accept += 'png';", code: "i.accept += 'png';" },
    {
      name: "allows: make('input').accept = 'png';",
      code: "make('input').accept = 'png';",
    },
    {
      name: "allows: document.querySelector(s).accept = 'png';",
      code: "document.querySelector(s).accept = 'png';",
    },
    {
      name: "allows: document.getElementById('x').accept = 'png';",
      code: "document.getElementById('x').accept = 'png';",
    },
  ],
  invalid: [
    {
      name: 'reports: const a = <input type="file" accept />;',
      code: 'const a = <input type="file" accept />;',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: const a = <input type="file" accept="text/plain;charset=utf-8" />;',
      code: 'const a = <input type="file" accept="text/plain;charset=utf-8" />;',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: const a = <input type="file" accept="png" />;',
      code: 'const a = <input type="file" accept="png" />;',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: const a = <input {...p} type="file" accept="image/jpg" />;',
      code: 'const a = <input {...p} type="file" accept="image/jpg" />;',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: const a = <input type='file' accept={'.png,,.gif'} />;",
      code: "const a = <input type='file' accept={'.png,,.gif'} />;",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: const a = <input type="file" accept="*/*" />;',
      code: 'const a = <input type="file" accept="*/*" />;',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: const a = <input type="file" accept="image/a b" />;',
      code: 'const a = <input type="file" accept="image/a b" />;',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: const a = <input type="file" accept=".p ng" />;',
      code: 'const a = <input type="file" accept=".p ng" />;',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: const i = document.createElement('input'); i.accept = 'pdf';",
      code: "const i = document.createElement('input'); i.accept = 'pdf';",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: document.querySelector('input[type=\"file\"]').accept = 'pdf';",
      code: "document.querySelector('input[type=\"file\"]').accept = 'pdf';",
      errors: [{ messageId: 'invalid' }],
    },
  ],
});

ruleTester.run(
  'no-invalid-file-input-accept (edges)',
  noInvalidFileInputAccept,
  {
    valid: [
      {
        name: 'leaves an accept set to a regex',
        code: "document.createElement('input').accept = /a/;",
      },
      {
        name: 'leaves an accept set to a bigint',
        code: "document.createElement('input').accept = 1n;",
      },
      {
        name: 'leaves an accept set to undefined',
        code: "document.createElement('input').accept = undefined;",
      },
      {
        name: 'leaves an accept set to void',
        code: "document.createElement('input').accept = void 0;",
      },
      {
        name: 'leaves an accept set to a logical not',
        code: "document.createElement('input').accept = !x;",
      },
    ],
    invalid: [],
  },
);
