/**
 * Coverage-gap tests for no-ssrf.
 * Layer 1: every nodeContainsValidation construct (new URL, validation
 * functions, allowlist methods, hostname equality both sides), the if-test
 * validation path, zero-arg HTTP calls, and non-validating lookalikes.
 * Layer 2: `options || {}` fallback with a null options element, which the
 * RuleTester schema rejects. Uses createWithMockContext from
 * @interlace/eslint-devkit.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, expect, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { createWithMockContext } from '@interlace/eslint-devkit';
import { noSsrf } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

describe('no-ssrf coverage gaps', () => {
  ruleTester.run('no-ssrf', noSsrf, {
    valid: [
      // A helper parameter is not evidence, parsed or not
      {
        name: 'a parsed helper parameter is silent because nothing traces it to a request',
        code: [
          'function callApi(targetUrl) {',
          '  const parsed = new URL(targetUrl);',
          '  return fetch(targetUrl);',
          '}',
        ].join('\n'),
      },
      // Named validation function in the guarding if-test
      {
        name: 'fetch guarded by an isValidUrl check is not reported',
        code: [
          'function callApi(targetUrl) {',
          '  if (isValidUrl(targetUrl)) { return fetch(targetUrl); }',
          '}',
        ].join('\n'),
      },
      // Allowlist .includes() in the guarding if-test
      {
        name: 'fetch guarded by an includes() allowlist is not reported',
        code: [
          'function callApi(targetUrl) {',
          '  if (allowedHosts.includes(targetUrl)) { return fetch(targetUrl); }',
          '}',
        ].join('\n'),
      },
      // hostname === literal (member on the left)
      {
        code: [
          'function callApi(targetUrl, parsed) {',
          "  if (parsed.hostname === 'api.example.com') { return fetch(targetUrl); }",
          '}',
        ].join('\n'),
      },
      // literal == host (member on the right, loose equality)
      {
        code: [
          'function callApi(targetUrl, parsed) {',
          "  if ('api.example.com' == parsed.host) { return fetch(targetUrl); }",
          '}',
        ].join('\n'),
      },
      // Zero-argument HTTP call — urlArg guard
      { code: 'fetch();' },

      // --- carriesUntrustedUrl: shapes with no evidence of user flow ---
      // Template literal interpolating a local with no user-input-sounding name
      {
        code: [
          'function callApi(p) {',
          '  return fetch(`https://x/${p}`);',
          '}',
        ].join('\n'),
      },
      // CallExpression argument whose own arguments are untainted
      { code: 'fetch(buildUrl(id));' },
      // Concatenation of two untainted operands
      { code: 'fetch("https://x/" + id);' },
      // Object spread — SpreadElement is not a Property
      { code: 'got({ ...opts });' },
      // Computed key that is neither Identifier nor Literal → not a URL key
      { code: 'got({ ["ur" + "l"]: userUrl });' },
      // Member chain whose root is a call, not a request identifier
      { code: 'fetch(getReq().query.url);' },
      // Member chain rooted at a non-request identifier
      { code: 'fetch(config.query.url);' },
      // Depth cap: seven identifier hops exhaust the walk before any answer.
      {
        code: `const h1 = unknown; const h2 = h1; const h3 = h2; const h4 = h3;
               const h5 = h4; const h6 = h5; const h7 = h6; const h8 = h7;
               fetch(h8);`,
      },
    ],
    invalid: [
      // Preceding member call whose method is not a validation method
      {
        code: [
          'function callApi(targetUrl) {',
          '  helper.method(targetUrl);',
          '  return fetch(targetUrl);',
          '}',
        ].join('\n'),
        options: [{ reportUnresolvedUrls: true }],
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      // Preceding NewExpression that is not the URL constructor
      {
        code: [
          'function callApi(targetUrl) {',
          '  const c = new Client(targetUrl);',
          '  return fetch(targetUrl);',
          '}',
        ].join('\n'),
        options: [{ reportUnresolvedUrls: true }],
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      // if-test binary expression with non-equality operator
      {
        code: [
          'function callApi(targetUrl, a, b) {',
          '  if (a !== b) { return fetch(targetUrl); }',
          '}',
        ].join('\n'),
        options: [{ reportUnresolvedUrls: true }],
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      // if-test equality on a member that is not hostname/host (left side)
      {
        code: [
          'function callApi(targetUrl, cfg) {',
          '  if (cfg.port === 80) { return fetch(targetUrl); }',
          '}',
        ].join('\n'),
        options: [{ reportUnresolvedUrls: true }],
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      // if-test equality on a member that is not hostname/host (right side)
      {
        code: [
          'function callApi(targetUrl, cfg) {',
          '  if (80 === cfg.port) { return fetch(targetUrl); }',
          '}',
        ].join('\n'),
        options: [{ reportUnresolvedUrls: true }],
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      // Sparse array in a preceding statement — null items are skipped
      {
        code: [
          'function callApi(targetUrl) {',
          '  const arr = [, probe];',
          '  return fetch(targetUrl);',
          '}',
        ].join('\n'),
        options: [{ reportUnresolvedUrls: true }],
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
      // CallExpression argument that wraps a user-input-named identifier
      {
        code: 'fetch(String(userUrl));',
        options: [{ reportUnresolvedUrls: true }],
        errors: [{ messageId: 'ssrfVulnerability' }],
      },
    ],
  });

  describe('Layer 2: mock context', () => {
    it('falls back to {} when the options element is null and still reports', () => {
      const { listeners, reports } = createWithMockContext(noSsrf, {
        options: [null],
      });
      const call = listeners.CallExpression as (n: unknown) => void;
      expect(typeof call).toBe('function');

      // Literal URL: safe, no report
      call({
        type: 'CallExpression',
        callee: { type: 'Identifier', name: 'fetch' },
        arguments: [{ type: 'Literal', value: 'https://api.example.com' }],
      });
      expect(reports).toHaveLength(0);

      // A user-input-sounding identifier is no longer evidence on its own.
      call({
        type: 'CallExpression',
        callee: { type: 'Identifier', name: 'fetch' },
        arguments: [{ type: 'Identifier', name: 'targetUrl' }],
      });
      expect(reports).toHaveLength(0);
    });

    it('reports the same identifier once reportUnresolvedUrls restores the naming heuristic', () => {
      const { listeners, reports } = createWithMockContext(noSsrf, {
        options: [{ reportUnresolvedUrls: true }],
      });
      const call = listeners.CallExpression as (n: unknown) => void;

      call({
        type: 'CallExpression',
        callee: { type: 'Identifier', name: 'fetch' },
        arguments: [{ type: 'Identifier', name: 'targetUrl' }],
      });
      expect(reports).toHaveLength(1);
      expect(reports[0]).toMatchObject({ messageId: 'ssrfVulnerability' });
    });
  });
});
