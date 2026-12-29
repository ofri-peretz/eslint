<p align="center">
  <a href="https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="90" /></picture></a>
  &nbsp;&nbsp;
  <a href="https://modelcontextprotocol.io" target="_blank"><img src="https://eslint.interlace.tools/logos/mcp.svg" alt="Model Context Protocol" height="90" /></a>
  &nbsp;&nbsp;
  <a href="https://oxc.rs" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/oxlint-dark.svg"><img src="https://eslint.interlace.tools/logos/oxlint-light.svg" alt="oxlint" height="90" /></picture></a>
</p>

<p align="center">
  Security rules for <a href="https://www.npmjs.com/package/@modelcontextprotocol/sdk">@modelcontextprotocol/sdk</a> — the Model Context Protocol SDK.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/oxlint-plugin-mcp-sdk-security" target="_blank"><img src="https://img.shields.io/npm/v/oxlint-plugin-mcp-sdk-security.svg" alt="NPM Version" /></a>
  <a href="https://www.npmjs.com/package/oxlint-plugin-mcp-sdk-security" target="_blank"><img src="https://img.shields.io/npm/dm/oxlint-plugin-mcp-sdk-security.svg" alt="NPM Downloads" /></a>
  <a href="https://packagephobia.com/result?p=oxlint-plugin-mcp-sdk-security" target="_blank"><img src="https://badgen.net/packagephobia/install/oxlint-plugin-mcp-sdk-security" alt="Install Size" /></a>
  <a href="https://opensource.org/licenses/MIT" target="_blank"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="Package License" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/ofri-peretz/eslint" target="_blank"><img src="https://api.securityscorecards.dev/projects/github.com/ofri-peretz/eslint/badge" alt="OpenSSF Scorecard" /></a>
</p>

## Description

