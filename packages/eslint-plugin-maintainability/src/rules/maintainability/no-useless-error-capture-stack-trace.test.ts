/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUselessErrorCaptureStackTrace } from '../../rules/maintainability/no-useless-error-capture-stack-trace';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

/** A built-in error subclass whose constructor runs `body`. */
const inConstructor = (body: string, base = 'Error'): string =>
  `class MyError extends ${base} { constructor(m) { super(m); ${body} } }`;

ruleTester.run(
  'no-useless-error-capture-stack-trace',
  noUselessErrorCaptureStackTrace,
  {
    valid: [
      {
        name: 'the class name hides different frames for a subclass',
        code: inConstructor('Error.captureStackTrace(this, MyError);'),
      },
      {
        name: 'a different receiver than Error',
        code: inConstructor('Foo.captureStackTrace(this, new.target);'),
      },
      {
        name: 'a member receiver',
        code: inConstructor('ns.Error.captureStackTrace(this, new.target);'),
      },
      {
        name: 'a different method',
        code: inConstructor('Error.other(this, new.target);'),
      },
      {
        name: 'a computed method name is not static',
        code: inConstructor('Error[name](this, new.target);'),
      },
      {
        name: 'a user method with the same name on another receiver',
        code: inConstructor('this.captureStackTrace(this, new.target);'),
      },
      {
        name: 'one argument',
        code: inConstructor('Error.captureStackTrace(this);'),
      },
      {
        name: 'three arguments',
        code: inConstructor('Error.captureStackTrace(this, new.target, 1);'),
      },
      {
        name: 'a shadowed Error',
        code: inConstructor(
          'Error.captureStackTrace(this, new.target);',
        ).replace('class', 'const Error = {}; class'),
      },
      {
        name: 'optional chaining on the receiver',
        code: inConstructor('Error?.captureStackTrace(this, new.target);'),
      },
      {
        name: 'an optional call',
        code: inConstructor('Error.captureStackTrace?.(this, new.target);'),
      },
      {
        name: 'a first argument that is not this',
        code: inConstructor('Error.captureStackTrace(other, new.target);'),
      },
      {
        name: 'a spread first argument',
        code: inConstructor('Error.captureStackTrace(...args, new.target);'),
      },
      {
        name: 'import.meta is not the class',
        code: inConstructor('Error.captureStackTrace(this, import.meta);'),
      },
      {
        name: 'an optional this.constructor read',
        code: inConstructor(
          'Error.captureStackTrace(this, this?.constructor);',
        ),
      },
      {
        name: 'a constructor read from another object',
        code: inConstructor(
          'Error.captureStackTrace(this, other.constructor);',
        ),
      },
      {
        name: 'another property of this',
        code: inConstructor('Error.captureStackTrace(this, this.name);'),
      },
      {
        name: 'a computed property of this',
        code: inConstructor('Error.captureStackTrace(this, this[key]);'),
      },
      {
        name: 'an identifier is not the runtime class',
        code: inConstructor('Error.captureStackTrace(this, klass);'),
      },
      {
        name: 'a spread second argument',
        code: inConstructor('Error.captureStackTrace(this, ...rest);'),
      },
      {
        name: 'a class without a super class',
        code: 'class A { constructor() { Error.captureStackTrace(this, new.target); } }',
      },
      {
        name: 'a super class that is not a built-in error',
        code: inConstructor(
          'Error.captureStackTrace(this, new.target);',
          'Base',
        ),
      },
      {
        name: 'a member super class',
        code: inConstructor(
          'Error.captureStackTrace(this, new.target);',
          'ns.Error',
        ),
      },
      {
        name: 'a shadowed built-in super class',
        code: 'class TypeError {} class MyError extends TypeError { constructor() { super(); Error.captureStackTrace(this, new.target); } }',
      },
      {
        name: 'a regular method may re-capture later',
        code: 'class MyError extends Error { rewind() { Error.captureStackTrace(this, new.target); } }',
      },
      {
        name: 'an arrow function can run after the constructor',
        code: inConstructor(
          'this.retry = () => Error.captureStackTrace(this, new.target);',
        ),
      },
      {
        name: 'a nested function',
        code: inConstructor(
          'function inner() { Error.captureStackTrace(this, new.target); }',
        ),
      },
      {
        name: 'a class property initialiser',
        code: 'class MyError extends Error { stack2 = Error.captureStackTrace(this, this.constructor); }',
      },
      {
        name: 'an object method named constructor',
        code: 'const o = { constructor() { Error.captureStackTrace(this, new.target); } };',
      },
      {
        name: 'a call outside any function',
        code: 'Error.captureStackTrace(this, this.constructor);',
      },
      {
        name: 'a computed key is not a call',
        code: "const o = { ['captureStackTrace']: Error.captureStackTrace };",
      },
    ],
    invalid: [
      {
        name: 'new.target',
        code: inConstructor('Error.captureStackTrace(this, new.target);'),
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'this.constructor',
        code: inConstructor('Error.captureStackTrace(this, this.constructor);'),
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'a string subscript call',
        code: inConstructor("Error['captureStackTrace'](this, new.target);"),
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'a string subscript on this.constructor',
        code: inConstructor(
          "Error.captureStackTrace(this, this['constructor']);",
        ),
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'a subclass of TypeError',
        code: inConstructor(
          'Error.captureStackTrace(this, new.target);',
          'TypeError',
        ),
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'a class expression',
        code: 'const E = class extends Error { constructor() { super(); Error.captureStackTrace(this, new.target); } };',
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'type assertions around the arguments',
        code: inConstructor(
          'Error.captureStackTrace(this as any, this.constructor as Function);',
        ),
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'a call nested in a block and a condition',
        code: inConstructor(
          'if (cond) { Error.captureStackTrace(this, new.target); }',
        ),
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'a comment in the call',
        code: inConstructor(
          'Error.captureStackTrace(this, /* top */ new.target);',
        ),
        errors: [{ messageId: 'uselessCapture' }],
      },
      {
        name: 'the call is reported as a whole',
        code: inConstructor('Error.captureStackTrace(this, new.target);'),
        errors: [{ messageId: 'uselessCapture', line: 1 }],
      },
    ],
  },
);
