import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noHeaderlessTable } from '../rules/no-headerless-table';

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

ruleTester.run('no-headerless-table', noHeaderlessTable, {
  valid: [
    {
      name: 'should allow a header row',
      code: '<table><tr><th /></tr></table>',
    },
    {
      name: 'should allow a header row in thead',
      code: '<table><thead><tr><th /><th /></tr></thead></table>',
    },
    {
      name: 'should allow a header column',
      code: '<table><tr><th /><td /></tr><tr><th /><td /></tr></table>',
    },
    {
      name: 'should allow a header cell that spans every row',
      code: '<table><tr><th rowSpan={2} /><td /></tr><tr><td /></tr></table>',
    },
    {
      name: 'should allow a header row completed by a row span',
      code: '<table><tr><td /><th rowSpan="3" /></tr><tr><td /></tr><tr><th /></tr></table>',
    },
    {
      name: 'should allow rows written inside a fragment',
      code: '<table><><tr><th /></tr></></table>',
    },
    {
      name: 'should ignore caption and colgroup',
      code: '<table><caption>Sales</caption><colgroup><col /></colgroup><tr><th /></tr></table>',
    },
    {
      name: 'should ignore an empty row when looking for a header column',
      code: '<table><tr /><tr><th /><td /></tr></table>',
    },
    {
      name: 'should stay silent when rows come from an expression',
      code: '<table><tbody>{rows}</tbody></table>',
    },
    {
      name: 'should stay silent when a component may render the header',
      code: '<table><Header /><tr><td /></tr></table>',
    },
    {
      name: 'should stay silent when a member component is a child',
      code: '<table><ui.Head /></table>',
    },
    {
      name: 'should stay silent when children are spread',
      code: '<table>{...rows}</table>',
    },
    {
      name: 'should stay silent when children arrive as a prop',
      code: '<table children={rows} />',
    },
    {
      name: 'should stay silent when the content is injected HTML',
      code: '<table dangerouslySetInnerHTML={{ __html: html }} />',
    },
    {
      name: 'should stay silent for a wrapper that spreads its props',
      code: '<table {...props} />',
    },
    {
      name: 'should stay silent for a row that spreads its props and writes nothing',
      code: '<table><tr {...props} /></table>',
    },
    {
      name: 'should stay silent when a column span is unknown',
      code: '<table><tr><td colSpan={span} /></tr></table>',
    },
    {
      name: 'should stay silent when a row span is unknown',
      code: '<table><tr><td rowSpan={span} /></tr></table>',
    },
    {
      name: 'should allow a presentation table',
      code: '<table role="presentation" />',
    },
    {
      name: 'should allow a role none table in any case',
      code: '<table role="None" />',
    },
    {
      name: 'should stay silent when the role is unknown',
      code: '<table role={role} />',
    },
    {
      name: 'should skip a table with aria-hidden true',
      code: '<table aria-hidden="true" />',
    },
    {
      name: 'should skip a table whose aria-hidden is unknown',
      code: '<table aria-hidden={isHidden} />',
    },
    {
      name: 'should skip a table with the hidden attribute',
      code: '<table hidden />',
    },
    {
      name: 'should skip a table styled display none',
      code: "<table style={{ display: 'none' }} />",
    },
    {
      name: 'should skip a table inside a hidden element',
      code: '<div aria-hidden="true"><table /></div>',
    },
    { name: 'should ignore a th outside a table', code: '<th />' },
    { name: 'should ignore a component named like a table', code: '<Table />' },
  ],
  invalid: [
    {
      name: 'should report a table written over several lines',
      code: `<table>
  <tbody>
    <tr>
      <td>1</td>
    </tr>
  </tbody>
</table>`,
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report an empty table',
      code: '<table></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table holding only a comment',
      code: '<table>{/* rows */}</table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table holding only literals',
      code: '<table>{"a"}{undefined}</table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a th that is in no row',
      code: '<table><th /></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report data cells only',
      code: '<table><tr><td /></tr></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report headers that make neither a row nor a column',
      code: '<table><tbody><tr><td /><td /></tr><tr><td /><th /></tr></tbody></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report when spans still leave no header line',
      code: '<table><tr><th colspan={2} rowspan="2" /><td rowspan="2" /></tr><tr><td colspan="3" /></tr></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a spread table whose written rows lack headers',
      code: '<table {...props}><tbody><tr><td>Data</td></tr></tbody></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report an outer table whose only header is in a nested table',
      code: '<table><table><tr><th /></tr></table></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a nested table without headers',
      code: '<table><tr><th /></tr><table /></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table nested in a presentation table',
      code: '<table role="presentation"><table /></table>',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table with a role that is not presentational',
      code: '<table role="dummy" />',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table with aria-hidden false',
      code: '<table aria-hidden="false" />',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table with hidden false',
      code: '<table hidden={false} />',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table whose style is a variable',
      code: '<table style={tableStyle} />',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table whose inline style shows it',
      code: "<table style={{ display: 'block' }} />",
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table whose inline display is unknown',
      code: '<table style={{ display: mode }} />',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table whose inline style only spreads',
      code: '<table style={{ ...base }} />',
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table whose inline style has a quoted key',
      code: "<table style={{ 'color': 'red' }} />",
      errors: [{ messageId: 'missingHeader' }],
    },
    {
      name: 'should report a table whose style is a string',
      code: '<table style="display:none" />',
      errors: [{ messageId: 'missingHeader' }],
    },
  ],
});
