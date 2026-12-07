/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferMergedIf } from '../../rules/maintainability/prefer-merged-if';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('prefer-merged-if', preferMergedIf, {
  valid: [
    {
      name: 'the outer if has an else',
      code: 'if (a) { if (b) go(); } else stop();',
    },
    {
      name: 'the inner if has an else',
      code: 'if (a) { if (b) go(); else stop(); }',
    },
    {
      name: 'the outer block has another statement',
      code: 'if (a) { prep(); if (b) go(); }',
    },
    { name: 'a single non-if statement', code: 'if (a) { go(); }' },
    { name: 'an empty block', code: 'if (a) {}' },
  ],
  invalid: [
    {
      name: 'an if whose only statement is an if, both braced',
      code: 'if (a) { if (b) { go(); } }',
      errors: [{ messageId: 'mergeIf' }],
    },
    {
      name: 'an if without braces around another if',
      code: 'if (a) if (b) go();',
      errors: [{ messageId: 'mergeIf' }],
    },
    {
      name: 'three levels report twice',
      code: 'if (a) { if (b) { if (c) { go(); } } }',
      errors: [{ messageId: 'mergeIf' }, { messageId: 'mergeIf' }],
    },
    {
      name: 'an else-if without its own else is still mergeable',
      code: 'if (x) {} else if (a) { if (b) go(); }',
      errors: [{ messageId: 'mergeIf' }],
    },
  ],
});
