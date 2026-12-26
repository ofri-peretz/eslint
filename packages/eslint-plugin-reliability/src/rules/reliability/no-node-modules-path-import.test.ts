/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noNodeModulesPathImport } from './no-node-modules-path-import';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const internal = (path: string) => [
  { messageId: 'internalPath' as const, data: { path } },
];

ruleTester.run('no-node-modules-path-import', noNodeModulesPathImport, {
  valid: [
    { name: 'a package name', code: "import x from 'lodash';" },
    { name: 'a published subpath', code: "import x from 'lodash/fp';" },
    {
      name: 'a directory that merely contains the words',
      code: "import x from './my_node_modules_backup/x';",
    },
    {
      name: 'a file named like the directory',
      code: "import x from './node_modules.json';",
    },
    {
      name: 'a relative import',
      code: "import x from '../utils';",
    },
    {
      name: 'a bare side-effect import',
      code: "import 'reflect-metadata';",
    },
    {
      name: 'a re-export of a package',
      code: "export * from 'zod'; export { a } from './a';",
    },
    { name: 'an export with no source', code: 'const a = 1; export { a };' },
    {
      name: 'a variable path is not a static specifier',
      code: 'const p = "a/node_modules/b"; require(p); import(p);',
    },
    {
      name: 'a template with an interpolation is not static',
      code: 'const d = "x"; import(`./${d}/node_modules/y`);',
    },
    {
      name: 'a non-string require argument',
      code: 'require(42); require();',
    },
    {
      name: 'a local function named require is not the loader',
      code: 'function require(p) { return p; } require("a/node_modules/b");',
    },
    {
      name: 'a parameter named require is not the loader',
      code: 'function load(require) { return require("a/node_modules/b"); }',
    },
    {
      name: 'the path only appears in a string that is not a specifier',
      code: 'const note = "see node_modules/foo"; log(note);',
    },
    {
      name: 'a method named require on another object',
      code: 'loader.require("a/node_modules/b");',
    },
    {
      name: 'an unrelated member call named resolve',
      code: 'path.resolve("a/node_modules/b");',
    },
    {
      name: 'require.resolve of a package',
      code: 'require.resolve("lodash");',
    },
    {
      name: 'import = require of a package',
      code: "import fs = require('fs');",
    },
    {
      name: 'import() of a non-string expression',
      code: 'import(getPath());',
    },
  ],
  invalid: [
    {
      name: 'a computed require.resolve',
      code: "require['resolve']('a/node_modules/b');",
      errors: internal('a/node_modules/b'),
    },
    {
      name: 'import declaration',
      code: "import x from 'lib/node_modules/dep/index.js';",
      errors: internal('lib/node_modules/dep/index.js'),
    },
    {
      name: 'leading relative path',
      code: "import x from '../node_modules/dep';",
      errors: internal('../node_modules/dep'),
    },
    {
      name: 'a bare node_modules path',
      code: "import x from 'node_modules/dep';",
      errors: internal('node_modules/dep'),
    },
    {
      name: 'a Windows path',
      code: "import x from '..\\\\node_modules\\\\dep';",
      errors: internal('..\\node_modules\\dep'),
    },
    {
      name: 'a side-effect import',
      code: "import '../node_modules/polyfill';",
      errors: internal('../node_modules/polyfill'),
    },
    {
      name: 'export all',
      code: "export * from '../node_modules/dep';",
      errors: internal('../node_modules/dep'),
    },
    {
      name: 'named re-export',
      code: "export { a } from '../node_modules/dep';",
      errors: internal('../node_modules/dep'),
    },
    {
      name: 'dynamic import',
      code: "const m = import('../node_modules/dep');",
      errors: internal('../node_modules/dep'),
    },
    {
      name: 'dynamic import of an interpolation-free template',
      code: 'const m = import(`../node_modules/dep`);',
      errors: internal('../node_modules/dep'),
    },
    {
      name: 'require',
      code: "const d = require('../node_modules/dep');",
      errors: internal('../node_modules/dep'),
    },
    {
      name: 'require.resolve',
      code: "const p = require.resolve('../node_modules/dep/package.json');",
      errors: internal('../node_modules/dep/package.json'),
    },
    {
      name: 'import = require',
      code: "import d = require('../node_modules/dep');",
      errors: internal('../node_modules/dep'),
    },
    {
      name: 'a type-only import still names the internal file',
      code: "import type { T } from '../node_modules/dep/types';",
      errors: internal('../node_modules/dep/types'),
    },
    {
      name: 'require nested in a function that does not declare it',
      code: "function load() { return require('../node_modules/dep'); }",
      errors: internal('../node_modules/dep'),
    },
  ],
});
