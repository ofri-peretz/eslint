/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noNegatedEqualityOperand } from './no-negated-equality-operand';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-negated-equality-operand', noNegatedEqualityOperand, {
  valid: [
    { name: 'negated comparison', code: 'if (!(a === b)) {}' },
    { name: 'double negation is a cast', code: 'if (!!a === b) {}' },
    {
      name: 'parentheses make the boolean intent explicit',
      code: 'if ((!a) === b) {}',
    },
    { name: 'negation on the right', code: 'if (a === !b) {}' },
    { name: 'relational operator', code: 'if (!a < b) {}' },
    { name: 'no negation', code: 'if (a !== b) {}' },
    {
      name: 'XOR idiom: both sides negated (plunk)',
      code: 'if (!transitionId === !fromStepId) {}',
    },
    { name: 'XOR idiom with !==', code: 'const x = !a !== !b;' },
  ],
  invalid: [
    {
      name: 'strict equality',
      code: 'if (!a === b) {}',
      errors: [
        {
          messageId: 'negatedOperand',
          suggestions: [
            { messageId: 'flipOperator', output: 'if (a !== b) {}' },
          ],
        },
      ],
    },
    {
      name: 'strict inequality',
      code: 'if (!a !== b) {}',
      errors: [
        {
          messageId: 'negatedOperand',
          suggestions: [
            { messageId: 'flipOperator', output: 'if (a === b) {}' },
          ],
        },
      ],
    },
    {
      name: 'loose equality with a parenthesised argument',
      code: 'const x = !(a.b) == c;',
      errors: [
        {
          messageId: 'negatedOperand',
          suggestions: [
            { messageId: 'flipOperator', output: 'const x = (a.b) != c;' },
          ],
        },
      ],
    },
    {
      name: 'loose inequality',
      code: 'const x = !a != c;',
      errors: [
        {
          messageId: 'negatedOperand',
          suggestions: [
            { messageId: 'flipOperator', output: 'const x = a == c;' },
          ],
        },
      ],
    },
    {
      name: 'no suggestion at a statement start where ( could join the previous line',
      code: 'foo\n!(a) === b;',
      errors: [{ messageId: 'negatedOperand', suggestions: [] }],
    },
    {
      name: 'a plain identifier at a statement start keeps the suggestion',
      code: '!a === b;',
      errors: [
        {
          messageId: 'negatedOperand',
          suggestions: [{ messageId: 'flipOperator', output: 'a !== b;' }],
        },
      ],
    },
  ],
});
