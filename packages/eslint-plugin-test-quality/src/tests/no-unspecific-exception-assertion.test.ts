import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noUnspecificExceptionAssertion } from '../rules/no-unspecific-exception-assertion';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run(
  'no-unspecific-exception-assertion',
  noUnspecificExceptionAssertion,
  {
    valid: [
      {
        name: 'a named error class is specific',
        code: "import { expect, assert } from 'chai';\nit('a', () => { expect(f).to.throw(TypeError); });",
      },
      {
        name: 'passing the error to done keeps it',
        code: "it('a', (done) => { try { f(); } catch (e) { done(e); } });",
      },
      {
        name: 'throw outside a test',
        code: 'expect(f).to.throw();',
      },
      {
        name: 'a catch outside a test',
        code: 'try { f(); } catch (e) { done(); }',
      },
    ],
    invalid: [
      {
        name: 'throw() accepts any error',
        code: "import { expect, assert } from 'chai';\nit('a', () => { expect(f).to.throw(); });",
        errors: [{ messageId: 'anyError' }],
      },
      {
        name: 'throw(Error) accepts any error',
        code: "import { expect, assert } from 'chai';\nit('a', () => { expect(f).to.throw(Error); });",
        errors: [{ messageId: 'anyError' }],
      },
      {
        name: 'done() in a catch loses the error',
        code: "it('a', (done) => { try { f(); } catch (e) { done(); } });",
        errors: [{ messageId: 'swallowed' }],
      },
      {
        name: 'a should chain in a test',
        code: "it('a', () => { f.should.throw(); });",
        errors: [{ messageId: 'anyError' }],
      },
    ],
  },
);
