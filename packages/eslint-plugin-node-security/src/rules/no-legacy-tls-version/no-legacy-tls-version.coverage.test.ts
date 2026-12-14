/**
 * Coverage-gap tests for no-legacy-tls-version: option grammar.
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

describe('no-legacy-tls-version coverage gaps', () => {
  ruleTester.run('no-legacy-tls-version', noLegacyTlsVersion, {
    valid: [
      {
        name: 'TLSv1.2 and TLSv1.3 are not legacy',
        code: "import tls from 'tls'; tls.connect({ minVersion: 'TLSv1.2', maxVersion: 'TLSv1.3' });",
      },
      {
        name: 'a numeric version is not a protocol name',
        code: "import tls from 'tls'; tls.connect({ minVersion: 1 });",
      },
      {
        name: 'tls.TLSSocket is built with new and a non-legacy option',
        code: "import tls from 'tls'; new tls.TLSSocket(sock, { minVersion: 'TLSv1.3' });",
      },
    ],
    invalid: [
      {
        name: 'SSLv3 as a minVersion string',
        code: "import tls from 'tls'; tls.connect({ minVersion: 'SSLv3' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
      {
        name: 'a server-only legacy method',
        code: "import tls from 'tls'; tls.createServer({ secureProtocol: 'TLSv1_server_method' });",
        errors: [{ messageId: 'legacyTlsVersion' }],
      },
    ],
  });
});
