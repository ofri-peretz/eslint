import * as path from 'node:path';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferNativeLodashAlternative } from '../rules/prefer-native-lodash-alternative';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = (text, callback) => it(text, callback, 120_000);

const ruleTester = new RuleTester({
  languageOptions: { parser, sourceType: 'module' },
});

const _ = "import _ from 'lodash';\n";
const errors = [{ messageId: 'preferNative' as const }];

ruleTester.run(
  'prefer-native-lodash-alternative',
  preferNativeLodashAlternative,
  {
    valid: [
      {
        name: 'allows a method with no native form',
        code: `${_}_.debounce(a, 1);`,
      },
      { name: 'allows an unimported underscore variable', code: '_.keys(a);' },
      {
        name: 'allows the same method from another library',
        code: "import _ from 'other'; _.keys(a);",
      },
      {
        name: 'allows the fp build, whose arguments are reversed',
        code: "import fp from 'lodash/fp'; fp.keys(a);",
      },
      {
        name: 'allows a subpath of the fp build',
        code: "import map from 'lodash/fp/map'; map(a);",
      },
      { name: 'allows calling the package itself', code: `${_}_(a);` },
      {
        name: 'allows a chained wrapper call',
        code: `${_}_(a).map(f); _.chain(a).map(f);`,
      },
      { name: 'allows a dynamic member', code: `${_}_[name](a);` },
      {
        name: 'allows a type-only import',
        code: "import type _ from 'lodash'; _.keys(a);",
      },
      {
        name: 'allows a type-only specifier',
        code: "import { type keys } from 'lodash'; keys(a);",
      },
      {
        name: 'allows a subpath that is not a method',
        code: "import x from 'lodash/constructor'; x(a);",
      },
      {
        name: 'allows a shape-dependent method on an unknown collection',
        code: `${_}_.map(a, f);`,
      },
      {
        name: 'allows a shape-dependent method with no argument',
        code: `${_}_.map();`,
      },
      {
        name: 'allows a shape-dependent method with a spread collection',
        code: `${_}_.includes(...a);`,
      },
      {
        name: 'allows a property-name shorthand iteratee',
        code: `${_}_.map([a], 'id');`,
      },
      {
        name: 'allows an object shorthand held in a constant',
        code: `${_}const m = { a: 1 }; _.filter([a], m);`,
      },
      { name: 'allows a spread iteratee', code: `${_}_.map([a], ...f);` },
      { name: 'allows a missing iteratee', code: `${_}_.filter([a]);` },
      {
        name: 'allows a callback method over a string',
        code: `${_}_.map('abc', f);`,
      },
      {
        name: 'allows a string search for a regular expression',
        code: `${_}_.includes('abc', /a/);`,
      },
      {
        name: 'allows a string search for a constructed expression',
        code: `${_}const r = new RegExp('a'); _.includes('abc', r);`,
      },
      {
        name: 'allows a string search with a spread value',
        code: `${_}_.includes('abc', ...a);`,
      },
      {
        name: 'allows includes with a constructed regular expression',
        code: `${_}_.includes('abc', new RegExp('a'));`,
      },
      {
        name: 'allows includes with a called RegExp',
        code: `${_}_.includes('abc', RegExp('a'));`,
      },
      {
        name: 'allows a binding that is reassigned',
        code: "let m = require('lodash'); m = other; m.keys(a);",
      },
    ],
    invalid: [
      {
        name: 'reports a method name written as a string subscript',
        code: `${_}_['keys'](a);`,
        errors,
      },
      {
        name: 'reports includes on a string with a computed search value',
        code: `${_}_.includes('abc', make());`,
        errors,
      },
      {
        name: 'reports a default import member',
        code: `${_}_.keys(a);`,
        errors,
      },
      {
        name: 'reports a default import spelled as a named specifier',
        code: "import { default as l } from 'lodash'; l.keys(a);",
        errors,
      },
      {
        name: 'reports a namespace import member',
        code: "import * as l from 'lodash-es'; l.assign({}, a);",
        errors,
      },
      {
        name: 'reports a renamed named import',
        code: "import { isArray as check } from 'lodash'; check(a);",
        errors,
      },
      {
        name: 'reports a per-method package in lower case',
        code: "const check = require('lodash.isarray'); check(a);",
        errors,
      },
      {
        name: 'reports a method subpath',
        code: "import uniq from 'lodash/uniq'; uniq(a);",
        errors,
      },
      {
        name: 'reports require called directly',
        code: "require('underscore').values(a);",
        errors,
      },
      {
        name: 'reports a destructured require',
        code: "const { toPairs } = require('lodash'); toPairs(a);",
        errors,
      },
      {
        name: 'reports a constant alias',
        code: `${_}const k = _.keys; k(a);`,
        errors,
      },
      {
        name: 'reports a shape-dependent method on an array literal',
        code: `${_}_.map([a], (x) => x);`,
        errors,
      },
      {
        name: 'reports a shape-dependent method with a function held in a variable',
        code: `${_}_.find([a], predicate);`,
        errors,
      },
      {
        name: 'reports includes on an array without an iteratee',
        code: `${_}_.contains([a], b);`,
        errors,
      },
      {
        name: 'reports includes on a string literal',
        code: `${_}_.includes('abc', 'a');`,
        errors,
      },
      {
        name: 'reports includes on a template literal with no search value',
        code: `${_}_.includes(\`abc\`);`,
        errors,
      },
      {
        name: 'reports a method available in the configured version',
        code: `${_}_.fill(a, 0);`,
        errors,
      },
    ],
  },
);

