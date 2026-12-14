/**
 * Tests for no-legacy-tls-version (CWE-327)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noLegacyTlsVersion } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('no-legacy-tls-version', () => {
  ruleTester.run('no-legacy-tls-version', noLegacyTlsVersion, {
    valid: [
      {
        name: 'TLS 1.2 floor',
        code: "import tls from 'tls'; tls.connect({ minVersion: 'TLSv1.2' });",
      },
      {
        name: 'TLS 1.3',
        code: "import https from 'https'; https.request({ minVersion: 'TLSv1.3', maxVersion: 'TLSv1.3' });",
      },
      {
        name: 'a version the rule cannot read is silence',
        code: "import tls from 'tls'; tls.connect({ minVersion: version });",
      },
      {
        name: 'no version setting is not a finding',
        code: "import tls from 'tls'; tls.connect({ host: 'a.example', port: 443 });",
      },
      {
        name: 'a negotiating secureProtocol',
        code: "import tls from 'tls'; tls.createSecureContext({ secureProtocol: 'TLSv1_2_method' }); tls.createSecureContext({ secureProtocol: 'SSLv23_method' });",
      },
      {
        name: 'a spread can replace the version',
        code: "import tls from 'tls'; tls.connect({ minVersion: 'TLSv1', ...opts });",
      },
      {
        name: 'the same key on a call that is not tls',
        code: "import other from 'other'; other.connect({ minVersion: 'TLSv1' });",
      },
      {
        name: 'an unresolved callee',
        code: "connect({ minVersion: 'TLSv1' });",
      },
      {
        name: 'a non-object argument',
        code: "import tls from 'tls'; tls.connect(443, 'a.example', opts);",
      },
    ],
    invalid: [
      {
        name: 'a spread before the key does not hide it',
        code: "import tls from 'tls'; tls.connect({ ...opts, minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'minVersion TLSv1',
        code: "import tls from 'tls'; tls.connect({ minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'minVersion TLSv1.1',
        code: "import tls from 'tls'; tls.createServer({ minVersion: 'TLSv1.1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'maxVersion below 1.2',
        code: "import tls from 'tls'; tls.connect({ maxVersion: 'TLSv1.1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'secureProtocol SSLv3_method',
        code: "import https from 'https'; https.request({ secureProtocol: 'SSLv3_method' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'secureProtocol TLSv1_method and TLSv1_1_method',
        code: "import tls from 'tls'; tls.connect({ secureProtocol: 'TLSv1_method' }); tls.connect({ secureProtocol: 'TLSv1_1_client_method' });",
        errors: [
          { messageId: 'legacyTlsVersion' },
          { messageId: 'legacyTlsVersion' },
        ],
      },
      {
        name: 'two options in one object',
        code: "import tls from 'tls'; tls.connect({ minVersion: 'TLSv1', secureProtocol: 'TLSv1_method' });",
        errors: [
          { messageId: 'legacyTlsVersion' },
          { messageId: 'legacyTlsVersion' },
        ],
      },
      {
        name: 'a const-held version',
        code: "import tls from 'tls'; const V = 'TLSv1'; tls.connect({ minVersion: V });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'an options object held in a const',
        code: "import tls from 'tls'; const opts = { minVersion: 'TLSv1' }; tls.connect(opts);",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'options as a later argument',
        code: "import https from 'https'; https.get('https://a.example', { minVersion: 'TLSv1' }, cb);",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'new https.Agent',
        code: "import https from 'https'; new https.Agent({ minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'http2.connect',
        code: "import http2 from 'http2'; http2.connect('https://a.example', { minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'named import',
        code: "import { connect } from 'tls'; connect({ minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'renamed import with a node: specifier',
        code: "import { request as req } from 'node:https'; req({ minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'namespace import',
        code: "import * as tls from 'node:tls'; tls.connect({ minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'required whole module',
        code: "const tls = require('tls'); tls.connect({ minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'destructured require',
        code: "const { connect } = require('node:tls'); connect({ minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'bracket access',
        code: "import tls from 'tls'; tls['connect']({ minVersion: 'TLSv1' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
    ],
  });
});
