import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { domNodeDataset } from './dom-node-dataset';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('dom-node-dataset', domNodeDataset, {
  valid: [
    {
      name: 'accepts: dataset by default',
      code: 'el.dataset.a;',
    },
    {
      name: 'accepts: not a data attribute',
      code: "el.getAttribute('id');",
    },
    {
      name: 'accepts: dynamic name',
      code: 'el.getAttribute(name);',
    },
    {
      name: 'accepts: bare function',
      code: "getAttribute('data-a');",
    },
    {
      name: 'accepts: other method',
      code: "el.other('data-a');",
    },
    {
      name: 'accepts: dynamic method',
      code: "el[m]('data-a');",
    },
    {
      name: 'accepts: selector-based API',
      code: "page.getAttribute('#x', 'data-a');",
    },
    {
      name: 'accepts: wrong arity',
      code: "el.setAttribute('data-a');",
    },
    {
      name: 'accepts: optional call',
      code: "el.getAttribute?.('data-a');",
    },
    {
      name: 'accepts: inherited dataset name',
      code: "el.getAttribute('data-constructor');",
    },
    {
      name: 'accepts: document',
      code: "document.getAttribute('data-a');",
    },
    {
      name: 'accepts: Playwright locator',
      code: "async () => await locator.getAttribute('data-a');",
    },
    {
      name: 'accepts: optional Playwright locator',
      code: "async () => await locator?.getAttribute('data-a');",
    },
    {
      name: 'accepts: attributes preferred',
      code: "el.getAttribute('data-a');",
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: whole dataset',
      code: 'el.dataset;',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: other object',
      code: 'el.style.a;',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: plain variable',
      code: 'dataset.a;',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: dynamic key',
      code: 'el.dataset[k];',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: optional access',
      code: 'el.dataset?.a;',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: inherited member',
      code: 'el.dataset.constructor;',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: call on dataset',
      code: 'el.dataset.f();',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: update',
      code: 'el.dataset.a++;',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: compound assignment',
      code: 'el.dataset.a += 1;',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: array target',
      code: '[el.dataset.a] = b;',
      options: [{ preferAttributes: true }],
    },
    {
      name: 'accepts: object target',
      code: '({ x: el.dataset.a } = b);',
      options: [{ preferAttributes: true }],
    },
  ],
  invalid: [
    {
      name: 'reports: getAttribute',
      code: "el.getAttribute('data-a');",
      errors: [{ messageId: 'dataset' }],
    },
    {
      name: 'reports: setAttribute',
      code: "el.setAttribute('data-a', v);",
      errors: [{ messageId: 'dataset' }],
    },
    {
      name: 'reports: removeAttribute',
      code: "el.removeAttribute('data-a');",
      errors: [{ messageId: 'dataset' }],
    },
    {
      name: 'reports: hasAttribute',
      code: "el.hasAttribute('data-a');",
      errors: [{ messageId: 'dataset' }],
    },
    {
      name: 'reports: computed method name',
      code: "el['getAttribute']('data-a');",
      errors: [{ messageId: 'dataset' }],
    },
    {
      name: 'reports: template name in capitals',
      code: 'el.getAttribute(`DATA-A-B`);',
      errors: [{ messageId: 'dataset' }],
    },
    {
      name: 'reports: dataset read',
      code: 'el.dataset.a;',
      options: [{ preferAttributes: true }],
      errors: [{ messageId: 'attribute' }],
    },
    {
      name: 'reports: computed dataset',
      code: "el['dataset'].a;",
      options: [{ preferAttributes: true }],
      errors: [{ messageId: 'attribute' }],
    },
    {
      name: 'reports: computed key',
      code: "el.dataset['a-b'];",
      options: [{ preferAttributes: true }],
      errors: [{ messageId: 'attribute' }],
    },
    {
      name: 'reports: write',
      code: 'el.dataset.a = 1;',
      options: [{ preferAttributes: true }],
      errors: [{ messageId: 'attribute' }],
    },
    {
      name: 'reports: delete',
      code: 'delete el.dataset.a;',
      options: [{ preferAttributes: true }],
      errors: [{ messageId: 'attribute' }],
    },
    {
      name: 'reports: right side of compound assignment',
      code: 'x += el.dataset.a;',
      options: [{ preferAttributes: true }],
      errors: [{ messageId: 'attribute' }],
    },
  ],
});
