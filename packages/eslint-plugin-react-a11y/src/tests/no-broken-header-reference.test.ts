import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noBrokenHeaderReference } from '../rules/no-broken-header-reference';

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

ruleTester.run('no-broken-header-reference', noBrokenHeaderReference, {
  valid: [
    {
      name: 'should allow a reference to the header above',
      code: '<table><tr><th id="foo" /></tr><tr><td headers="foo" /></tr></table>',
    },
    {
      name: 'should allow a reference to a header later in the row',
      code: '<table><tr><td headers="foo" /><th id="foo" /></tr></table>',
    },
    {
      name: 'should allow several references',
      code: '<table><tr><td /><th id="a" /></tr><tr><th id="b" /><td headers="a  b" /></tr></table>',
    },
    {
      name: 'should allow either column under a column span',
      code: '<table><tr><th colspan="2" id="foo" /></tr><tr><td /><td headers="foo" /></tr></table>',
    },
    {
      name: 'should read the React spelling of a span',
      code: '<table><tr><th colSpan={2} id="foo" /></tr><tr><td /><td headers="foo" /></tr></table>',
    },
    {
      name: 'should allow a row covered by a row span',
      code: '<table><tr><td /><th rowspan="2" id="foo" /></tr><tr><td headers="foo" /></tr></table>',
    },
    {
      name: 'should shift cells past an earlier row span',
      code: '<table><tr><th rowSpan={2} id="foo" /></tr><tr><td headers="foo" /></tr></table>',
    },
    {
      name: 'should clamp a huge column span',
      code: '<table><tr><th id="foo" colspan="10000" /></tr><tr><td headers="foo" /></tr></table>',
    },
    {
      name: 'should clamp a huge row span',
      code: '<table><tr><th id="foo" rowspan="100000" /></tr><tr><td headers="foo" /></tr></table>',
    },
    {
      name: 'should let rowspan zero reach the last row',
      code: '<table><tr><th rowspan="0" id="foo" /><td /></tr><tr><td /></tr><tr><td /><td headers="foo" /></tr></table>',
    },
    {
      name: 'should treat a zero column span as one',
      code: '<table><tr><th id="foo" colspan="0" /><td headers="foo" /></tr></table>',
    },
    {
      name: 'should treat a negative column span as one',
      code: '<table><tr><th id="foo" colspan="-1" /><td headers="foo" /></tr></table>',
    },
    {
      name: 'should treat a non-numeric span as one',
      code: '<table><tr><td colspan="foo" rowspan={undefined} /></tr></table>',
    },
    {
      name: 'should allow headers that reference each other',
      code: '<table><tr><td /><th rowspan="2" headers="bar" id="foo" /></tr><tr><th rowspan="2" headers="foo" id="bar" /></tr></table>',
    },
    {
      name: 'should ignore a blank headers attribute',
      code: '<table><tr><td headers="   " /></tr></table>',
    },
    {
      name: 'should stay silent when headers is unknown',
      code: '<table><tr><th id="foo" /></tr><tr><td headers={foo} /></tr></table>',
    },
    {
      name: 'should stay silent when a span is unknown',
      code: '<table><tr><th id="bar" colspan={n} /></tr><tr><td headers="foo" /></tr></table>',
    },
    {
      name: 'should stay silent when a header id is unknown',
      code: '<table><tr><th id={id} /></tr><tr><td headers="foo" /></tr></table>',
    },
    {
      name: 'should stay silent when a header may get its id from a spread',
      code: '<table><tr><th {...props} /></tr><tr><td headers="foo" /></tr></table>',
    },
    {
      name: 'should stay silent when rows come from an expression',
      code: '<table><tr><th id="a" /></tr><tr>{cond ? <th id="foo" /> : null}</tr></table>',
    },
    {
      name: 'should allow cells written directly under the table',
      code: '<table><th id="foo" /><td headers="foo" /></table>',
    },
    {
      name: 'should ignore cells outside a table',
      code: '<td headers="foo" />',
    },
    {
      name: 'should ignore a component table',
      code: '<Table><td headers="foo" /></Table>',
    },
  ],
  invalid: [
    {
      name: 'should report an id that no header has',
      code: '<table><tr><th id="foo" /></tr><tr><td headers="bar" /></tr></table>',
      errors: [{ messageId: 'unknownHeader' }],
    },
    {
      name: 'should report a reference with no header at all',
      code: '<table><tr><td rowspan="4" headers="foo" /></tr></table>',
      errors: [{ messageId: 'unknownHeader' }],
    },
    {
      name: 'should report an id that belongs to a data cell',
      code: '<table><tr><td id="foo" /></tr><tr><td headers="foo" /></tr></table>',
      errors: [{ messageId: 'unknownHeader' }],
    },
    {
      name: 'should report a reference made from a header',
      code: '<table><tr><th id="a" headers="zz" /></tr></table>',
      errors: [{ messageId: 'unknownHeader' }],
    },
    {
      name: 'should report a brace string literally',
      code: '<table><tr><th id="foo" /></tr><tr><td headers="{foo()}" /></tr></table>',
      errors: [{ messageId: 'unknownHeader' }],
    },
    {
      name: 'should report inside a fragment',
      code: '<table><><tr><th id="bar" /></tr><tr><td headers="foo" /></tr></></table>',
      errors: [{ messageId: 'unknownHeader' }],
    },
    {
      name: 'should report a header of another row and column',
      code: '<table><tr><th id="foo" /><th id="bar" /></tr><tr><td headers="bar" /></tr></table>',
      errors: [{ messageId: 'unrelatedHeader' }],
    },
    {
      name: 'should report an unrelated known header even beside an unknown id',
      code: '<table><tr><th id="foo" /><th id={id} /></tr><tr><td /><td headers="foo" /></tr></table>',
      errors: [{ messageId: 'unrelatedHeader' }],
    },
    {
      name: 'should treat a negative row span as one',
      code: '<table><tr><th id="x" /><th id="foo" rowspan="-1" /></tr><tr><td headers="foo" /></tr></table>',
      errors: [{ messageId: 'unrelatedHeader' }],
    },
  ],
});
