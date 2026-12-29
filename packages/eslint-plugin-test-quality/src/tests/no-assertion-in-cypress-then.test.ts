import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noAssertionInCypressThen } from '../rules/no-assertion-in-cypress-then';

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

ruleTester.run('no-assertion-in-cypress-then', noAssertionInCypressThen, {
  valid: [
    {
      name: 'should() already retries',
      code: "cy.get('a').should(($a) => { expect($a.text()).to.equal('x'); });",
    },
    {
      name: 'then() that does work is needed',
      code: "cy.get('a').then(($a) => { save($a); });",
    },
    {
      name: 'a request is not a DOM query',
      code: "cy.request('/a').then((r) => { expect(r.status).to.equal(200); });",
    },
    {
      name: 'a call with arguments may do work',
      code: "cy.get('a').then(($a) => { expect($a.attr('href')).to.equal('x'); });",
    },
    {
      name: 'an unbound name is not retry safe',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal(other); });",
    },
    {
      name: 'a spread in an array is not retry safe',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal([...z]); });",
    },
    {
      name: 'a computed object key is not retry safe',
      code: "cy.get('a').then(($a) => { expect($a).to.equal({ [k]: 1 }); });",
    },
    {
      name: 'a __proto__ key is not retry safe',
      code: "cy.get('a').then(($a) => { expect($a).to.equal({ __proto__: 1 }); });",
    },
    {
      name: 'a delete expression mutates',
      code: "cy.get('a').then(($a) => { expect(delete $a.x).to.equal(true); });",
    },
    {
      name: 'a member of a non literal may be a getter',
      code: "cy.get('a').then(($a) => { expect($a.length).to.equal(1); });",
    },
    {
      name: 'an unknown method is not retry safe',
      code: "cy.get('a').then(($a) => { expect($a.val()).to.equal('x'); });",
    },
    {
      name: 'a bare function call is not retry safe',
      code: "cy.get('a').then(($a) => { expect(read()).to.equal('x'); });",
    },
    {
      name: 'an assignment is work',
      code: "cy.get('a').then(($a) => { window.x = 1; });",
    },
    {
      name: 'a let declaration is not allowed',
      code: "cy.get('a').then(($a) => { let t = $a.text(); expect(t).to.equal('x'); });",
    },
    {
      name: 'a declaration without a value is not allowed',
      code: "cy.get('a').then(($a) => { const t = load(); expect(t).to.equal('x'); });",
    },
    {
      name: 'an if statement is work',
      code: "cy.get('a').then(($a) => { if ($a) { expect($a).to.exist; } });",
    },
    {
      name: 'a local expect is user code',
      code: "const expect = load();\ncy.get('a').then(($a) => { expect($a.text()).to.equal('x'); });",
    },
    {
      name: 'an assertion that ignores the subject is left alone',
      code: "cy.get('a').then(($a) => { expect(1).to.equal(1); });",
    },
    {
      name: 'an expression body returns a value',
      code: "cy.get('a').then(($a) => $a.text());",
    },
    {
      name: 'an async callback is not rewritable',
      code: "cy.get('a').then(async ($a) => { expect($a).to.exist; });",
    },
    {
      name: 'an alias get is not re-queried',
      code: "cy.get('@a').then(($a) => { expect($a).to.exist; });",
    },
    {
      name: 'an alias template is not re-queried',
      code: 'cy.get(`@a`).then(($a) => { expect($a).to.exist; });',
    },
    {
      name: 'a non query command is not retried',
      code: 'cy.wrap(x).then(($a) => { expect($a).to.exist; });',
    },
    {
      name: 'a query with an unsafe argument is left alone',
      code: "cy.get('a').filter(pick()).then(($a) => { expect($a).to.exist; });",
    },
    {
      name: 'a query on another object is user code',
      code: "db.get('a').then(($a) => { expect($a).to.exist; });",
    },
    {
      name: 'a local cy is user code',
      code: "const cy = make();\ncy.get('a').then(($a) => { expect($a).to.exist; });",
    },
    {
      name: 'a callback passed by name is not read',
      code: "cy.get('a').then(check);",
    },
    {
      name: 'a then with options is left alone',
      code: "cy.get('a').then({ timeout: 1 }, ($a) => { expect($a).to.exist; });",
    },
    {
      name: 'a template argument with an unknown name',
      code: "cy.get('a').eq(`${x}`).then(($el) => { expect($el).to.exist; });",
    },
    {
      name: 'a ternary argument with an unknown name',
      code: "cy.get('a').eq(x ? 1 : 2).then(($el) => { expect($el).to.exist; });",
    },
    {
      name: 'a logical argument with an unknown name',
      code: "cy.get('a').eq(x || 1).then(($el) => { expect($el).to.exist; });",
    },
  ],
  invalid: [
    {
      name: 'then() that only asserts runs once',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal('x'); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal('x'); });",
            },
          ],
        },
      ],
    },
    {
      name: 'locals derived from the subject are still only assertions',
      code: "cy.get('a').find('b').then(($b) => { const t = $b.text().trim(); expect(t).to.equal('x'); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').find('b').should(($b) => { const t = $b.text().trim(); expect(t).to.equal('x'); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be a number',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal(1); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal(1); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be a bound const',
      code: "cy.get('a').then(($a) => { const x = 1; expect($a.text()).to.equal(x); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { const x = 1; expect($a.text()).to.equal(x); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be a template',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal(`n${1}`); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal(`n${1}`); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be a unary',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal(-1); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal(-1); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be a binary',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal(1 + 2); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal(1 + 2); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be a logical',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal(1 || 2); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal(1 || 2); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be a conditional',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal(true ? 1 : 2); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal(true ? 1 : 2); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be an array',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal([1, , 2]); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal([1, , 2]); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be an object',
      code: "cy.get('a').then(($a) => { expect($a.text()).to.equal({ a: 1, 'b': 2 }); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text()).to.equal({ a: 1, 'b': 2 }); });",
            },
          ],
        },
      ],
    },
    {
      name: 'the expected value may be a member of an object literal',
      code: "cy.get('a').then(($a) => { const o = { k: 1 }; expect($a.text()).to.equal(o.k); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { const o = { k: 1 }; expect($a.text()).to.equal(o.k); });",
            },
          ],
        },
      ],
    },
    {
      name: 'assert style assertions are only assertions too',
      code: "cy.get('a').then(($a) => { assert.equal($a.text(), 'x'); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { assert.equal($a.text(), 'x'); });",
            },
          ],
        },
      ],
    },
    {
      name: 'a property assertion is an assertion',
      code: "cy.get('a').then(($a) => { expect($a).to.exist; });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output: "cy.get('a').should(($a) => { expect($a).to.exist; });",
            },
          ],
        },
      ],
    },
    {
      name: 'case conversions of the text are retry safe',
      code: "cy.get('a').then(($a) => { expect($a.text().toLowerCase().toUpperCase()).to.equal('X'); });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get('a').should(($a) => { expect($a.text().toLowerCase().toUpperCase()).to.equal('X'); });",
            },
          ],
        },
      ],
    },
    {
      name: 'a template get selector is a query',
      code: "cy.get(`a-${1}`).first().contains('b').then(($a) => { expect($a).to.exist; });",
      errors: [
        {
          messageId: 'once',
          suggestions: [
            {
              messageId: 'useShould',
              output:
                "cy.get(`a-${1}`).first().contains('b').should(($a) => { expect($a).to.exist; });",
            },
          ],
        },
      ],
    },
  ],
});
