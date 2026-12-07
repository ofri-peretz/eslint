/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnthrownError } from './no-unthrown-error';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-unthrown-error', noUnthrownError, {
  valid: [
    { name: 'a computed callee expression', code: 'new (factory())();' },
    { name: 'a thrown error', code: `if (!user) throw new Error('no user');` },
    {
      name: 'an error returned to the caller',
      code: `function f() { return new TypeError('bad'); }`,
    },
    { name: 'an error passed to a callback', code: `cb(new Error('failed'));` },
    {
      name: 'an error stored in a variable',
      code: `const err = new RangeError('x');`,
    },
    {
      name: 'a non-error class constructed as a statement',
      code: `new Worker('./w.js');`,
    },
    {
      name: 'a class whose name only contains Error',
      code: `new ErrorReporter();`,
    },
    { name: 'a dynamic member callee', code: `new errors[name]();` },
    { name: 'a call without new is out of scope', code: `Error('x');` },
  ],
  invalid: [
    {
      name: 'an error class read with a string subscript',
      code: `new errors['NotFoundException']();`,
      errors: [
        {
          messageId: 'unthrownError',
          suggestions: [
            {
              messageId: 'addThrow',
              output: `throw new errors['NotFoundException']();`,
            },
          ],
        },
      ],
    },
    {
      name: 'new Error as a statement',
      code: `if (!user) { new Error('no user'); }`,
      errors: [
        {
          messageId: 'unthrownError',
          suggestions: [
            {
              messageId: 'addThrow',
              output: `if (!user) { throw new Error('no user'); }`,
            },
          ],
        },
      ],
    },
    {
      name: 'a custom error class',
      code: `new ValidationError('bad input');`,
      errors: [
        {
          messageId: 'unthrownError',
          suggestions: [
            {
              messageId: 'addThrow',
              output: `throw new ValidationError('bad input');`,
            },
          ],
        },
      ],
    },
    {
      name: 'a parenthesised error: throw goes before the paren',
      code: `(new ValidationError('x'));`,
      errors: [
        {
          messageId: 'unthrownError',
          suggestions: [
            {
              messageId: 'addThrow',
              output: `throw (new ValidationError('x'));`,
            },
          ],
        },
      ],
    },
    {
      name: 'a namespaced exception class',
      code: `new errors.NotFoundException();`,
      errors: [
        {
          messageId: 'unthrownError',
          suggestions: [
            {
              messageId: 'addThrow',
              output: `throw new errors.NotFoundException();`,
            },
          ],
        },
      ],
    },
  ],
});
