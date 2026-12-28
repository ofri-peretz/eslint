/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noIncorrectTemplateStringInterpolation } from './no-incorrect-template-string-interpolation';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run(
  'no-incorrect-template-string-interpolation',
  noIncorrectTemplateStringInterpolation,
  {
    valid: [
      {
        name: 'a function stored as a plain property has no super',
        code: "const o = { f: function () { return '' + `{super.x}`; } };",
      },
      {
        name: 'allows: const x = `{import.meta.url}`;',
        code: 'const x = `{import.meta.url}`;',
        languageOptions: { ecmaVersion: 2019 },
      },
      {
        name: 'allows: const x = `{missing}`;',
        code: 'const x = `{missing}`;',
      },
      { name: 'allows: const a = `{return}`;', code: 'const a = `{return}`;' },
      { name: 'allows: const x = `$class}`;', code: 'const x = `$class}`;' },
      {
        name: 'allows: const x = `{default.value}`;',
        code: 'const x = `{default.value}`;',
      },
      { name: 'allows: const x = `{import}`;', code: 'const x = `{import}`;' },
      {
        name: 'allows: const x = `{import.url}`;',
        code: 'const x = `{import.url}`;',
      },
      { name: 'allows: const x = `{super}`;', code: 'const x = `{super}`;' },
      {
        name: 'allows: const x = `{super.a}`;',
        code: 'const x = `{super.a}`;',
      },
      {
        name: 'allows: const x = `{new.target}`;',
        code: 'const x = `{new.target}`;',
      },
      {
        name: 'allows: const x = `{arguments}`;',
        code: 'const x = `{arguments}`;',
      },
      {
        name: 'allows: class A { p = `{arguments}`; }',
        code: 'class A { p = `{arguments}`; }',
      },
      {
        name: 'allows: const name = 1; const x = `{name + suffix}`;',
        code: 'const name = 1; const x = `{name + suffix}`;',
      },
      {
        name: 'allows: const user = 1; const x = `{user?.name} {user[name]} {{user}}`;',
        code: 'const user = 1; const x = `{user?.name} {user[name]} {{user}}`;',
      },
      {
        name: 'allows: const foo = 1; const x = `import {foo} from "bar"; export {foo}; const {foo} = bar;`;',
        code: 'const foo = 1; const x = `import {foo} from "bar";\nexport {foo};\nconst {foo} = bar;`;',
      },
      {
        name: 'allows: const name = 1; const x = `/* {name} */`;',
        code: 'const name = 1; const x = `/* {name} */`;',
      },
      {
        name: 'allows: const name = 1; const x = `/* ${a} {name} */`;',
        code: 'const name = 1; const x = `/* ${a} {name} */`;',
      },
      {
        name: 'allows: const name = 1; const x = `\\\\u{FEFF} \\\\{name} \\\\${name}`;',
        code: 'const name = 1; const x = `\\\\u{FEFF} \\\\{name} \\\\${name}`;',
      },
      {
        name: 'allows: const name = 1; const x = tag`{name}`;',
        code: 'const name = 1; const x = tag`{name}`;',
      },
      {
        name: 'allows: const name = 1; const x = "{name}";',
        code: 'const name = 1; const x = "{name}";',
      },
      {
        name: 'allows: const x = `/users/{id}`;',
        code: 'const x = `/users/{id}`;',
      },
      {
        name: 'allows: const count = 1; t(`{count} items`, { count });',
        code: 'const count = 1; t(`{count} items`, { count });',
      },
      {
        name: 'allows: const name = 1; const x = `${name}`;',
        code: 'const name = 1; const x = `${name}`;',
      },
    ],
    invalid: [
      {
        name: 'reports: const x = `$missing.name}`;',
        code: 'const x = `$missing.name}`;',
        errors: [
          {
            messageId: 'missingOpeningBrace',
            suggestions: [
              { messageId: 'suggest', output: 'const x = `${missing.name}`;' },
            ],
          },
        ],
      },
      {
        name: 'reports: const name = 1; const x = `Hello {name}`;',
        code: 'const name = 1; const x = `Hello {name}`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const name = 1; const x = `Hello ${name}`;',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const user = {}; const x = `Hello {user.name}`;',
        code: 'const user = {}; const x = `Hello {user.name}`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const user = {}; const x = `Hello ${user.name}`;',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const name = 1; const x = `const x = {name};`;',
        code: 'const name = 1; const x = `const x = {name};`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const name = 1; const x = `const x = ${name};`;',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const name = 1; const x = `Please import {name} now`;',
        code: 'const name = 1; const x = `Please import {name} now`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output:
                  'const name = 1; const x = `Please import ${name} now`;',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const name = 1; const x = `constant {name}`;',
        code: 'const name = 1; const x = `constant {name}`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const name = 1; const x = `constant ${name}`;',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const a = 1, b = 2; const x = `{a} {b}`;',
        code: 'const a = 1, b = 2; const x = `{a} {b}`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const a = 1, b = 2; const x = `${a} {b}`;',
              },
            ],
          },
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const a = 1, b = 2; const x = `{a} ${b}`;',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const name = 1; const x = `${other}, {name}`;',
        code: 'const name = 1; const x = `${other}, {name}`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const name = 1; const x = `${other}, ${name}`;',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const name = 1; const x = `"/*" {name}`.concat(`x */`);',
        code: 'const name = 1; const x = `"/*" {name}`.concat(`x */`);',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output:
                  'const name = 1; const x = `"/*" ${name}`.concat(`x */`);',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const x = `{this.name}`;',
        code: 'const x = `{this.name}`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              { messageId: 'suggest', output: 'const x = `${this.name}`;' },
            ],
          },
        ],
      },
      {
        name: 'reports: const x = `{null} `;',
        code: 'const x = `{null} `;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              { messageId: 'suggest', output: 'const x = `${null} `;' },
            ],
          },
        ],
      },
      {
        name: 'reports: function f() { return `{arguments}`; }',
        code: 'function f() { return `{arguments}`; }',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'function f() { return `${arguments}`; }',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const x = `{import.meta.url}`;',
        code: 'const x = `{import.meta.url}`;',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const x = `${import.meta.url}`;',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: function f() { return `{new.target.name}`; }',
        code: 'function f() { return `{new.target.name}`; }',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'function f() { return `${new.target.name}`; }',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: class A { m() { return `{super.a}`; } }',
        code: 'class A { m() { return `{super.a}`; } }',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'class A { m() { return `${super.a}`; } }',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const o = { m() { return `{super.a}`; } };',
        code: 'const o = { m() { return `{super.a}`; } };',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const o = { m() { return `${super.a}`; } };',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: class A { static { `{super.a}`; } }',
        code: 'class A { static { `{super.a}`; } }',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'class A { static { `${super.a}`; } }',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: class A { p = () => `{super.a}`; }',
        code: 'class A { p = () => `{super.a}`; }',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'class A { p = () => `${super.a}`; }',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const name = 1; format(`{name}`, { other: 1 }, value);',
        code: 'const name = 1; format(`{name}`, { other: 1 }, value);',
        errors: [
          {
            messageId: 'missingDollar',
            suggestions: [
              {
                messageId: 'suggest',
                output:
                  'const name = 1; format(`${name}`, { other: 1 }, value);',
              },
            ],
          },
        ],
      },
      {
        name: 'reports: const name = 1; const x = `Hi $name}`;',
        code: 'const name = 1; const x = `Hi $name}`;',
        errors: [
          {
            messageId: 'missingOpeningBrace',
            suggestions: [
              {
                messageId: 'suggest',
                output: 'const name = 1; const x = `Hi ${name}`;',
              },
            ],
          },
        ],
      },
    ],
  },
);
