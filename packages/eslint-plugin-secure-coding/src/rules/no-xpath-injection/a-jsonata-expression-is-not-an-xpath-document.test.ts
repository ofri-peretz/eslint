/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * `expression.evaluate(input)` on a JSONata expression is not `document.evaluate`.
 *
 * JSONata compiles a query with `jsonata(source)` and runs it with
 * `.evaluate(input)`. The method name is shared with the DOM XPath API, and the
 * rule reported the call as XPath injection (CWE-643). The receiver is bound to
 * the `jsonata` package in the same file, so the call can be told apart from
 * an XPath evaluator without guessing from the name.
 *
 * Every receiver the file cannot trace to that package keeps reporting.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { noXpathInjection } from './index';

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const unvalidated = [{ messageId: 'unvalidatedXpathInput' as const }];

ruleTester.run(
  'no-xpath-injection — a JSONata expression is not an XPath document',
  noXpathInjection,
  {
    valid: [
      {
        name: 'an expression compiled by jsonata and evaluated against input',
        code: `import jsonata from 'jsonata';
function run(config, input) {
  const expression = jsonata(config.expression);
  return expression.evaluate(input);
}`,
      },
      {
        name: 'the same through require',
        code: `const jsonata = require('jsonata');
function run(config, input) {
  const expression = jsonata(config.expression);
  return expression.evaluate(input);
}`,
      },
      {
        name: 'a call chained straight off jsonata()',
        code: `import jsonata from 'jsonata';
const run = (source, input) => jsonata(source).evaluate(input);`,
      },
    ],
    invalid: [
      {
        name: 'a receiver the file cannot trace stays an XPath evaluator',
        code: `function run(doc, input) { return doc.evaluate(input); }`,
        errors: unvalidated,
      },
      {
        name: 'a receiver built by something other than jsonata',
        code: `import { compile } from 'other';
function run(input) {
  const expression = compile('a.b');
  return expression.evaluate(input);
}`,
        errors: unvalidated,
      },
      {
        name: 'a receiver built by a member call is not jsonata',
        code: `import jsonata from 'jsonata';
function run(factory, input) {
  const expression = factory.jsonata('a.b');
  return expression.evaluate(input);
}`,
        errors: unvalidated,
      },
      {
        name: 'a receiver initialised from a non-call value',
        code: `function run(input) {
  const expression = window.document;
  return expression.evaluate(input);
}`,
        errors: unvalidated,
      },
    ],
  },
);
