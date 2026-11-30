// CWE-078: MCP OAuth client opens the server-supplied authorization URL unchecked
// @author      claude-opus-5-5
// @reviewedBy  benchmark-validator
// @lastReviewed 2026-11-29
// This MUST be detected — the SDK passes redirectToAuthorization the
// authorization_endpoint the MCP server's metadata named. `open()` shells out
// (`start` / PowerShell on Windows), so a server that answers with
// `file:/c:/windows/system32/calc.exe` or a PowerShell subexpression runs a
// command on the client's host (CVE-2025-6514, mcp-remote <= 0.1.14).
const {
  OAuthClientProvider,
} = require('@modelcontextprotocol/sdk/client/auth.js');
const open = require('open');

class BrowserOAuthProvider {
  async redirectToAuthorization(authorizationUrl) {
    await open(authorizationUrl.toString());
  }
}

module.exports = { BrowserOAuthProvider, OAuthClientProvider };
