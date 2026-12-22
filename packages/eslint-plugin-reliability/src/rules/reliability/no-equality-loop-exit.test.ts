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
    {
      name: 'a step picked by an inclusive comparison',
      code: 'const step = a <= b ? 1 : -1; for (let i = a; i !== b; i += step) {}',
    },
    {
      name: 'a bound written only after the loop',
      code: 'let b = 9; const step = a < b ? 1 : -1; for (let i = a; i !== b; i += step) {} b = 0;',
    },
    {
      name: 'a step picked from the bounds',
      code: 'const step = a < b ? 1 : -1; for (let i = a; i !== b; i += step) {}',
    },
    {
      name: 'a step picked with the bounds reversed',
      code: 'const step = b > a ? 1 : -1; for (let i = a; i !== b; i += step) {}',
    },
    {
      name: 'a descending test picked first',
      code: 'const step = a >= b ? -1 : 1; for (let i = a; i !== b; i += step) {}',
    },
    {
      name: 'a subtracted step picked from the bounds',
      code: 'const step = a < b ? -1 : 1; for (let i = a; i !== b; i -= step) {}',
    },
    {
      name: 'an assigned start and a literal bound',
      code: 'const step = a < 9 ? 1 : -1; let i; for (i = a; i !== 9; i += step) { use(i); }',
    },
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
      name: 'a counter written by a braceless body',
      code: 'const step = a < b ? 1 : -1; for (let i = a; i !== b; i += step) i++;',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a counter written by a braceless prefix body',
      code: 'const step = a < b ? 1 : -1; for (let i = a; i !== b; i += step) ++i;',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step picked against another end',
      code: 'const step = a < c ? 1 : -1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step picked against another start',
      code: 'const step = c < b ? 1 : -1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a reversed pick against another start',
      code: 'const step = b < c ? 1 : -1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a reversed pick against another end',
      code: 'const step = c < a ? 1 : -1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step that only goes down',
      code: 'const step = a < b ? -1 : -1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a choice written with a unary plus',
      code: 'const step = a < b ? 1 : +1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a choice of minus two',
      code: 'const step = a < b ? 1 : -2; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a second update beside the picked step',
      code: 'const step = a < b ? 1 : -1; for (let i = a, j = 0; i !== b; i += step, j++) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step pointing away from the bound',
      code: 'const step = a < b ? -1 : 1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step that goes one way only',
      code: 'const step = a < b ? 1 : 1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step of two',
      code: 'const step = a < b ? 2 : -2; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step picked from other names',
      code: 'const step = c < d ? 1 : -1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step picked by equality',
      code: 'const step = a === b ? 1 : -1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step that is not a choice',
      code: 'const step = 2; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a reassignable step',
      code: 'let step = a < b ? 1 : -1; for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a step with no declaration',
      code: 'for (let i = a; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a written-out step',
      code: 'for (let i = a; i !== b; i += 2) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a counter written in the body',
      code: 'const step = a < b ? 1 : -1; for (let i = a; i !== b; i += step) { i++; }',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a bound written in the body',
      code: 'let b = 9; const step = a < b ? 1 : -1; for (let i = a; i !== b; i += step) { b--; }',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a member bound',
      code: 'const step = a < v.n ? 1 : -1; for (let i = a; i !== v.n; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'a loop with no start',
      code: 'const step = a < b ? 1 : -1; for (; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'two counters declared',
      code: 'const step = a < b ? 1 : -1; for (let i = a, j = 0; i !== b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
    {
      name: 'an inclusive equality test',
      code: 'const step = a < b ? 1 : -1; for (let i = a; i === b; i += step) {}',
      errors: [{ messageId: 'equalityExit' }],
    },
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
