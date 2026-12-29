import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { importStyle } from '../rules/import-style';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: { parser, sourceType: 'module' },
});

const all = {
  unassigned: false,
  default: false,
  namespace: false,
  named: false,
};

ruleTester.run('import-style', importStyle, {
  valid: [
    {
      name: 'allows a default import of path',
      code: "import path from 'path';",
    },
    {
      name: 'allows a default import of node:path',
      code: "import path from 'node:path';",
    },
    {
      name: 'allows named imports of util',
      code: "import { promisify } from 'util';",
    },
    {
      name: 'allows a module with no configured style',
      code: "import * as fs from 'fs';",
    },
    {
      name: 'ignores a type-only import',
      code: "import type { inspect } from 'chalk';",
    },
    {
      name: 'ignores a type-only specifier',
      code: "import { type Path } from 'path';",
    },
    {
      name: 'counts a named default specifier as default',
      code: "import { default as path } from 'path';",
    },
    {
      name: 'allows require of a default-style module as a whole value',
      code: "const path = require('path');",
    },
    {
      name: 'ignores a computed key in a destructured require',
      code: "const { [key]: inspect } = require('util');",
    },
    {
      name: 'allows destructuring default from require',
      code: "const { default: chalk } = require('chalk');",
    },
    {
      name: 'allows named destructuring of util',
      code: "const { promisify } = require('util');",
    },
    {
      name: 'allows a rest element where named is allowed',
      code: "const { ...rest } = require('util');",
    },
    {
      name: 'ignores a computed-like literal key when destructuring',
      code: "const { 'a-b': c } = require('util');",
    },
    {
      name: 'ignores a template with an unknown expression',
      code: 'require(`ut${a}`);',
    },
    {
      name: 'ignores a require whose module is not a constant',
      code: 'require(name);',
    },
    {
      name: 'ignores a module name from a reassigned binding',
      code: "let a = 'util'; a = b; require(a);",
    },
    {
      name: 'ignores a module name that refers to itself',
      code: 'const a = a + "x"; require(a);',
    },
    {
      name: 'ignores a module name from a destructured binding',
      code: 'const { a } = b; require(a);',
    },
    {
      name: 'ignores a module name from an import',
      code: "import a from 'x'; require(a);",
    },
    {
      name: 'ignores a require with two arguments as a statement',
      code: "require('util', 1);",
    },
    {
      name: 'ignores a require used as a value',
      code: "foo(require('util'));",
    },
    {
      name: 'ignores a require with no argument',
      code: 'const a = require();',
    },
    {
      name: 'ignores a declarator that calls something else',
      code: "const a = load('util');",
    },
    {
      name: 'ignores an awaited value that is not an import',
      code: "async () => { const a = await load('util'); };",
    },
    { name: 'ignores a declarator without a value', code: 'let a;' },
    {
      name: 'leaves export-from alone by default',
      code: "export * from 'util'; export { a } from 'path';",
    },
    {
      name: 'allows a local export',
      code: 'const a = 1; export { a };',
      options: [{ checkExportFrom: true }],
    },
    {
      name: 'allows a named re-export of util',
      code: "export { promisify } from 'util';",
      options: [{ checkExportFrom: true }],
    },
    {
      name: 'allows a default re-export of path',
      code: "export { default } from 'path';",
      options: [{ checkExportFrom: true }],
    },
    {
      name: 'allows anything when a module is switched off',
      code: "import * as util from 'util';",
      options: [{ styles: { util: false } }],
    },
    {
      name: 'allows anything when a module has no style set to true',
      code: "import u from 'util';",
      options: [{ styles: { util: { named: false } } }],
    },
    {
      name: 'drops the defaults when extendDefaultStyles is false',
      code: "import * as util from 'util';",
      options: [{ extendDefaultStyles: false }],
    },
    {
      name: 'skips import declarations when checkImport is false',
      code: "import * as util from 'util';",
      options: [{ checkImport: false }],
    },
    {
      name: 'skips dynamic imports when checkDynamicImport is false',
      code: "import('util'); async () => { const a = await import('util'); };",
      options: [{ checkDynamicImport: false }],
    },
    {
      name: 'skips require when checkRequire is false',
      code: "require('util'); const a = require('util');",
      options: [{ checkRequire: false }],
    },
    {
      name: 'allows a module with false and no defaults',
      code: "import a from 'x';",
      options: [{ extendDefaultStyles: false, styles: { x: false } }],
    },
  ],
  invalid: [
    {
      name: 'reports a named import of path',
      code: "import { join } from 'path';",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a namespace import of chalk',
      code: "import * as chalk from 'chalk';",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a default import of util',
      code: "import util from 'node:util';",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a bare import of util',
      code: "import 'util';",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports require of util as a whole value',
      code: "const util = require('util');",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports an array pattern from require',
      code: "const [a] = require('util');",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports an empty pattern from require',
      code: "const {} = require('util');",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a statement require',
      code: "require('util');",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a module name built from constants',
      code: "const a = 'ut'; require(a + 'il');",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a module name built by a template of constants',
      code: "const a = 'il'; require(`ut${a}`);",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a dynamic import that is not bound',
      code: "import('util');",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports an awaited dynamic import that is not bound',
      code: "async () => { await import('util'); };",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a bound awaited dynamic import',
      code: "async () => { const a = await import('util'); };",
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports export-all when checkExportFrom is on',
      code: "export * from 'util';",
      options: [{ checkExportFrom: true }],
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a default re-export of util',
      code: "export { default } from 'util';",
      options: [{ checkExportFrom: true }],
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports an empty re-export of util',
      code: "export {} from 'util';",
      options: [{ checkExportFrom: true }],
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports a style a user added for a new module',
      code: "import x from 'x';",
      options: [{ styles: { x: { named: true } } }],
      errors: [{ messageId: 'importStyle' }],
    },
    {
      name: 'reports even a type import of a module with every style disabled',
      code: "import type { A } from 'x';",
      options: [{ styles: { x: all } }],
      errors: [{ messageId: 'importStyleBanned' }],
    },
  ],
});
