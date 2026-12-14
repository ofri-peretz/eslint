/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noEqualityLoopExit } from './no-equality-loop-exit';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-equality-loop-exit', noEqualityLoopExit, {
  valid: [
    { name: 'relational exit', code: 'for (let i = 0; i < 10; i += 3) {}' },
    {
      name: 'steps by one toward a literal bound',
      code: 'for (let i = 1; i !== 10; i++) {}',
    },
    {
      name: 'counter on the right, steps by one toward the bound',
      code: 'for (let i = 1; 10 !== i; i++) {}',
    },
    { name: 'steps down by one', code: 'for (let i = 10; i != 0; i--) {}' },
    {
      name: '+= 1 toward the bound',
      code: 'for (let i = 0; i !== 5; i += 1) {}',
    },
    {
      name: 'test not on the stepped counter',
      code: 'for (let node = head; node !== null; node = node.next) {}',
    },
    {
      name: 'neither side is the stepped counter',
      code: 'let j = 0; for (let i = 0; j !== 10; i++) {}',
    },
    {
      name: 'no update clause',
      code: 'for (let i = 0; i !== 10;) { i += 3; }',
    },
    { name: 'no test', code: 'for (let i = 0; ; i++) {}' },
    {
      name: 'assigned literal start, unit step',
      code: 'let i; for (i = 0; i !== 10; i++) {}',
    },
  ],
  invalid: [
    {
      name: 'counter on the right steps past a literal bound',
      code: 'for (let i = 0; 10 !== i; i += 3) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'counter on the right of a variable bound',
      code: 'for (let i = 0; n !== i; i += 3) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'steps past the bound',
      code: 'for (let i = 0; i !== 10; i += 3) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'loose equality',
      code: 'for (let i = 0; i == 10; i++) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'counter used in the body',
      code: 'for (let i = 1; i != 10; i++) { if (skip(i)) i++; }',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'variable bound',
      code: 'for (let i = 0; i !== n; i++) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'wrong direction',
      code: 'for (let i = 10; i !== 0; i++) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'sequence update',
      code: 'for (let i = 0, j = 0; i !== 10; i++, j++) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'two declarators',
      code: 'for (let i = 0, j = 0; i !== 10; i++) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'no init',
      code: 'let i = 0; for (; i !== 10; i++) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
  ],
});
