import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noSonarComments } from './no-sonar-comments';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('no-sonar-comments', noSonarComments, {
  valid: [
    {
      name: 'accepts: an ordinary comment',
      code: '// sonar is a tool\nrun();',
    },
    { name: 'accepts: the word inside a string', code: 'const a = "NOSONAR";' },
    { name: 'accepts: a longer word', code: 'run(); // NOSONARLINT' },
  ],
  invalid: [
    {
      name: 'reports: a marker inside a doc block',
      code: '/**\n * NOSONAR\n */\nrun();',
      errors: [{ messageId: 'nosonar' }],
    },
    {
      name: 'reports: a line marker',
      code: 'run(); // NOSONAR',
      errors: [{ messageId: 'nosonar' }],
    },
    {
      name: 'reports: a lower-case block marker',
      code: '/* nosonar: legacy */ run();',
      errors: [{ messageId: 'nosonar' }],
    },
  ],
});
