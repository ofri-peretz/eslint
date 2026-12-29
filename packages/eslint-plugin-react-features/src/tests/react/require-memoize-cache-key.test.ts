/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireMemoizeCacheKey } from '../../rules/react/require-memoize-cache-key';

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

const L = "import _ from 'lodash';\n";

ruleTester.run('require-memoize-cache-key', requireMemoizeCacheKey, {
  valid: [
    {
      name: 'accepts a resolver',
      code: `${L}_.memoize((a, b) => a + b, (a, b) => a + b);`,
    },
    {
      name: 'accepts a resolver passed as a name',
      code: `${L}_.memoize((a, b) => a, key);`,
    },
    {
      name: 'accepts a resolver passed as a string literal, not judging its value',
      code: `${L}_.memoize((a, b) => a, 'x');`,
    },
    {
      name: 'accepts a spread that may carry the resolver',
      code: `${L}_.memoize((a, b) => a, ...rest);`,
    },
    {
      name: 'accepts a one-parameter function',
      code: `${L}_.memoize((a) => a);`,
    },
    {
      name: 'does not count a TypeScript this parameter',
      code: `${L}_.memoize(function (this: Window, a: string) { return a; });`,
    },
    { name: 'ignores a call with no arguments', code: `${L}_.memoize();` },
    {
      name: 'ignores a function it cannot see',
      code: `${L}import fn from './fn';\n_.memoize(fn);`,
    },
    {
      name: 'ignores an argument that is a call result',
      code: `${L}_.memoize(make());`,
    },
    {
      name: 'ignores a spread first argument',
      code: `${L}_.memoize(...args);`,
    },
    {
      name: 'ignores an undeclared function name',
      code: `${L}_.memoize(mystery);`,
    },
    {
      name: 'ignores a function reassigned after declaration',
      code: `${L}let f = (a, b) => a; f = g; _.memoize(f);`,
    },
    {
      name: 'ignores bindings that only refer to each other',
      code: `${L}const a = b; const b = a; _.memoize(a);`,
    },
    {
      name: 'ignores an ambient function declaration',
      code: `${L}declare function f(a: string, b: string): void;\n_.memoize(f);`,
    },
    {
      name: 'ignores memoize from another library',
      code: "import { memoize } from 'micro-memoize';\nmemoize((a, b) => a);",
    },
    {
      name: 'ignores a local object named _',
      code: 'const _ = { memoize: (f) => f }; _.memoize((a, b) => a);',
    },
    { name: 'ignores an undeclared global _', code: '_.memoize((a, b) => a);' },
    { name: 'ignores another lodash method', code: `${L}_.once((a, b) => a);` },
    { name: 'ignores calling the lodash root', code: `${L}_((a, b) => a);` },
    {
      name: 'ignores lodash/fp, whose memoize differs',
      code: "import { memoize } from 'lodash/fp';\nmemoize((a, b) => a);",
    },
  ],
  invalid: [
    {
      name: 'reports two parameters without a resolver',
      code: `${L}_.memoize((a, b) => a + b);`,
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'reports rest parameters',
      code: `${L}_.memoize((...xs) => xs);`,
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'reports an explicit undefined resolver',
      code: `${L}_.memoize((a, b) => a, undefined);`,
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'reports a null resolver',
      code: `${L}_.memoize((a, b) => a, null);`,
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'reports a void resolver',
      code: `${L}_.memoize((a, b) => a, void 0);`,
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'follows a function declaration',
      code: `${L}function add(a, b) { return a + b; }\n_.memoize(add);`,
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'follows a chain of variables',
      code: `${L}const f = (a, b) => a; const g = f; _.memoize(g);`,
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'reports the per-method default import',
      code: "import memo from 'lodash/memoize';\nmemo((a, b) => a);",
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'reports a named lodash-es import under an alias',
      code: "import { memoize as m } from 'lodash-es';\nm((a, b) => a);",
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'reports underscore through require',
      code: "require('underscore').memoize((a, b) => a);",
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
    {
      name: 'reports a required per-method module',
      code: "require('lodash/memoize')((a, b) => a);",
      errors: [{ messageId: 'missingCacheKey' as const }],
    },
  ],
});
