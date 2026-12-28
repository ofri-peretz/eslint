/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidDomToken } from './no-invalid-dom-token';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-invalid-dom-token', noInvalidDomToken, {
  valid: [
    {
      name: 'allows: el.classList.add(dynamic);',
      code: 'el.classList.add(dynamic);',
    },
    {
      name: "allows: el.classList.add('a', 'b');",
      code: "el.classList.add('a', 'b');",
    },
    { name: 'allows: el.classList.add();', code: 'el.classList.add();' },
    {
      name: "allows: el.classList.toggle('a', ' ');",
      code: "el.classList.toggle('a', ' ');",
    },
    {
      name: "allows: el.classList.replace('a', 'b', ' ');",
      code: "el.classList.replace('a', 'b', ' ');",
    },
    {
      name: "allows: el.classList.toggle(...names, ' ');",
      code: "el.classList.toggle(...names, ' ');",
    },
    {
      name: 'allows: el.classList.add(name);',
      code: 'el.classList.add(name);',
    },
    {
      name: 'allows: el.classList.add(`a-${x}`);',
      code: 'el.classList.add(`a-${x}`);',
    },
    {
      name: "allows: el.classList.add('a\\u00A0b');",
      code: "el.classList.add('a\\u00A0b');",
    },
    { name: "allows: set.add('');", code: "set.add('');" },
    {
      name: "allows: el.classList.contains('');",
      code: "el.classList.contains('');",
    },
    { name: "allows: add('');", code: "add('');" },
    {
      name: "allows: const cfg = {}; cfg.sandbox.add('');",
      code: "const cfg = {}; cfg.sandbox.add('');",
    },
    { name: "allows: [].part.add('');", code: "[].part.add('');" },
  ],
  invalid: [
    {
      name: "reports: const suffix = 'active'; el.classList.add(`primary ${suffix}`);",
      code: "const suffix = 'active'; el.classList.add(`primary ${suffix}`);",
      errors: [{ messageId: 'whitespace' }],
    },
    {
      name: "reports: const token = ''; el.classList.remove(`${token}`);",
      code: "const token = ''; el.classList.remove(`${token}`);",
      errors: [{ messageId: 'empty' }],
    },
    {
      name: "reports: el.classList.add(true ? 'a b' : 'a');",
      code: "el.classList.add(true ? 'a b' : 'a');",
      errors: [{ messageId: 'whitespace' }],
    },
    {
      name: "reports: el.classList.add('');",
      code: "el.classList.add('');",
      errors: [{ messageId: 'empty' }],
    },
    {
      name: "reports: el.classList.add('a b');",
      code: "el.classList.add('a b');",
      errors: [{ messageId: 'whitespace' }],
    },
    {
      name: 'reports: el.classList.remove(`a ${x}`);',
      code: 'el.classList.remove(`a ${x}`);',
      errors: [{ messageId: 'whitespace' }],
    },
    {
      name: "reports: el?.classList?.['add']('a\\tb');",
      code: "el?.classList?.['add']('a\\tb');",
      errors: [{ messageId: 'whitespace' }],
    },
    {
      name: "reports: el['relList'].toggle('');",
      code: "el['relList'].toggle('');",
      errors: [{ messageId: 'empty' }],
    },
    {
      name: "reports: el.classList.replace('a', ' b');",
      code: "el.classList.replace('a', ' b');",
      errors: [{ messageId: 'whitespace' }],
    },
    {
      name: "reports: el.classList.add(...names, '');",
      code: "el.classList.add(...names, '');",
      errors: [{ messageId: 'empty' }],
    },
    {
      name: "reports: const c = 'a b'; el.classList.add(c);",
      code: "const c = 'a b'; el.classList.add(c);",
      errors: [{ messageId: 'whitespace' }],
    },
  ],
});

const typedTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

typedTester.run('no-invalid-dom-token (typed)', noInvalidDomToken, {
  valid: [
    {
      name: "allows: declare const l: Set<string>; l.add('');",
      code: "declare const l: Set<string>; l.add('');",
      filename: 'file.ts',
    },
  ],
  invalid: [
    {
      name: "reports: declare const l: DOMTokenList; l.add('');",
      code: "declare const l: DOMTokenList; l.add('');",
      filename: 'file.ts',
      errors: [{ messageId: 'empty' }],
    },
  ],
});

ruleTester.run('no-invalid-dom-token (edges)', noInvalidDomToken, {
  valid: [
    {
      name: 'leaves classList of a variable holding undefined',
      code: "const v = void 0; undefined.classList.add('');",
    },
    {
      name: 'leaves a private method named add',
      code: "class A { #add; m() { this.classList.#add(''); } }",
    },
    {
      name: 'leaves a number token',
      code: 'el.classList.add(1);',
    },
    {
      name: 'leaves an unknown call',
      code: "el.classList.add(f(' '));",
    },
    {
      name: 'leaves a call without arguments',
      code: 'el.classList.add(f());',
    },
    {
      name: 'leaves another freeze',
      code: "el.classList.add(other.freeze(' ' + x));",
    },
    {
      name: 'leaves another Object method',
      code: "el.classList.add(Object.keys(' ' + x));",
    },
  ],
  invalid: [
    {
      name: 'reads a parenthesised optional classList',
      code: "(a?.classList).add('');",
      errors: [{ messageId: 'empty' }],
    },
    {
      name: 'treats a computed method name like a dot',
      code: "el.classList['add']('');",
      errors: [{ messageId: 'empty' }],
    },
    {
      name: 'finds whitespace beside an unknown part',
      code: "el.classList.add('a ' + x);",
      errors: [{ messageId: 'whitespace' }],
    },
    {
      name: 'finds whitespace in a template with an unknown part',
      code: 'el.classList.add(`a ${x}`);',
      errors: [{ messageId: 'whitespace' }],
    },
    {
      name: 'sees through Object.freeze of a template',
      code: 'el.classList.add(Object.freeze(`a ${x}`));',
      errors: [{ messageId: 'whitespace' }],
    },
  ],
});
