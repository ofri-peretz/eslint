---
slug: mcp-oauth-authorization-url-scheme
opened: 2026-11-29
status: review
packages:
  - eslint-plugin-mcp-sdk-security
cases:
  - ILB-0213
---

# Intent — an MCP OAuth client never opens an unchecked authorization URL

**Status:** review · **Opened:** 2026-11-29 · **Owner:** @ofri-peretz

## What is wanted

`mcp-sdk-security/no-unchecked-authorization-url` reports an
`OAuthClientProvider.redirectToAuthorization(url)` that hands the URL (or a
string made only from it) to `open()`, a `child_process` call, or electron's
`shell.openExternal` with no scheme allowlist in the method.

## Why now

CVE-2025-6514 (CVSS 9.6) is the MCP ecosystem's most-cited client RCE: the
server names `authorization_endpoint`, and mcp-remote 0.0.5–0.1.14 opened it
verbatim. No rule in the plugin covered the client's OAuth path.

## Constraints

- Structural only: the method is found by the SDK interface name it
  implements, the URL by parameter position, the sinks by module binding.
  Never by a variable's name.
- An opaque call between the URL and the sink (a sanitizer) is abstained on.
  mcp-remote 0.1.15's bug was an incomplete sanitizer (userinfo left
  unencoded); judging a sanitizer's completeness is out of a structural
  rule's reach, so the rule does not claim 0.1.15.
- Gated on the file importing an MCP package; runs on ESLint and oxlint.

## Success criteria

- Fires on mcp-remote 0.1.14's `redirectToAuthorization` verbatim; silent on
  0.1.15 and 0.1.16.
- Fidelity model: 0 FP, 0 FN over its full domain.
- CWE-078 corpus fixture pair and registry case ILB-0213 pass.
