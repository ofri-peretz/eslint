import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { altText } from '../rules/alt-text';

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

ruleTester.run('alt-text object content', altText, {
  valid: [
    {
      name: 'should allow a call expression as object fallback',
      code: '<object>{t("chart")}</object>',
    },
    {
      name: 'should allow text as object fallback',
      code: '<object>Hello</object>',
    },
    {
      name: 'should allow an image as object fallback',
      code: '<object><img alt="bar" /></object>',
    },
    {
      name: 'should allow an expression as object fallback',
      code: '<object>{id}</object>',
    },
    {
      name: 'should allow a string expression as object fallback',
      code: '<object>{"text"}</object>',
    },
    {
      name: 'should allow a number as object fallback',
      code: '<object>{0}</object>',
    },
    {
      name: 'should allow a fragment with content',
      code: '<object><><img alt="x" /></></object>',
    },
    {
      name: 'should allow a child with aria-hidden false',
      code: '<object><span aria-hidden="false">F</span></object>',
    },
    {
      name: 'should allow a child whose visibility is unknown',
      code: '<object><span aria-hidden={x}>F</span></object>',
    },
    {
      name: 'should judge the fallback and not a hidden ancestor',
      code: '<div aria-hidden="true"><object><span>F</span></object></div>',
    },
    {
      name: 'should allow content passed as a children prop',
      code: '<object children="F" />',
    },
    {
      name: 'should allow injected HTML content',
      code: '<object dangerouslySetInnerHTML={h} />',
    },
  ],
  invalid: [
    {
      name: 'should report an undefined expression as the only content',
      code: '<object>{undefined}</object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report null and boolean content',
      code: '<object>{null}{false}</object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report a blank string expression',
      code: '<object>{" "}</object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report a comment as the only content',
      code: '<object>{/* none */}</object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report an empty fragment',
      code: '<object><>\n</></object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report a spread child as the only content',
      code: '<object>{...x}</object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report a child hidden with aria-hidden',
      code: '<object><span aria-hidden="true">F</span></object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report a child with the hidden attribute',
      code: '<object><span hidden>F</span></object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report a child styled display none',
      code: "<object><span style={{ display: 'none' }}>F</span></object>",
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
    {
      name: 'should report an empty nested object but not its parent',
      code: '<object><object></object></object>',
      errors: [{ messageId: 'objectMissingAlternative' }],
    },
  ],
});
