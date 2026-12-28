import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noAsteriskPrefixInDocumentationComments } from './no-asterisk-prefix-in-documentation-comments';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run(
  'no-asterisk-prefix-in-documentation-comments',
  noAsteriskPrefixInDocumentationComments,
  {
    valid: [
      {
        name: 'accepts: no asterisks',
        code: '/**\n  Text.\n*/\nf();',
      },
      {
        name: 'accepts: single line',
        code: '/** Text. */\nf();',
      },
      {
        name: 'accepts: plain block',
        code: '/*\n * a\n */',
      },
      {
        name: 'accepts: line comment',
        code: '// * a',
      },
      {
        name: 'accepts: markdown list in part',
        code: '/**\n  Items:\n  * a\n*/',
      },
    ],
    invalid: [
      {
        name: 'reports: blank asterisk line',
        code: '/**\n * One.\n *\n * Two.\n */',
        errors: [{ messageId: 'asterisk' }],
      },
      {
        name: 'reports: jsdoc',
        code: '/**\n * Text.\n * @param a\n */\nf();',
        errors: [{ messageId: 'asterisk' }],
      },
      {
        name: 'reports: crlf',
        code: '/**\r\n * Text.\r\n */',
        errors: [{ messageId: 'asterisk' }],
      },
    ],
  },
);