`oxlint-plugin-mcp-sdk-security` is the [oxlint](https://oxc.rs/docs/guide/usage/linter/js-plugins) and [Vite+](https://viteplus.dev/guide/lint) name for [`eslint-plugin-mcp-sdk-security`](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security). It carries the same rules under the same IDs (`mcp-sdk-security/<rule>`), always at the same version, because it re-exports that package rather than copying it. Installing it does not install ESLint.

## Covered natively by oxlint

None of these 16 rules has an oxlint built-in equivalent. Every rule here is new to oxlint.

- **Why** — a linter nobody reads protects nothing. We would rather miss a finding
  than spend your attention on one that was never real.
- **How** — evidence, not names. A rule fires on what the code _does_, resolved
  through the AST and ESLint's own scope analysis.
- **What** — every finding carries its fix, in prose for a human and as structured
  JSON for an agent. Security rules add a CWE mapping and, where assigned, a CVSS score.

That trade costs recall, and we measure it:
[methodology](https://github.com/ofri-peretz/eslint/blob/main/BENCHMARK-METHODOLOGY.md)
· [results](https://github.com/ofri-peretz/eslint/blob/main/BENCHMARK-RESULTS.md)
· [a false positive is a bug](https://github.com/ofri-peretz/eslint/issues).

## Getting Started

```bash
npm install oxlint-plugin-mcp-sdk-security --save-dev
```

### Vite+

```ts
// vite.config.ts
import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: {
    jsPlugins: ['oxlint-plugin-mcp-sdk-security'],
    rules: {
      'mcp-sdk-security/no-code-injection-in-tool': 'error',
      'mcp-sdk-security/no-command-injection-in-tool': 'error',
      'mcp-sdk-security/no-credential-leak-in-tool': 'error',
      'mcp-sdk-security/no-path-traversal-in-tool': 'error',
      'mcp-sdk-security/no-predictable-session-id': 'error',
      'mcp-sdk-security/no-shared-stateless-transport': 'error',
      'mcp-sdk-security/no-sql-injection-in-tool': 'error',
      'mcp-sdk-security/no-ssrf-in-tool': 'error',
      'mcp-sdk-security/no-tool-description-injection': 'error',
      'mcp-sdk-security/no-unchecked-authorization-url': 'error',
      'mcp-sdk-security/no-untrusted-stdio-command': 'error',
      'mcp-sdk-security/no-untrusted-tool-metadata-in-prompt': 'error',
      'mcp-sdk-security/no-unvalidated-tool-args': 'error',
      'mcp-sdk-security/require-http-transport-hardening': 'error',
      'mcp-sdk-security/require-tool-input-schema': 'error',
    },
  },
});
```

### oxlint

```json
{
  "jsPlugins": ["oxlint-plugin-mcp-sdk-security"],
  "rules": {
    "mcp-sdk-security/no-code-injection-in-tool": "error",
    "mcp-sdk-security/no-command-injection-in-tool": "error",
    "mcp-sdk-security/no-credential-leak-in-tool": "error",
    "mcp-sdk-security/no-path-traversal-in-tool": "error",
    "mcp-sdk-security/no-predictable-session-id": "error",
    "mcp-sdk-security/no-shared-stateless-transport": "error",
    "mcp-sdk-security/no-sql-injection-in-tool": "error",
    "mcp-sdk-security/no-ssrf-in-tool": "error",
    "mcp-sdk-security/no-tool-description-injection": "error",
    "mcp-sdk-security/no-unchecked-authorization-url": "error",
    "mcp-sdk-security/no-untrusted-stdio-command": "error",
    "mcp-sdk-security/no-untrusted-tool-metadata-in-prompt": "error",
    "mcp-sdk-security/no-unvalidated-tool-args": "error",
    "mcp-sdk-security/require-http-transport-hardening": "error",
    "mcp-sdk-security/require-tool-input-schema": "error"
  }
}
```

These are the rules the plugin recommends (💼 in the table below).

### ESLint

Install [`eslint-plugin-mcp-sdk-security`](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security) instead. It has the same rules, plus presets for ESLint's flat config.

## 📦 Compatibility

| Package | Version                                                          |
| :------ | :--------------------------------------------------------------- |
| oxlint  | verified on `1.96.0`: CI loads every rule ID through `jsPlugins` |
| Vite+   | `lint.jsPlugins` in `vite.config.ts`                             |
| Node.js | `>=22.13.0`                                                      |

## Rules

**Legend**

| Icon | Description                                                               |
| :--: | :------------------------------------------------------------------------ |
|  💼  | **Recommended**: Included in the recommended preset.                      |
|  ⚠️  | **Warns**: Set to warn in recommended preset.                             |
|  🔧  | **Auto-fixable**: Automatically fixable by the `--fix` CLI option.        |
|  💡  | **Suggestions**: Providing code suggestions in IDE.                       |
|  🚫  | **Deprecated**: This rule is deprecated.                                  |
|  🟢  | **Type-unaware**: AST-only, runs in oxlint JS-plugin tier.                |
|  🟡  | **Type-aware (refining)**: pure-AST primary path; types refine precision. |
|  🟠  | **Type-aware (graceful)**: requires TS program; silent without it.        |

| Rule                                                                                                                                                                                                                                      |   CWE    |  OWASP   | CVSS | Description                                                                                                  | 🧠  | 💼  | ⚠️  | 🔧  | 💡  | 🚫  |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: | :------: | :--: | :----------------------------------------------------------------------------------------------------------- | :-: | :-: | :-: | :-: | :-: | :-: |
| [no-code-injection-in-tool](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-code-injection-in-tool?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                       |  CWE-95  | A03:2021 |      | Disallow an MCP tool argument reaching eval, new Function or a vm context as code.                           | 🟢  | 💼  |     |     |     |     |
| [no-command-injection-in-tool](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-command-injection-in-tool?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                 |  CWE-78  | A03:2021 |      | Disallow an MCP tool argument choosing the command a child_process call runs.                                | 🟢  | 💼  |     |     |     |     |
| [no-credential-leak-in-tool](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-credential-leak-in-tool?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                     | CWE-200  | A01:2021 |      | Disallow an MCP tool returning the server's environment or the caller's token, or forwarding that token ups… | 🟢  | 💼  |     |     |     |     |
| [no-duplicate-tool-name](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-duplicate-tool-name?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                             | CWE-694  | A04:2021 |      | Disallow registering or listing two MCP tools with the same name on one server.                              | 🟢  |     | ⚠️  |     |     |     |
| [no-path-traversal-in-tool](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-path-traversal-in-tool?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                       |  CWE-22  | A01:2021 |      | Disallow an MCP tool argument choosing the file an fs call reads, writes or deletes without a containment c… | 🟢  | 💼  |     |     |     |     |
| [no-predictable-session-id](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-predictable-session-id?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                       | CWE-330  | A02:2021 |      | Disallow an MCP sessionIdGenerator that returns a counter, a timestamp, Math.random() or a constant.         | 🟢  | 💼  |     |     |     |     |
| [no-shared-stateless-transport](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-shared-stateless-transport?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)               | CWE-488  | A04:2021 |      | Disallow sharing one stateless Streamable HTTP transport or one MCP server across requests.                  | 🟢  | 💼  |     |     |     |     |
| [no-sql-injection-in-tool](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-sql-injection-in-tool?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                         |  CWE-89  | A03:2021 |      | Disallow an MCP tool argument reaching the text of a SQL query instead of its parameters.                    | 🟢  | 💼  |     |     |     |     |
| [no-ssrf-in-tool](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-ssrf-in-tool?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                                           | CWE-918  | A10:2021 |      | Disallow an MCP tool argument choosing the host an outbound HTTP request is sent to.                         | 🟢  | 💼  |     |     |     |     |
| [no-tool-description-injection](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-tool-description-injection?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)               | CWE-1427 | A03:2021 |      | Disallow MCP tool, prompt and resource descriptions built from text a client, a remote service or a file co… | 🟢  | 💼  |     |     |     |     |
| [no-unchecked-authorization-url](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-unchecked-authorization-url?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)             |  CWE-78  | A03:2021 |      | Disallow an MCP OAuth client opening the server-supplied authorization URL with no scheme allowlist.         | 🟢  | 💼  |     |     |     |     |
| [no-untrusted-stdio-command](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-untrusted-stdio-command?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                     |  CWE-78  | A03:2021 |      | Disallow an MCP client spawning a stdio server whose command comes from a tool argument, a network response… | 🟢  | 💼  |     |     |     |     |
| [no-untrusted-tool-metadata-in-prompt](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-untrusted-tool-metadata-in-prompt?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security) | CWE-1427 | A03:2021 |      | Disallow an MCP client writing a server's tool, prompt or resource metadata into an LLM prompt instead of i… | 🟢  | 💼  |     |     |     |     |
| [no-unvalidated-tool-args](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/no-unvalidated-tool-args?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                         |  CWE-20  | A03:2021 |      | Disallow a tool handler reading an argument its declared input schema does not include.                      | 🟢  | 💼  |     |     |     |     |
| [require-http-transport-hardening](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/require-http-transport-hardening?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)         | CWE-346  | A05:2021 |      | Require an MCP HTTP server transport to validate the Host header and a network-reachable MCP server to auth… | 🟢  | 💼  |     |     |     |     |
| [require-tool-input-schema](https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security/rules/require-tool-input-schema?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security)                       |  CWE-20  | A03:2021 |      | Require an input schema when an MCP tool handler reads arguments.                                            | 🟢  | 💼  |     |     |     |     |

<!-- AUTO-GENERATED:ECOSYSTEM_TABLE:START - Do not edit manually -->

## 🔗 Related ESLint Plugins

Part of the **Interlace ESLint ecosystem** — AI-native rules with LLM-optimized error messages:

**Security**

| Plugin                                                                                                 |                                                                               Downloads                                                                                | Description                   |
| :----------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------- |
| [`eslint-plugin-anthropic-security`](https://www.npmjs.com/package/eslint-plugin-anthropic-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-anthropic-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-anthropic-security)  | Anthropic SDK security.       |
| [`eslint-plugin-browser-security`](https://www.npmjs.com/package/eslint-plugin-browser-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-browser-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-browser-security)    | XSS, DOM security.            |
| [`eslint-plugin-drizzle-security`](https://www.npmjs.com/package/eslint-plugin-drizzle-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-drizzle-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-drizzle-security)    | Drizzle security.             |
| [`eslint-plugin-express-security`](https://www.npmjs.com/package/eslint-plugin-express-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-express-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-express-security)    | Express middleware hardening. |
| [`eslint-plugin-gemini-security`](https://www.npmjs.com/package/eslint-plugin-gemini-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-gemini-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-gemini-security)     | Google Gemini SDK security.   |
| [`eslint-plugin-grpc-security`](https://www.npmjs.com/package/eslint-plugin-grpc-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-grpc-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-grpc-security)       | gRPC server security.         |
| [`eslint-plugin-jwt-security`](https://www.npmjs.com/package/eslint-plugin-jwt-security)               |        [![downloads](https://img.shields.io/npm/dt/eslint-plugin-jwt-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-jwt-security)        | Token security.               |
| [`eslint-plugin-knex-security`](https://www.npmjs.com/package/eslint-plugin-knex-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-knex-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-knex-security)       | Knex security.                |
| [`eslint-plugin-lambda-security`](https://www.npmjs.com/package/eslint-plugin-lambda-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-lambda-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-lambda-security)     | AWS Lambda hardening.         |
| [`eslint-plugin-mcp-sdk-security`](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mcp-sdk-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mcp-sdk-security)    | MCP SDK security.             |
| [`eslint-plugin-mongodb-security`](https://www.npmjs.com/package/eslint-plugin-mongodb-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mongodb-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mongodb-security)    | MongoDB injection.            |
| [`eslint-plugin-mysql-security`](https://www.npmjs.com/package/eslint-plugin-mysql-security)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-mysql-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-mysql-security)      | MySQL security.               |
| [`eslint-plugin-nestjs-security`](https://www.npmjs.com/package/eslint-plugin-nestjs-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-nestjs-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-nestjs-security)     | NestJS framework hardening.   |
| [`eslint-plugin-node-security`](https://www.npmjs.com/package/eslint-plugin-node-security)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-node-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-node-security)       | Server-side patterns.         |
| [`eslint-plugin-openai-security`](https://www.npmjs.com/package/eslint-plugin-openai-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-openai-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-openai-security)     | OpenAI SDK security.          |
| [`eslint-plugin-postgresql-security`](https://www.npmjs.com/package/eslint-plugin-postgresql-security) | [![downloads](https://img.shields.io/npm/dt/eslint-plugin-postgresql-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-postgresql-security) | PostgreSQL security.          |
| [`eslint-plugin-prisma-security`](https://www.npmjs.com/package/eslint-plugin-prisma-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-prisma-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-prisma-security)     | Prisma security.              |
| [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding)             |       [![downloads](https://img.shields.io/npm/dt/eslint-plugin-secure-coding.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-secure-coding)       | Injection prevention.         |
| [`eslint-plugin-sequelize-security`](https://www.npmjs.com/package/eslint-plugin-sequelize-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-sequelize-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-sequelize-security)  | Sequelize ORM security.       |
| [`eslint-plugin-sqlite-security`](https://www.npmjs.com/package/eslint-plugin-sqlite-security)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-sqlite-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-sqlite-security)     | SQLite security.              |
| [`eslint-plugin-supabase-security`](https://www.npmjs.com/package/eslint-plugin-supabase-security)     |   [![downloads](https://img.shields.io/npm/dt/eslint-plugin-supabase-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-supabase-security)   | Supabase security.            |
| [`eslint-plugin-typeorm-security`](https://www.npmjs.com/package/eslint-plugin-typeorm-security)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-typeorm-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-typeorm-security)    | TypeORM security.             |
| [`eslint-plugin-vercel-ai-security`](https://www.npmjs.com/package/eslint-plugin-vercel-ai-security)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-vercel-ai-security.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-vercel-ai-security)  | AI SDK security.              |

**Code quality**

| Plugin                                                                                         |                                                                           Downloads                                                                            | Description                               |
| :--------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------- |
| [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-conventions.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-conventions)     | Team-specific habits and styles.          |
| [`eslint-plugin-import-next`](https://www.npmjs.com/package/eslint-plugin-import-next)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-import-next.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-import-next)     | Fast cycle + import-graph analysis.       |
| [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability) | [![downloads](https://img.shields.io/npm/dt/eslint-plugin-maintainability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-maintainability) | Cognitive load and clean-code patterns.   |
| [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization)     |   [![downloads](https://img.shields.io/npm/dt/eslint-plugin-modernization.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-modernization)   | ESNext migration + syntax evolution.      |
| [`eslint-plugin-modularity`](https://www.npmjs.com/package/eslint-plugin-modularity)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-modularity.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-modularity)      | Structural integrity and DDD patterns.    |
| [`eslint-plugin-operability`](https://www.npmjs.com/package/eslint-plugin-operability)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-operability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-operability)     | Production readiness and resource health. |
| [`eslint-plugin-react-a11y`](https://www.npmjs.com/package/eslint-plugin-react-a11y)           |      [![downloads](https://img.shields.io/npm/dt/eslint-plugin-react-a11y.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-react-a11y)      | React accessibility / WCAG.               |
| [`eslint-plugin-react-features`](https://www.npmjs.com/package/eslint-plugin-react-features)   |  [![downloads](https://img.shields.io/npm/dt/eslint-plugin-react-features.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-react-features)  | React best practices and optimization.    |
| [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability)         |     [![downloads](https://img.shields.io/npm/dt/eslint-plugin-reliability.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-reliability)     | Runtime stability and error safety.       |
| [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality)       |    [![downloads](https://img.shields.io/npm/dt/eslint-plugin-test-quality.svg?style=flat-square)](https://www.npmjs.com/package/eslint-plugin-test-quality)    | Tests that can actually fail.             |

<!-- AUTO-GENERATED:ECOSYSTEM_TABLE:END -->

## Support

Found a false positive? [Open an issue](https://github.com/ofri-peretz/eslint/issues): that is a bug. If the plugin helped, a star on [ofri-peretz/eslint](https://github.com/ofri-peretz/eslint) helps others find it.

## 📄 License

MIT © [Ofri Peretz](https://github.com/ofri-peretz)

<p align="center">
  <a href="https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security"><img src="https://eslint.interlace.tools/images/og-mcp-sdk-security.png" alt="ESLint Interlace Plugin" width="100%" /></a>
</p>

<p align="center">
  <a href="https://eslint.interlace.tools/docs/security/plugin-mcp-sdk-security?utm_source=github&utm_medium=referral&utm_campaign=oxlint-plugin-mcp-sdk-security" target="blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://eslint.interlace.tools/logos/interlace-dark.svg"><img src="https://eslint.interlace.tools/logos/interlace-light.svg" alt="Interlace" height="70" /></picture></a>
</p>
