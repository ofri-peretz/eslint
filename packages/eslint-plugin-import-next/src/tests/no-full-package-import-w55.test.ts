import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noFullPackageImport } from '../rules/no-full-package-import';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: { parser, sourceType: 'module' },
});
const only = (imports: ('default' | 'namespace')[]) =>
  [
    { blockedPackages: [{ name: 'big', suggestion: 'Use big/x', imports }] },
  ] as const;

ruleTester.run('no-full-package-import (W55)', noFullPackageImport, {
  valid: [
    {
      name: 'allows a named import from rambda',
      code: "import { map } from 'rambda';",
    },
    {
      name: 'allows a namespace import of rambda',
      code: "import * as R from 'rambda';",
    },
    {
      name: 'allows require of validator',
      code: "const validator = require('validator');",
    },
    {
      name: 'allows import-equals of validator',
      code: "import validator = require('validator');",
    },
    {
      name: 'allows a validator subpath',
      code: "import isEmail from 'validator/lib/isEmail';",
    },
    {
      name: 'allows a namespace import when only default is listed',
      code: "import * as b from 'big';",
      options: only(['default']),
    },
    {
      name: 'allows a default import when only namespace is listed',
      code: "import b from 'big';",
      options: only(['namespace']),
    },
  ],
  invalid: [
    {
      name: 'reports a default import of rambda',
      code: "import R from 'rambda';",
      errors: [{ messageId: 'fullPackageImport' }],
    },
    {
      name: 'reports a default import of validator',
      code: "import validator from 'validator';",
      errors: [{ messageId: 'fullPackageImport' }],
    },
    {
      name: 'reports require when namespace is listed',
      code: "const b = require('big');",
      options: only(['namespace']),
      errors: [{ messageId: 'fullPackageImport' }],
    },
  ],
});
