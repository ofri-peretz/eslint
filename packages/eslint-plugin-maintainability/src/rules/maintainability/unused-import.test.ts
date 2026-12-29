/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { unusedImport } from './unused-import';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('unused-import', unusedImport, {
  valid: [
    { name: 'allows a side-effect import', code: "import './side-effect';" },
    {
      name: 'allows an imported function that is called',
      code: "import { a } from 'x'; a();",
    },
    {
      name: 'allows a type import used in an annotation',
      code: "import type { T } from 'x'; const v: T = 1;",
    },
    {
      name: 'allows an import used in an implements clause',
      code: "import { A } from 'x'; class C implements A {}",
    },
    {
      name: 'allows a namespace import used in a type reference',
      code: "import * as ns from 'x'; type T = ns.U;",
    },
    {
      name: 'allows an unreferenced React default import',
      code: "import React from 'react';",
    },
    {
      name: 'allows a factory named by a @jsx comment',
      code: "/** @jsx h */ import { h } from 'x';",
    },
    {
      name: 'allows an import referenced by a JSDoc link tag',
      code: "import { T } from 'x'; /** {@link T} */ const a = 1;",
    },
    {
      name: 'allows an import referenced by a JSDoc param type',
      code: "import { T } from 'x'; /** @param {T} a */ function f(a) {}",
    },
    {
      name: 'allows an import that is re-exported',
      code: "import { a } from 'x'; export { a };",
    },
    {
      name: 'a classic JSX factory declared to the parser',
      code: "import { h } from 'preact'; const a = <div />;",
      languageOptions: {
        parserOptions: { jsxPragma: 'h', ecmaFeatures: { jsx: true } },
      },
    },
  ],
  invalid: [
    {
      name: '`h` is unused under the automatic JSX runtime',
      code: "import { h } from 'preact'; const a = <div />;",
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      errors: [{ messageId: 'unusedImport' }],
    },
    {
      name: 'reports an unused default import',
      code: "import a from 'x';",
      errors: [{ messageId: 'unusedImport' }],
    },
    {
      name: 'reports the one unused specifier beside a used one',
      code: "import { a, b } from 'x'; b();",
      errors: [{ messageId: 'unusedImport' }],
    },
    {
      name: 'reports an unused namespace import',
      code: "import * as ns from 'x';",
      errors: [{ messageId: 'unusedImport' }],
    },
    {
      name: 'reports an unused type import',
      code: "import type { T } from 'x';",
      errors: [{ messageId: 'unusedImport' }],
    },
    {
      name: 'reports an import mentioned only in a line comment',
      code: "import { T } from 'x'; // T\nconst a = 1;",
      errors: [{ messageId: 'unusedImport' }],
    },
  ],
});
