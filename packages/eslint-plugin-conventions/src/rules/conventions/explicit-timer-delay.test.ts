import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { explicitTimerDelay } from './explicit-timer-delay';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('explicit-timer-delay', explicitTimerDelay, {
  valid: [
    {
      name: 'accepts: with delay',
      code: 'setTimeout(f, 10);',
    },
    {
      name: 'accepts: other call',
      code: 'run(f);',
    },
    {
      name: 'accepts: no arguments',
      code: 'setTimeout();',
    },
    {
      name: 'accepts: spread',
      code: 'setTimeout(...a);',
    },
    {
      name: 'accepts: method on object',
      code: 'timer.setTimeout(f);',
    },
    {
      name: 'accepts: zero by default',
      code: 'setTimeout(f, 0);',
    },
    {
      name: 'accepts: never: omitted',
      code: 'setTimeout(f);',
      options: ['never'],
    },
    {
      name: 'accepts: never: extra args',
      code: 'setTimeout(f, 0, a);',
      options: ['never'],
    },
    {
      name: 'accepts: never: nonzero',
      code: 'setTimeout(f, 5);',
      options: ['never'],
    },
  ],
  invalid: [
    {
      name: 'reports: timeout',
      code: 'setTimeout(f);',
      errors: [{ messageId: 'missing' }],
    },
    {
      name: 'reports: interval on window',
      code: 'window.setInterval(f);',
      errors: [{ messageId: 'missing' }],
    },
    {
      name: 'reports: globalThis',
      code: 'globalThis["setTimeout"](f);',
      errors: [{ messageId: 'missing' }],
    },
    {
      name: 'reports: never: zero',
      code: 'setTimeout(f, 0);',
      options: ['never'],
      errors: [{ messageId: 'redundant' }],
    },
  ],
});
