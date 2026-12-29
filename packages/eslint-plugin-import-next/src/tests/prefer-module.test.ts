import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import globals from 'globals';
import { preferModule } from '../rules/prefer-module';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: { parser, sourceType: 'module', globals: globals.node },
});
const script = { sourceType: 'script' } as const;

ruleTester.run('prefer-module', preferModule, {
  valid: [
    {
      name: 'allows ES module syntax',
      code: "import fs from 'node:fs'; export default fs;",
    },
    {
      name: 'skips a .cjs file, which is CommonJS on purpose',
      code: "'use strict'; module.exports = require('a');",
      filename: 'file.cjs',
      languageOptions: script,
    },
    {
      name: 'skips a .CTS file whatever the case of the extension',
      code: 'exports.a = __dirname;',
      filename: 'file.CTS',
    },
    {
      name: 'skips a top-level return in a .cjs file',
      code: 'return;',
      filename: 'file.cjs',
      languageOptions: { sourceType: 'commonjs' },
    },
    {
      name: 'allows use strict as an ordinary string',
      code: "const a = 'use strict';",
    },
    {
      name: 'allows a parenthesized string, which is not a directive',
      code: '("use strict");',
      languageOptions: script,
    },
    { name: 'allows another directive', code: "'use client';" },
    {
      name: 'allows a return inside a function',
      code: 'function a() { if (b) { return; } }',
    },
    {
      name: 'allows a return inside a function expression',
      code: 'const a = function () { return 1; };',
    },
    {
      name: 'allows a require the file creates itself',
      code: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); require('a');",
    },
    {
      name: 'allows a local binding named module',
      code: 'const module = {}; module.exports = 1;',
    },
    {
      name: 'allows a parameter named exports',
      code: 'function a(exports) { exports.b = 1; }',
    },
    {
      name: 'allows property keys that share a global name',
      code: 'const a = { require: 1, module: 2 }; a.exports;',
    },
    {
      name: 'allows the names in type positions',
      code: 'let a: module.Foo; let b: exports;',
    },
    {
      name: 'allows a name the config does not declare',
      code: '__dirname;',
      languageOptions: { globals: { __dirname: 'off' } },
    },
    {
      name: 'allows import.meta.dirname',
      code: 'const a = import.meta.dirname;',
    },
  ],
  invalid: [
    {
      name: 'reports require in a file the config parses as CommonJS',
      code: "const a = require('a');",
      languageOptions: { sourceType: 'commonjs' },
      errors: [{ messageId: 'commonjsGlobal' }],
    },
    {
      name: 'reports a file-level use strict directive and offers to remove it',
      code: "'use strict';\nfoo();",
      languageOptions: script,
      errors: [
        {
          messageId: 'useStrict',
          suggestions: [{ messageId: 'removeUseStrict', output: '\nfoo();' }],
        },
      ],
    },
    {
      name: 'reports a use strict directive inside a function',
      code: "function a() { 'use strict'; }",
      errors: [
        {
          messageId: 'useStrict',
          suggestions: [
            { messageId: 'removeUseStrict', output: 'function a() {  }' },
          ],
        },
      ],
    },
    {
      name: 'reports a return outside any function',
      code: 'if (a) { return; }',
      languageOptions: { sourceType: 'commonjs' },
      errors: [{ messageId: 'globalReturn' }],
    },
    {
      name: 'reports require however it is read',
      code: "require('a'); require.resolve('b'); const r = require; typeof require;",
      errors: 4,
    },
    {
      name: 'reports module and exports',
      code: 'module.exports = {}; exports.a = 1; module.parent;',
      errors: [
        { messageId: 'commonjsGlobal', data: { name: 'module' } },
        { messageId: 'commonjsGlobal', data: { name: 'exports' } },
        { messageId: 'commonjsGlobal', data: { name: 'module' } },
      ],
    },
    {
      name: 'reports __dirname and suggests import.meta.dirname',
      code: 'read(__dirname);',
      errors: [
        {
          messageId: 'commonjsGlobal',
          suggestions: [
            {
              messageId: 'useImportMeta',
              output: 'read(import.meta.dirname);',
            },
          ],
        },
      ],
    },
    {
      name: 'keeps the key of a shorthand property when suggesting import.meta.filename',
      code: 'const a = { __filename };',
      filename: 'file.mjs',
      errors: [
        {
          messageId: 'commonjsGlobal',
          suggestions: [
            {
              messageId: 'useImportMeta',
              output: 'const a = { __filename: import.meta.filename };',
            },
          ],
        },
      ],
    },
  ],
});
