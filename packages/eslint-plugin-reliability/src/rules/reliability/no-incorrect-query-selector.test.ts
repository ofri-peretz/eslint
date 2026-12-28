/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noIncorrectQuerySelector } from './no-incorrect-query-selector';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-incorrect-query-selector', noIncorrectQuerySelector, {
  valid: [
    {
      name: 'an index that is a destructuring target with a default is written, not read',
      code: "[document.querySelectorAll('a')[0] = 1] = x;",
    },
    {
      name: "allows: delete document.querySelectorAll('a').at(0);",
      code: "delete document.querySelectorAll('a').at(0);",
    },
    {
      name: "allows: const list = document.querySelectorAll('a'); const alias = list; if (alias) {}",
      code: "const list = document.querySelectorAll('a'); const alias = list; if (alias) {}",
    },
    {
      name: 'allows: document.querySelector("#a");',
      code: 'document.querySelector("#a");',
    },
    {
      name: 'allows: document.querySelectorAll(".a");',
      code: 'document.querySelectorAll(".a");',
    },
    {
      name: 'allows: document.querySelectorAll("#1"); document.querySelectorAll("#a .b"); document.querySelectorAll(`#${a}`);',
      code: 'document.querySelectorAll("#1"); document.querySelectorAll("#a .b"); document.querySelectorAll(`#${a}`);',
    },
    {
      name: 'allows: document.querySelector("form")[0];',
      code: 'document.querySelector("form")[0];',
    },
    {
      name: 'allows: document.querySelectorAll(".a")[1];',
      code: 'document.querySelectorAll(".a")[1];',
    },
    {
      name: 'allows: document.querySelectorAll(".a")[i];',
      code: 'document.querySelectorAll(".a")[i];',
    },
    {
      name: 'allows: document.querySelectorAll(".a")?.[0];',
      code: 'document.querySelectorAll(".a")?.[0];',
    },
    {
      name: 'allows: document.querySelectorAll(".a").at(-1);',
      code: 'document.querySelectorAll(".a").at(-1);',
    },
    {
      name: 'allows: document.querySelectorAll(".a").at?.(0);',
      code: 'document.querySelectorAll(".a").at?.(0);',
    },
    {
      name: 'allows: document.querySelectorAll(".a").map(0);',
      code: 'document.querySelectorAll(".a").map(0);',
    },
    {
      name: 'allows: document.querySelectorAll(".a")[0] = 1;',
      code: 'document.querySelectorAll(".a")[0] = 1;',
    },
    {
      name: 'allows: delete document.querySelectorAll(".a")[0];',
      code: 'delete document.querySelectorAll(".a")[0];',
    },
    {
      name: 'allows: foo(...args); document.querySelectorAll(...args)[0]; document.querySelectorAll(a, b)[0];',
      code: 'foo(...args); document.querySelectorAll(...args)[0]; document.querySelectorAll(a, b)[0];',
    },
    {
      name: 'allows: document?.querySelectorAll(".a")[0]; document.querySelectorAll?.(".a")[0];',
      code: 'document?.querySelectorAll(".a")[0]; document.querySelectorAll?.(".a")[0];',
    },
    {
      name: 'allows: [].querySelectorAll(".a")[0]; ({}).querySelectorAll(".a")[0]; undefined.querySelectorAll(".a")[0]; querySelect',
      code: '[].querySelectorAll(".a")[0]; ({}).querySelectorAll(".a")[0]; undefined.querySelectorAll(".a")[0]; querySelectorAll(".a")[0];',
    },
    {
      name: 'allows: const items = document.querySelectorAll(".a"); if (items.length) {} foo(items); items ?? x; items && items.len',
      code: 'const items = document.querySelectorAll(".a"); if (items.length) {} foo(items); items ?? x; items && items.length;',
    },
    {
      name: 'allows: let items; items = document.querySelectorAll(".a"); if (items) {}',
      code: 'let items; items = document.querySelectorAll(".a"); if (items) {}',
    },
    {
      name: 'allows: if (document.querySelector(".a")) {}',
      code: 'if (document.querySelector(".a")) {}',
    },
    {
      name: 'allows: document.querySelector(".a") === null; document.querySelector(".a") == undefined;',
      code: 'document.querySelector(".a") === null; document.querySelector(".a") == undefined;',
    },
    {
      name: 'allows: const undefined = null; document.querySelector(".a") === undefined;',
      code: 'const undefined = null; document.querySelector(".a") === undefined;',
    },
    {
      name: 'allows: const Boolean = f; Boolean(document.querySelectorAll(".a"));',
      code: 'const Boolean = f; Boolean(document.querySelectorAll(".a"));',
    },
    {
      name: 'allows: document.querySelectorAll(".a") + 1;',
      code: 'document.querySelectorAll(".a") + 1;',
    },
    {
      name: 'allows: const x = items ? 1 : 2;',
      code: 'const x = items ? 1 : 2;',
    },
  ],
  invalid: [
    {
      name: 'an index used as a destructuring default is read',
      code: "const [v = document.querySelectorAll('a')[0]] = x;",
      errors: [{ messageId: 'firstMatch' }],
    },
    {
      name: 'an index used as an object literal value is read',
      code: "const o = { v: document.querySelectorAll('a')[0] };",
      errors: [{ messageId: 'firstMatch' }],
    },
    {
      name: 'reports: document.querySelectorAll(".a")[0];',
      code: 'document.querySelectorAll(".a")[0];',
      errors: [{ messageId: 'firstMatch' }],
    },
    {
      name: 'reports: document["querySelectorAll"](".a")[0];',
      code: 'document["querySelectorAll"](".a")[0];',
      errors: [{ messageId: 'firstMatch' }],
    },
    {
      name: 'reports: el.querySelectorAll(".a").at(0);',
      code: 'el.querySelectorAll(".a").at(0);',
      errors: [{ messageId: 'firstMatch' }],
    },
    {
      name: 'reports: el.querySelectorAll(".a").item(0);',
      code: 'el.querySelectorAll(".a").item(0);',
      errors: [{ messageId: 'firstMatch' }],
    },
    {
      name: 'reports: for (const k in document.querySelectorAll(".a")[0]) {}',
      code: 'for (const k in document.querySelectorAll(".a")[0]) {}',
      errors: [{ messageId: 'firstMatch' }],
    },
    {
      name: 'reports: document.querySelectorAll("#foo");',
      errors: [{ messageId: 'idSelector' }],
      code: 'document.querySelectorAll("#foo");',
    },
    {
      name: 'reports: if (document.querySelectorAll(".a")) {}',
      errors: [{ messageId: 'lengthCheck' }],
      code: 'if (document.querySelectorAll(".a")) {}',
    },
    {
      name: 'reports: while (!document.querySelectorAll(".a")) {}',
      errors: [{ messageId: 'lengthCheck' }],
      code: 'while (!document.querySelectorAll(".a")) {}',
    },
    {
      name: 'reports: do {} while (document.querySelectorAll(".a") && more);',
      errors: [{ messageId: 'lengthCheck' }],
      code: 'do {} while (document.querySelectorAll(".a") && more);',
    },
    {
      name: 'reports: for (; document.querySelectorAll(".a"); ) {}',
      errors: [{ messageId: 'lengthCheck' }],
      code: 'for (; document.querySelectorAll(".a"); ) {}',
    },
    {
      name: 'reports: const x = document.querySelectorAll(".a") ? true : false;',
      errors: [{ messageId: 'lengthCheck' }],
      code: 'const x = document.querySelectorAll(".a") ? true : false;',
    },
    {
      name: 'reports: Boolean(document.querySelectorAll(".a"));',
      errors: [{ messageId: 'lengthCheck' }],
      code: 'Boolean(document.querySelectorAll(".a"));',
    },
    {
      name: 'reports: const items = document.querySelectorAll(".a"); if (items || other) {}',
      errors: [{ messageId: 'lengthCheck' }],
      code: 'const items = document.querySelectorAll(".a"); if (items || other) {}',
    },
    {
      name: 'reports: document.querySelectorAll(".a") === null;',
      errors: [{ messageId: 'allNullish' }],
      code: 'document.querySelectorAll(".a") === null;',
    },
    {
      name: 'reports: undefined != document.querySelectorAll(".a");',
      errors: [{ messageId: 'allNullish' }],
      code: 'undefined != document.querySelectorAll(".a");',
    },
    {
      name: 'reports: const items = document.querySelectorAll(".a"); items == undefined;',
      errors: [{ messageId: 'allNullish' }],
      code: 'const items = document.querySelectorAll(".a"); items == undefined;',
    },
    {
      name: 'reports: document.querySelector(".a") !== undefined;',
      errors: [{ messageId: 'oneUndefined' }],
      code: 'document.querySelector(".a") !== undefined;',
    },
    {
      name: 'reports: const one = document.querySelector(".a"); undefined === one;',
      errors: [{ messageId: 'oneUndefined' }],
      code: 'const one = document.querySelector(".a"); undefined === one;',
    },
  ],
});
