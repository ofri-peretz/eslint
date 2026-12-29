/**
 * @fileoverview Tests for no-disabled-certificate-validation
 */

import { RuleTester } from '@typescript-eslint/rule-tester';
import { noDisabledCertificateValidation } from './index';

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

ruleTester.run(
  'no-disabled-certificate-validation',
  noDisabledCertificateValidation,
  {
    valid: [
      // Proper SSL configuration
      {
        name: 'certificate validation left on',
        code: 'const options = { rejectUnauthorized: true }',
      },
      { name: 'strictSSL left on', code: 'const config = { strictSSL: true }' },
      { name: 'verify left on', code: 'const settings = { verify: true }' },
      // Non-SSL code
      { name: 'no TLS options object at all', code: 'const x = 1' },

      // ── checkServerIdentity that can still report a mismatch ──────────────
      // Corpus lock: benchmarks/corpus/CWE-295/safe/
      //              tls-checkserveridentity-validates.js
      {
        name: 'a checkServerIdentity that returns the library error or its own',
        code: `
        tls.connect({
          host,
          port: 443,
          checkServerIdentity: (hostname, cert) => {
            const err = tls.checkServerIdentity(hostname, cert);
            if (err) return err;
            if (hostname !== 'api.internal.example') {
              return new Error('unexpected host: ' + hostname);
            }
            return undefined;
          },
        });
      `,
      },
      // Corpus lock: benchmarks/corpus/CWE-295/safe/tls-default-verification.js
      {
        name: 'default verification when no TLS option is set',
        code: "https.request({ host, path: '/secret', method: 'GET' }, onRes)",
      },
      // Delegation as a single expression.
      {
        name: 'checkServerIdentity delegating to the default check',
        code: 'tls.connect({ checkServerIdentity: (h, c) => tls.checkServerIdentity(h, c) })',
      },
      // Throwing is reporting.
      {
        name: 'a checkServerIdentity that throws can still report a mismatch',
        code: "tls.connect({ checkServerIdentity: function (h, c) { throw new Error('nope'); } })",
      },
      // A named reference is opaque — guessing would be reporting without evidence.
      {
        name: 'a named checkServerIdentity reference is opaque and left alone',
        code: 'tls.connect({ checkServerIdentity: verifyPeer })',
      },
      // Not a `checkServerIdentity` property at all.
      { code: 'tls.connect({ onError: () => undefined })' },
      { code: 'tls.connect({ [dynamicKey]: () => undefined })' },
      // A `return` outside any checkServerIdentity must not be attributed to one.
      { code: "function f() { return new Error('x'); }" },
      { code: "function f() { throw new Error('x'); }" },
    ],

    invalid: [
      // Disabled certificate validation
      {
        name: 'rejectUnauthorized false accepts any certificate',
        code: 'const options = { rejectUnauthorized: false }',
        errors: [{ messageId: 'violationDetected' }],
      },
      {
        code: 'https.request({ strictSSL: false })',
        errors: [{ messageId: 'violationDetected' }],
      },
      {
        name: 'an object literal with verify: false is reported',
        code: 'const config = { verify: false }',
        errors: [{ messageId: 'violationDetected' }],
      },
      // Environment variable disable
      {
        code: "process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'",
        errors: [{ messageId: 'violationDetected' }],
      },

      // ── checkServerIdentity stubbed out ───────────────────────────────────
      // Corpus lock: benchmarks/corpus/CWE-295/vulnerable/
      //              tls-checkserveridentity-noop.js
      {
        code: `
        tls.connect({
          host,
          port: 443,
          checkServerIdentity: () => undefined,
        });
      `,
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
      {
        code: 'tls.connect({ checkServerIdentity: () => null })',
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
      {
        code: 'tls.connect({ checkServerIdentity: () => void 0 })',
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
      {
        code: 'tls.connect({ checkServerIdentity: () => {} })',
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
      {
        code: 'tls.connect({ checkServerIdentity: function () { return; } })',
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
      {
        code: 'tls.connect({ checkServerIdentity: function (h, c) { log(h); return undefined; } })',
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
      {
        code: 'tls.connect({ checkServerIdentity: (h, c) => { return true; } })',
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
      // A nested property that is not the open checkServerIdentity must not pop
      // the stack out from under it.
      {
        code: "tls.connect({ checkServerIdentity: () => { emit({ level: 'debug' }); } })",
        errors: [{ messageId: 'noopHostnameVerification' }],
      },
    ],
  },
);

// A certificate check relaxed in a TEST file.
//
// An integration test that points at a local server with a self-signed
// certificate has no other way to talk to it. Verified on
// mariadb-corporation/mariadb-connector-nodejs: 41 findings between this rule
// and its sibling, every single one under `test/`.
ruleTester.run(
  'no-disabled-certificate-validation - test files',
  noDisabledCertificateValidation,
  {
    valid: [
      {
        code: `const opts = { ssl: { rejectUnauthorized: false } };`,
        filename: 'test/integration/auth-plugin.test.js',
      },
    ],
    invalid: [
      // Production code is untouched.
      {
        code: `const opts = { ssl: { rejectUnauthorized: false } };`,
        filename: 'lib/connection.js',
        errors: 1,
      },
    ],
  },
);

ruleTester.run(
  'no-disabled-certificate-validation (TypeScript wrappers on process.env)',
  noDisabledCertificateValidation,
  {
    valid: [
      {
        name: 'a cast process.env set to 1 keeps verification on',
        code: "(process.env as any).NODE_TLS_REJECT_UNAUTHORIZED = '1';",
      },
    ],
    invalid: [
      {
        name: 'an as-cast on process.env is the same environment write',
        code: "(process.env as any).NODE_TLS_REJECT_UNAUTHORIZED = '0';",
        errors: 1,
      },
      {
        name: 'an angle-bracket assertion on process.env is the same environment write',
        code: "(<any>process.env).NODE_TLS_REJECT_UNAUTHORIZED = '0';",
        errors: 1,
      },
      {
        name: 'a satisfies clause on process.env is the same environment write',
        code: "(process.env satisfies object as any)['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';",
        errors: 1,
      },
      {
        name: 'a non-null assertion on process.env is the same environment write',
        code: 'process.env!.NODE_TLS_REJECT_UNAUTHORIZED = 0;',
        errors: 1,
      },
    ],
  },
);
