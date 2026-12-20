/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noNestedTemplateLiterals } from '../../rules/maintainability/no-nested-template-literals';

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

ruleTester.run('no-nested-template-literals', noNestedTemplateLiterals, {
  valid: [
    { name: 'a plain template', code: 'const a = `x ${b}`;' },
    {
      name: 'a nested template without expressions',
      code: 'const a = `x ${`y`}`;',
    },
    {
      name: 'a nested template on its own lines',
      code: 'const a = `x ${\n  `y ${b}`\n}`;',
    },
    {
      name: 'a multi-line nested template that starts on an earlier line than the outer ends',
      code: 'const a = `x ${`y\n${b}`}`;',
    },
    { name: 'a tagged template is just a template', code: 'const a = tag`x`;' },
    { name: 'sibling templates', code: 'const a = [`x ${b}`, `y ${c}`];' },
  ],
  invalid: [
    {
      name: 'a nested template with an expression',
      code: 'const a = `x ${`y ${b}`}`;',
      errors: [{ messageId: 'nestedTemplate' }],
    },
    {
      name: 'nested inside a call',
      code: 'const a = `x ${f(`y ${b}`)}`;',
      errors: [{ messageId: 'nestedTemplate' }],
    },
    {
      name: 'nested in a conditional branch',
      code: 'const a = `x ${c ? `y ${b}` : ""}`;',
      errors: [{ messageId: 'nestedTemplate' }],
    },
  ],
});
