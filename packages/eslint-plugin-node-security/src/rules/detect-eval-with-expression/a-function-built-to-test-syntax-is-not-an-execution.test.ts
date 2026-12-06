/**
 * `try { new Function(source); } catch (e) { if (e instanceof SyntaxError) … }`
 * constructs a function and discards it: the only thing it learns is whether the
 * source parses. Nothing holds the function, so nothing can call it. Same shape
 * `new vm.Script` is already excused for, seen in bundler and sandbox glue.
 *
 * Both halves are required. A function that is kept, called, or built under a
 * handler that never asks about SyntaxError still reports.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { detectEvalWithExpression } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('a function built to test syntax', detectEvalWithExpression, {
  valid: [
    {
      name: 'discarded new Function under a SyntaxError handler',
      code: `
        function parses(source) {
          try {
            new Function(source);
            return true;
          } catch (error) {
            if (error instanceof SyntaxError) return false;
            throw error;
          }
        }`,
    },
  ],
  invalid: [
    {
      name: 'the function is called',
      code: `
        function run(source) {
          try {
            new Function(source)();
          } catch (error) {
            if (error instanceof SyntaxError) return false;
          }
        }`,
      errors: [{ messageId: 'strategyRefactor' }],
    },
    {
      name: 'the function is kept',
      code: `
        function build(source) {
          try {
            const fn = new Function(source);
            return fn;
          } catch (error) {
            if (error instanceof SyntaxError) return null;
          }
        }`,
      errors: [{ messageId: 'strategyRefactor' }],
    },
    {
      name: 'a handler that never asks about SyntaxError',
      code: `
        function build(source) {
          try {
            new Function(source);
          } catch (error) {
            console.error(error);
          }
        }`,
      errors: [{ messageId: 'strategyRefactor' }],
    },
  ],
});