const typed = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      tsconfigRootDir: path.resolve(__dirname, '../../'),
      projectService: {
        allowDefaultProject: ['src/*.ts'],
        defaultProject: 'tsconfig.json',
      },
    },
  },
});
const filename = 'src/typed_lodash.ts';

typed.run(
  'prefer-native-lodash-alternative (typed)',
  preferNativeLodashAlternative,
  {
    valid: [
      {
        name: 'allows map over a value typed as an object',
        filename,
        code: `${_}declare const a: { b: number }; _.map(a, (x) => x);`,
      },
      {
        name: 'allows map over a value typed any',
        filename,
        code: `${_}declare const a: any; _.map(a, (x) => x);`,
      },
      {
        name: 'allows a method newer than ecmaVersion 5',
        filename,
        code: `${_}_.uniq(a);`,
        languageOptions: { ecmaVersion: 5 },
      },
      {
        name: 'allows a method newer than ecmaVersion 6',
        filename,
        code: `${_}_.values(a);`,
        languageOptions: { ecmaVersion: 6 },
      },
      {
        name: 'allows map over a value typed unknown',
        filename,
        code: `${_}declare const a: unknown; _.map(a, (x) => x);`,
      },
      {
        name: 'allows includes over an array-or-string union',
        filename,
        code: `${_}declare const a: string[] | string; _.includes(a, 'b');`,
      },
      {
        name: 'allows map over an optional array',
        filename,
        code: `${_}declare const a: number[] | undefined; _.map(a, (x) => x);`,
      },
    ],
    invalid: [
      {
        name: 'reports map over a typed array',
        filename,
        code: `${_}declare const a: number[]; _.map(a, (x) => x);`,
        errors: [{ messageId: 'preferNative' }],
      },
      {
        name: 'reports find over a typed tuple',
        filename,
        code: `${_}declare const a: [number]; _.find(a, (x) => x);`,
        errors: [{ messageId: 'preferNative' }],
      },
      {
        name: 'reports includes over a string literal union',
        filename,
        code: `${_}declare const a: 'x' | 'y'; _.includes(a, 'x');`,
        errors: [{ messageId: 'preferNative' }],
      },
    ],
  },
);
