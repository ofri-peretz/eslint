/**
 * `checkServerIdentity` attached by assignment (sonarjs/unverified-hostname):
 * `agent.checkServerIdentity = () => undefined` stubs hostname verification out
 * exactly as the object-literal spelling does.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { noDisabledCertificateValidation } from './index';

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});

const noop = [{ messageId: 'noopHostnameVerification' as const }];

ruleTester.run(
  'no-disabled-certificate-validation (assigned override)',
  noDisabledCertificateValidation,
  {
    valid: [
      {
        name: 'delegating assignment can return the library Error',
        code: 'agent.checkServerIdentity = (h, c) => tls.checkServerIdentity(h, c);',
      },
      {
        name: 'a block that returns the delegated result',
        code: 'options.checkServerIdentity = function (h, c) { const err = tls.checkServerIdentity(h, c); if (err) return err; };',
      },
      {
        name: 'a block that throws on a mismatch',
        code: 'socket.checkServerIdentity = (h, c) => { throw new Error(h); };',
      },
      {
        name: 'a named verifier is opaque',
        code: 'agent.checkServerIdentity = verifyPeer;',
      },
      {
        name: 'a compound assignment is not an override',
        code: 'agent.checkServerIdentity ||= (h, c) => undefined;',
      },
      {
        name: 'a different property being assigned',
        code: 'agent.checkIdentity = () => undefined;',
      },
    ],
    invalid: [
      {
        name: 'arrow returning undefined',
        code: 'agent.checkServerIdentity = () => undefined;',
        errors: noop,
      },
      {
        name: 'arrow returning a boolean',
        code: 'agent.checkServerIdentity = (host, cert) => true;',
        errors: noop,
      },
      {
        name: 'block with no return',
        code: 'options.checkServerIdentity = function (h, c) { log(h); };',
        errors: noop,
      },
      {
        name: 'block returning a literal',
        code: 'options.checkServerIdentity = (h, c) => { return undefined; };',
        errors: noop,
      },
      {
        name: 'a computed property name spelling',
        code: "agent['checkServerIdentity'] = () => undefined;",
        errors: noop,
      },
      {
        name: 'an override inside an override reports the inner one',
        code: 'a.checkServerIdentity = (h) => { b.checkServerIdentity = () => undefined; return tls.checkServerIdentity(h); };',
        errors: noop,
      },
    ],
  },
);
