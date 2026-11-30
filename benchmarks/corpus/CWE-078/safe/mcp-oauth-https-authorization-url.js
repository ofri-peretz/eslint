// CWE-078: MCP OAuth client allowlists the authorization URL's scheme
// @author      claude-opus-5-5
// @reviewedBy  benchmark-validator
// @lastReviewed 2026-11-29
// This must NOT be detected — the URL is parsed and refused unless its
// protocol is https:, so a file: or crafted-scheme endpoint never reaches
// `open()`.
const {
  OAuthClientProvider,
} = require('@modelcontextprotocol/sdk/client/auth.js');
const open = require('open');

class BrowserOAuthProvider {
  async redirectToAuthorization(authorizationUrl) {
    const url = new URL(authorizationUrl);
    if (url.protocol !== 'https:')
      throw new Error('refusing a non-https authorization URL');
    await open(url.href);
  }
}

module.exports = { BrowserOAuthProvider, OAuthClientProvider };
