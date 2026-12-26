/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnnecessaryPolyfills } from '../../rules/maintainability/no-unnecessary-polyfills';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const modern = [
  { targets: { chrome: '120', firefox: '120', safari: '17', node: '20' } },
];
const old = [{ targets: { chrome: '40', node: '4' } }];

const flagged = (name: string, feature: string) => ({
  messageId: 'unnecessaryPolyfill' as const,
  data: { name, feature },
});

ruleTester.run('no-unnecessary-polyfills', noUnnecessaryPolyfills, {
  valid: [
    {
      name: 'no options means no targets',
      code: "import assign from 'object-assign';",
    },
    {
      name: 'an options object without targets',
      code: "import assign from 'object-assign';",
      options: [{}],
    },
    {
      name: 'empty targets',
      code: "import assign from 'object-assign';",
      options: [{ targets: {} }],
    },
    {
      name: 'a target that predates the feature',
      code: "import assign from 'object-assign';",
      options: old,
    },
    {
      name: 'one target of several predates the feature',
      code: "import assign from 'object-assign';",
      options: [{ targets: { chrome: '120', node: '2' } }],
    },
    {
      name: 'a target engine the table has no data for',
      code: "import assign from 'object-assign';",
      options: [{ targets: { chrome: '120', opera: '100' } }],
    },
    {
      name: 'an engine without data for that package',
      code: "import 'whatwg-fetch';",
      options: [{ targets: { chrome: '120', node: '20' } }],
    },
    {
      name: 'a target version that is not numeric',
      code: "import assign from 'object-assign';",
      options: [{ targets: { chrome: 'latest' } }],
    },
    {
      name: 'a target version with a suffix',
      code: "import assign from 'object-assign';",
      options: [{ targets: { chrome: '120-beta' } }],
    },
    {
      name: 'an unknown package',
      code: "import x from 'left-pad';",
      options: modern,
    },
    {
      name: 'a package named like an object member',
      code: "import x from 'constructor';",
      options: modern,
    },
    {
      name: 'a subpath of a polyfill package',
      code: "import assign from 'object-assign/index';",
      options: modern,
    },
    {
      name: 'an import in a different case',
      code: "import x from 'Object-Assign';",
      options: modern,
    },
    {
      name: 'a relative file with the same name',
      code: "import x from './object-assign';",
      options: modern,
    },
    {
      name: 'a dynamic import with a variable',
      code: 'import(name);',
      options: modern,
    },
    {
      name: 'a dynamic import with a template expression',
      code: 'import(`object-${x}`);',
      options: modern,
    },
    {
      name: 'require with a variable',
      code: 'require(name);',
      options: modern,
    },
    {
      name: 'require with two arguments',
      code: "require('object-assign', 1);",
      options: modern,
    },
    { name: 'require with no arguments', code: 'require();', options: modern },
    {
      name: 'require with a spread argument',
      code: 'require(...names);',
      options: modern,
    },
    {
      name: 'an optional require call',
      code: "require?.('object-assign');",
      options: modern,
    },
    {
      name: 'a call of another function',
      code: "load('object-assign');",
      options: modern,
    },
    {
      name: 'a member call named require',
      code: "loader.require('object-assign');",
      options: modern,
    },
    {
      name: 'a string subscript require',
      code: "loader['require']('object-assign');",
      options: modern,
    },
    {
      name: 'a shadowed require parameter',
      code: "function f(require) { return require('object-assign'); }",
      options: modern,
    },
    {
      name: 'a locally declared require',
      code: "const require = make(); require('object-assign');",
      options: modern,
    },
    {
      name: 'a string that is not an import',
      code: "const x = 'object-assign';",
      options: modern,
    },
    {
      name: 'a computed key with the package name',
      code: "const x = { ['object-assign']: 1 };",
      options: modern,
    },
    {
      name: 'a re-export is not examined',
      code: "export { default } from 'object-assign';",
      options: modern,
    },
    {
      name: 'an old target with a modern-only package',
      code: "import 'array.prototype.at';",
      options: [{ targets: { node: '16' } }],
    },
    {
      name: 'a minor version below the first release',
      code: "import 'array.prototype.at';",
      options: [{ targets: { node: '16.5' } }],
    },
    {
      name: 'a safari minor version below the first release',
      code: "import 'p-finally';",
      options: [{ targets: { safari: '11' } }],
    },
  ],
  invalid: [
    {
      name: 'a default import',
      code: "import assign from 'object-assign';",
      options: modern,
      errors: [flagged('object-assign', 'Object.assign')],
    },
    {
      name: 'a side-effect import',
      code: "import 'whatwg-fetch';",
      options: [{ targets: { chrome: '120', safari: '17' } }],
      errors: [flagged('whatwg-fetch', 'fetch')],
    },
    {
      name: 'a type import still loads nothing at runtime but names the package',
      code: "import type { X } from 'p-finally';",
      options: modern,
      errors: [flagged('p-finally', 'Promise.prototype.finally')],
    },
    {
      name: 'a dynamic import with a string',
      code: "import('p-finally');",
      options: modern,
      errors: [flagged('p-finally', 'Promise.prototype.finally')],
    },
    {
      name: 'a dynamic import with a static template',
      code: 'import(`globalthis`);',
      options: modern,
      errors: [flagged('globalthis', 'globalThis')],
    },
    {
      name: 'a require call',
      code: "const assign = require('object-assign');",
      options: modern,
      errors: [flagged('object-assign', 'Object.assign')],
    },
    {
      name: 'a require call with a static template',
      code: 'require(`string.prototype.padstart`);',
      options: modern,
      errors: [
        flagged('string.prototype.padstart', 'String.prototype.padStart'),
      ],
    },
    {
      name: 'a require call inside a function',
      code: "function f() { return require('object.entries'); }",
      options: modern,
      errors: [flagged('object.entries', 'Object.entries')],
    },
    {
      name: 'a require call behind an optional chain on its result',
      code: "require('object.values')?.x;",
      options: modern,
      errors: [flagged('object.values', 'Object.values')],
    },
    {
      name: 'a require call behind a type assertion',
      code: "const x = require('object.fromentries') as any;",
      options: modern,
      errors: [flagged('object.fromentries', 'Object.fromEntries')],
    },
    {
      name: 'a require call in a script',
      code: "require('array.prototype.flat');",
      options: modern,
      languageOptions: { sourceType: 'script' as const },
      errors: [flagged('array.prototype.flat', 'Array.prototype.flat')],
    },
    {
      name: 'a numeric target version',
      code: "import 'array-includes';",
      options: [{ targets: { chrome: 120 } }],
      errors: [flagged('array-includes', 'Array.prototype.includes')],
    },
    {
      name: 'a target exactly at the first version',
      code: "import 'p-finally';",
      options: [{ targets: { chrome: '63', safari: '11.1', node: '10.0' } }],
      errors: [flagged('p-finally', 'Promise.prototype.finally')],
    },
    {
      name: 'a target with more parts than the table',
      code: "import 'array.prototype.at';",
      options: [{ targets: { node: '16.6.0' } }],
      errors: [flagged('array.prototype.at', 'Array.prototype.at')],
    },
    {
      name: 'a target with a higher minor version',
      code: "import 'array.prototype.at';",
      options: [{ targets: { node: '16.7' } }],
      errors: [flagged('array.prototype.at', 'Array.prototype.at')],
    },
    {
      name: 'a single target',
      code: "import 'promise.prototype.finally';",
      options: [{ targets: { firefox: '58' } }],
      errors: [
        flagged('promise.prototype.finally', 'Promise.prototype.finally'),
      ],
    },
    {
      name: 'a comment next to the import',
      code: "/* legacy */ import 'object.assign'; // keep",
      options: modern,
      errors: [flagged('object.assign', 'Object.assign')],
    },
    {
      name: 'two polyfills in one file',
      code: "import 'string.prototype.padend'; import 'array.prototype.flatmap';",
      options: modern,
      errors: [
        flagged('string.prototype.padend', 'String.prototype.padEnd'),
        flagged('array.prototype.flatmap', 'Array.prototype.flatMap'),
      ],
    },
    {
      name: 'structuredClone and replaceAll polyfills',
      code: "import '@ungap/structured-clone'; import 'string.prototype.replaceall';",
      options: modern,
      errors: [
        flagged('@ungap/structured-clone', 'structuredClone'),
        flagged('string.prototype.replaceall', 'String.prototype.replaceAll'),
      ],
    },
    {
      name: 'the report points at the module specifier',
      code: "import assign from 'object-assign';",
      options: modern,
      errors: [
        {
          messageId: 'unnecessaryPolyfill' as const,
          line: 1,
          column: 20,
          endColumn: 35,
        },
      ],
    },
  ],
});
