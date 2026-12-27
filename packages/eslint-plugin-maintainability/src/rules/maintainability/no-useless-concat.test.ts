/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessConcat } from './no-useless-concat';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-useless-concat', noUselessConcat, {
  valid: [
    {
      name: 'silent: a `$` and `{` around an expression',
      code: 'const s = `${x}$` + "{a}";',
    },
    { name: 'allows a string beside a variable', code: "'a' + b;" },
    { name: 'allows a string added to a number', code: "'a' + 1;" },
    { name: 'allows literals split across two lines', code: "'a' +\n  'b';" },
    {
      name: 'allows a split that keeps a dollar and a brace apart',
      code: "'$' + '{a}';",
    },
    { name: 'allows adding two variables', code: 'a + b;' },
    {
      name: 'allows subtracting two strings because it is not concatenation',
      code: "'a' - 'b';",
    },
    {
      name: 'allows a string appended after numeric addition',
      code: "x + 1 + 'a';",
    },
    { name: "silent: const s = '${' + 'a}';", code: "const s = '${' + 'a}';" },
  ],
  invalid: [
    {
      name: 'reports: a trailing `$` not followed by `{`',
      code: 'const s = `${x}$` + "b";',
      errors: [{ messageId: 'uselessConcat' }],
    },
    {
      name: 'reports: const s = `a` + `b${x}`;',
      code: 'const s = `a` + `b${x}`;',
      errors: [{ messageId: 'uselessConcat' }],
    },
    {
      name: 'reports two adjacent string literals',
      code: "'a' + 'b';",
      errors: [{ messageId: 'uselessConcat' }],
    },
    {
      name: 'reports two literals at the end of a longer chain',
      code: "x + 'a' + 'b';",
      errors: [{ messageId: 'uselessConcat' }],
    },
    {
      name: 'reports a template literal joined to a string',
      code: "`a${x}` + 'b';",
      errors: [{ messageId: 'uselessConcat' }],
    },
    {
      name: 'reports both joins in a chain of three literals',
      code: "'a' + 'b' + 'c';",
      errors: [{ messageId: 'uselessConcat' }, { messageId: 'uselessConcat' }],
    },
  ],
});
