/**
 * Tests for no-absolute-path
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import * as path from 'node:path';
import { noAbsolutePath } from '../rules/no-absolute-path';

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

/**
 * The fix is relative to the linted file, so the invalid cases name that file
 * explicitly: an engine's default filename depends on its own cwd.
 */
const FILE = path.join(process.cwd(), 'file.ts');

function rel(absoluteImport: string): string {
  let relativePath = path.relative(path.dirname(FILE), absoluteImport);
  if (!relativePath.startsWith('.')) {
    relativePath = './' + relativePath;
  }
  return relativePath;
}

ruleTester.run('no-absolute-path', noAbsolutePath, {
  valid: [
    {
      name: 'esmodule off: ES spellings are not checked',
      code: `export { a } from '/abs/a'; export * from '/abs/b'; import('/abs/c');`,
      options: [{ esmodule: false }],
    },
    {
      name: 'commonjs off: an import-equals require is not checked',
      code: `import a = require('/abs/a');`,
      options: [{ commonjs: false }],
    },
    {
      name: 'a namespace alias names no module',
      code: `import Alias = NS.Inner;`,
    },
    {
      name: 'amd: a named module id is not a dependency path',
      code: `define('/absolute/path', ['./dep'], function() {});`,
      options: [{ amd: true }],
    },
    {
      name: 'amd off (default): an AMD dependency array is not checked',
      code: `require(['/absolute/path'], function() {});`,
    },
    // Relative imports are allowed
    { name: 'a relative path', code: `import foo from './foo';` },
    { code: `import foo from '../foo';` },
    { code: `import foo from '../../utils/foo';` },

    // Package imports are allowed
    { code: `import lodash from 'lodash';` },
    { code: `import { useState } from 'react';` },
    { code: `import fs from 'node:fs';` },

    // Dynamic imports with relative paths
    { code: `const module = await import('./module');` },

    // CommonJS with relative paths
    { code: `const foo = require('./foo');` },

    // Disabled checks
    {
      code: `const foo = require('/absolute/path');`,
      options: [{ commonjs: false }],
    },
    {
      code: `import foo from '/absolute/path';`,
      options: [{ esmodule: false }],
    },
  ],

  invalid: [
    // ES Module absolute import - with expected output
    {
      name: 'an absolute filesystem path in an import',
      code: `import foo from '/absolute/path/to/foo';`,
      errors: [{ messageId: 'absolutePath' }],
      output: `import foo from '${rel('/absolute/path/to/foo')}';`,
      filename: FILE,
    },
    {
      code: `import { bar } from '/usr/local/lib/bar';`,
      errors: [{ messageId: 'absolutePath' }],
      output: `import { bar } from '${rel('/usr/local/lib/bar')}';`,
      filename: FILE,
    },

    // Dynamic import with absolute path
    {
      code: `const module = await import('/absolute/module');`,
      errors: [{ messageId: 'absolutePath' }],
      output: `const module = await import('${rel('/absolute/module')}');`,
      filename: FILE,
    },

    // CommonJS require with absolute path
    {
      code: `const foo = require('/absolute/path/to/foo');`,
      errors: [{ messageId: 'absolutePath' }],
      output: `const foo = require('${rel('/absolute/path/to/foo')}');`,
      filename: FILE,
    },

    // AMD when enabled: the modules are the dependency array's elements
    {
      name: 'amd: an absolute path in the define() dependency array',
      code: `define(['/absolute/path'], function() {});`,
      options: [{ amd: true }],
      errors: [{ messageId: 'absolutePath' }],
      output: `define(['${rel('/absolute/path')}'], function() {});`,
      filename: FILE,
    },
    {
      name: 'amd: an absolute path in the require() dependency array',
      code: `require(['/absolute/path'], function() {});`,
      options: [{ amd: true }],
      errors: [{ messageId: 'absolutePath' }],
      output: `require(['${rel('/absolute/path')}'], function() {});`,
      filename: FILE,
    },
    {
      name: 'an absolute path re-exported with export ... from',
      code: `export { foo } from '/absolute/foo';`,
      errors: [{ messageId: 'absolutePath' }],
      output: `export { foo } from '${rel('/absolute/foo')}';`,
      filename: FILE,
    },
    {
      name: 'an absolute path re-exported with export * from',
      code: `export * from '/absolute/foo';`,
      errors: [{ messageId: 'absolutePath' }],
      output: `export * from '${rel('/absolute/foo')}';`,
      filename: FILE,
    },
    {
      name: 'an absolute path in a static template literal',
      code: 'const foo = require(`/absolute/foo`);',
      errors: [{ messageId: 'absolutePath' }],
      output: `const foo = require('${rel('/absolute/foo')}');`,
      filename: FILE,
    },
    {
      name: 'an absolute path in a TS import-equals require',
      code: `import foo = require('/absolute/foo');`,
      errors: [{ messageId: 'absolutePath' }],
      output: `import foo = require('${rel('/absolute/foo')}');`,
      filename: FILE,
    },
  ],
});
