/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noBlobToFile } from './no-blob-to-file';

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

ruleTester.run('no-blob-to-file', noBlobToFile, {
  valid: [
    {
      name: 'allows: const f = new File([blob], "a");',
      code: 'const f = new File([blob], "a");',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); upload(file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); upload(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL(file); log(file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL(file); log(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL?.(file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL?.(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); URL?.createObjectURL(file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); URL?.createObjectURL(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL(file, 1);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL(file, 1);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); URL.revokeObjectURL(file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); URL.revokeObjectURL(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); q.createObjectURL(file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); q.createObjectURL(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(form); d.append("f", f',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(form); d.append("f", file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); d.append("f", file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); d.append("f", file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(); d.append(file, "n")',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(); d.append(file, "n");',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(); d.append("f", file,',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(); d.append("f", file, "n", 1);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); file.text();',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); file.text();',
    },
    {
      name: 'allows: let blob = new Blob(); let file = new File([blob], "a"); URL.createObjectURL(file);',
      code: 'let blob = new Blob(); let file = new File([blob], "a"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const blob = new Blob(), x = 1; const file = new File([blob], "a"), y = 2; URL.createObjectURL(file);',
      code: 'const blob = new Blob(), x = 1; const file = new File([blob], "a"), y = 2; URL.createObjectURL(file);',
    },
    {
      name: 'allows: export const file = new File([b], "a"); URL.createObjectURL(file);',
      code: 'export const file = new File([b], "a"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const { a } = new File([b], "a");',
      code: 'const { a } = new File([b], "a");',
    },
    {
      name: 'allows: let z; const file = make(); URL.createObjectURL(file);',
      code: 'let z; const file = make(); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], name); URL.createObjectURL(file);',
      code: 'const blob = new Blob(); const file = new File([blob], name); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const file = new File([b, c], "a"); URL.createObjectURL(file);',
      code: 'const file = new File([b, c], "a"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const file = new File(b, "a"); URL.createObjectURL(file);',
      code: 'const file = new File(b, "a"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const file = new File([...b], "a"); URL.createObjectURL(file);',
      code: 'const file = new File([...b], "a"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const file = new File([b], "a"); URL.createObjectURL(file);',
      code: 'const file = new File([b], "a"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const blob = "text"; const file = new File([blob], "a"); URL.createObjectURL(file);',
      code: 'const blob = "text"; const file = new File([blob], "a"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a", { type: "x" }); URL.createObjectURL(file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a", { type: "x" }); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const blob = new Blob(p, o); const file = new File([blob], "a"); URL.createObjectURL(file);',
      code: 'const blob = new Blob(p, o); const file = new File([blob], "a"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const file = new File([blob], "a"); URL.createObjectURL(file); const blob = new Blob();',
      code: 'const file = new File([blob], "a"); URL.createObjectURL(file); const blob = new Blob();',
    },
    {
      name: 'allows: const Blob = q; const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL(file);',
      code: 'const Blob = q; const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL(file);',
    },
    {
      name: 'allows: const blob = new Blob(); const file = new File([blob], "a.png"); { const blob = 1; URL.createObjectURL(file); ',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); { const blob = 1; URL.createObjectURL(file); }',
    },
  ],
  invalid: [
    {
      name: 'the only use may sit in a nested scope that still sees the blob',
      code: "const blob = new Blob(); const file = new File([blob], 'a'); function send() { URL.createObjectURL(file); }",
      errors: [{ messageId: 'blobToFile' }],
    },
    {
      name: 'reports: const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL(file);',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); URL.createObjectURL(file);',
      errors: [{ messageId: 'blobToFile' }],
    },
    {
      name: 'reports: const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(); d.append("f", file)',
      code: 'const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(); d.append("f", file);',
      errors: [{ messageId: 'blobToFile' }],
    },
    {
      name: 'reports: function f() { const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(); d.se',
      code: 'function f() { const blob = new Blob(); const file = new File([blob], "a.png"); const d = new FormData(); d.set("f", file, "n"); }',
      errors: [{ messageId: 'blobToFile' }],
    },
    {
      name: 'reports: const a = new File(p, "n"); const file = new File([a], "b"); URL.createObjectURL(file);',
      code: 'const a = new File(p, "n"); const file = new File([a], "b"); URL.createObjectURL(file);',
      errors: [{ messageId: 'blobToFile' }],
    },
  ],
});
