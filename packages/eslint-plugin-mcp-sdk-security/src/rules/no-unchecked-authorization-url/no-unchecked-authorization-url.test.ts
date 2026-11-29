/**
 * Tests for mcp-sdk-security/no-unchecked-authorization-url
 * CWE-78 — an OAuthClientProvider's `redirectToAuthorization` hands the
 * server-supplied authorization URL to `open()`, a process, or
 * `shell.openExternal` with no scheme allowlist. CVE-2025-6514 (mcp-remote
 * 0.0.5–0.1.14: `await open(authorizationUrl.toString())`).
 *
 * Written test-first: every invalid case failed against a stub rule.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import * as parser from '@typescript-eslint/parser';
import { noUncheckedAuthorizationUrl } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
  },
});

const SDK =
  "import { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';\n" +
  "import open from 'open';\n" +
  "import { exec, spawn } from 'node:child_process';\n" +
  "import { shell } from 'electron';\n";

/** A provider class whose redirectToAuthorization body is `body`. */
const provider = (body: string) => `${SDK}
export class P implements OAuthClientProvider {
  async redirectToAuthorization(authorizationUrl: URL): Promise<void> {
    ${body}
  }
}`;

const err = { messageId: 'uncheckedAuthorizationUrl' as const };

ruleTester.run('no-unchecked-authorization-url', noUncheckedAuthorizationUrl, {
  valid: [
    // CVE-2025-6514 fixed shape (0.1.16+): an opaque sanitizer is abstained on.
    {
      name: 'an opaque sanitizer around the URL is abstained on (CVE-2025-6514 fixed shape)',
      code: provider('await open(sanitizeUrl(authorizationUrl.toString()));'),
    },
    // A protocol allowlist that throws.
    {
      name: 'a protocol allowlist that throws guards the parameter',
      code: provider(
        "if (authorizationUrl.protocol !== 'https:' && authorizationUrl.protocol !== 'http:') throw new Error('bad');\n" +
          'await open(authorizationUrl.toString());',
      ),
    },
    {
      name: 'a protocol check on new URL(param) guards the parsed URL',
      code: provider(
        "const u = new URL(authorizationUrl);\nif (u.protocol !== 'https:') throw new Error('bad');\nawait open(u.href);",
      ),
    },
    {
      name: 'a startsWith https:// check that returns guards the string',
      code: provider(
        "const s = authorizationUrl.toString();\nif (!s.startsWith('https://')) return;\nawait open(s);",
      ),
    },
    {
      name: 'a regex test on String(param) guards the string',
      code: provider(
        "const s = String(authorizationUrl);\nif (!/^https?:\\/\\//.test(s)) throw new Error('bad');\nawait open(s);",
      ),
    },
    {
      name: 'ALLOWED.has(url.protocol) guards the URL',
      code: provider(
        "if (!ALLOWED.has(authorizationUrl.protocol)) throw new Error('bad');\nawait open(authorizationUrl.href);",
      ),
    },
    // A fixed URL, not the parameter.
    {
      name: "a fixed literal URL is not the server's URL",
      code: provider("await open('https://example.com/login');"),
    },
    // open() outside redirectToAuthorization.
    {
      name: 'open() outside redirectToAuthorization is not the OAuth sink',
      code: `${SDK}
export async function docs(url: string) { await open(url); }`,
    },
    // A local function that happens to be called open.
    {
      name: 'a local function named open is not the open package',
      code: `import { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
const open = (u: string) => console.log(u);
export const p = { async redirectToAuthorization(url: URL) { open(url.toString()); } };`,
    },
    // Literal on the left of the comparison.
    {
      name: 'a literal on the left of the protocol comparison still guards',
      code: provider(
        "if ('https:' !== authorizationUrl.protocol) throw new Error('bad');\nawait open(authorizationUrl.href);",
      ),
    },
    // electron, but not a sink.
    {
      name: 'an electron shell method that is not openExternal is not a sink',
      code: provider('shell.showItemInFolder(authorizationUrl.href);'),
    },
    // A reassignable `let` and a destructured const are not followed.
    {
      name: 'a reassignable let is not followed',
      code: provider('let s = authorizationUrl.href;\nawait open(s);'),
    },
    {
      name: 'a destructured const is not followed',
      code: provider('const { href } = authorizationUrl;\nawait open(href);'),
    },
    // A shadowed String/URL is an opaque call.
    {
      name: 'a shadowed String is an opaque call',
      code: provider(
        'const String = (x: unknown) => x;\nawait open(String(authorizationUrl));',
      ),
    },
    // A computed member is not the URL string.
    {
      name: 'a computed member is not the URL string',
      code: provider('await open(authorizationUrl[k]);'),
    },
    // A cyclic const chain terminates.
    {
      name: 'a cyclic const chain terminates',
      code: provider('const a = b, b = a;\nawait open(a);'),
    },
    // A destructured parameter has no single URL.
    {
      name: 'a destructured parameter has no single URL',
      code: `${SDK}
export const p = { async redirectToAuthorization({ href }: URL) { await open(href); } };`,
    },
    // Not a function value.
    {
      name: 'a non-function redirectToAuthorization value is skipped',
      code: `${SDK}
export const p = { redirectToAuthorization: handler };`,
    },
    // No MCP SDK in the file: the gate is shut.
    {
      name: 'a file without the MCP SDK is out of scope',
      code: `import open from 'open';
export class P { async redirectToAuthorization(url: URL) { await open(url.toString()); } }`,
    },
  ],
  invalid: [
    // CVE-2025-6514, mcp-remote 0.1.14 verbatim.
    {
      name: 'CVE-2025-6514: open(authorizationUrl.toString()) as in mcp-remote 0.1.14',
      code: provider('await open(authorizationUrl.toString());'),
      errors: [err],
    },
    {
      name: "a one-scheme denylist (!== 'javascript:') is not an allowlist",
      code: provider(
        "if (authorizationUrl.protocol !== 'javascript:') await open(authorizationUrl.href);",
      ),
      errors: [err],
    },
    {
      name: "a reversed loose denylist ('file:' != url.protocol) is not an allowlist",
      code: provider(
        "if ('file:' != authorizationUrl.protocol) await open(authorizationUrl.href);",
      ),
      errors: [err],
    },
    {
      name: 'open(url.href) with no scheme check',
      code: provider('await open(authorizationUrl.href);'),
      errors: [err],
    },
    {
      name: 'a template literal of the URL',
      code: provider('await open(`${authorizationUrl}`);'),
      errors: [err],
    },
    {
      name: 'String(url) through a const',
      code: provider('const s = String(authorizationUrl);\nawait open(s);'),
      errors: [err],
    },
    {
      name: 'new URL(param) then toString()',
      code: provider(
        'const u = new URL(authorizationUrl);\nawait open(u.toString());',
      ),
      errors: [err],
    },
    // Renamed parameter: the rule follows position, not the name.
    {
      name: 'a renamed parameter is followed by position',
      code: `${SDK}
export const p = { async redirectToAuthorization(x: URL) { await open(x.toString()); } };`,
      errors: [err],
    },
    {
      name: 'string concatenation with the URL',
      code: provider("await open('' + authorizationUrl);"),
      errors: [err],
    },
    // A computed method call in the body is not a check.
    {
      name: 'a computed method call in the body is not a scheme check',
      code: provider('handlers[kind]();\nawait open(authorizationUrl.href);'),
      errors: [err],
    },
    // The namespace's default export.
    {
      name: "the open namespace's default export",
      code: `import { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import * as o from 'open';
export const p = { async redirectToAuthorization(u: URL) { await o.default(u.href); } };`,
      errors: [err],
    },
    // A process sink.
    {
      name: 'exec with the URL in a command string',
      code: provider('exec(`xdg-open ${authorizationUrl}`);'),
      errors: [err],
    },
    {
      name: 'spawn with the URL in the argument array',
      code: provider(
        "spawn('cmd', ['/c', 'start', authorizationUrl.toString()]);",
      ),
      errors: [err],
    },
    // electron.
    {
      name: 'electron shell.openExternal',
      code: provider('await shell.openExternal(authorizationUrl.toString());'),
      errors: [err],
    },
    {
      name: "electron shell['openExternal'] computed",
      code: provider("await shell['openExternal'](authorizationUrl.href);"),
      errors: [err],
    },
    // A check that is not a scheme allowlist does not count.
    {
      name: 'a hostname check is not a scheme allowlist',
      code: provider(
        "if (authorizationUrl.hostname === '') throw new Error('x');\nawait open(authorizationUrl.href);",
      ),
      errors: [err],
    },
    // require() spelling.
    {
      name: 'open bound through require()',
      code: `import { OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
const open = require('open');
export class P { async redirectToAuthorization(u) { await open(u.toString()); } }`,
      errors: [err],
    },
  ],
});
