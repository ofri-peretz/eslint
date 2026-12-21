---
title: no-hardcoded-credentials
description: Detects hardcoded passwords, API keys, tokens, and other sensitive credentials in source code
tags: ['security', 'core']
category: security
severity: critical
cwe: CWE-798
autofix: false
---

> **Keywords:** hardcoded credentials, CWE-798, security, ESLint rule, API keys, passwords, tokens, secrets, environment variables, secret management, OWASP, credential security, auto-fix, LLM-optimized, code security

<!-- @rule-summary -->

Detects hardcoded passwords, API keys, tokens, and other sensitive credentials in source code
<!-- @/rule-summary -->

**CWE:** [CWE-522](https://cwe.mitre.org/data/definitions/522.html)  
**OWASP Mobile:** [M1: Improper Credential Usage](https://owasp.org/www-project-mobile-top-10/)

Detects hardcoded passwords, API keys, tokens, and other sensitive credentials in source code. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding) and provides LLM-optimized error messages that AI assistants can automatically fix.

💼 This rule **_errors_** by default in the `recommended` config.

## Quick Summary

| Aspect            | Details                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-798](https://cwe.mitre.org/data/definitions/798.html) (Use of Hard-coded Credentials) |
| **Severity**      | Critical (security vulnerability)                                                          |
| **Auto-Fix**      | ✅ Yes (suggests environment variables or secret managers)                                 |
| **Category**      | Security                                                                                   |
| **ESLint MCP**    | ✅ Optimized for ESLint MCP integration                                                    |
| **Best For**      | All applications handling sensitive data, API integrations, database connections           |

## Value & investment case

> Why this rule pays for itself. Framework: [`cicd-impact/philosophy.md`](../../../../cicd-impact/philosophy.md).

| Dimension                    | Value                                                                                                                                                                                                                                                                                                 |
| :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **CWE**                      | [CWE-798](https://cwe.mitre.org/data/definitions/798.html) — Use of Hard-coded Credentials                                                                                                                                                                                                            |
| **Feedback-loop tier**       | Editor / pre-commit (sub-second) — cheapest layer per the [feedback-loop hierarchy](../../../../cicd-impact/philosophy.md#the-feedback-loop-hierarchy--why-a-high-end-static-analyzer-is-the-highest-leverage-investment)                                                                             |
| **Defensive-layer leverage** | ~10× cheaper than unit-test · ~1,000× cheaper than production rollback · **10,000+× cheaper than customer disclosure** — secrets in code are the textbook long-tail disclosure event ([cost-ratio anchors](../../../../cicd-impact/philosophy.md#deliverability-axis--quality-risk-and-ma-diligence)) |
| **Niche relevance**          | **Critical:** fintech, healthtech, cybersecurity (mandatory disclosure on breach + regulatory penalty) · **High:** B2B SaaS, infra/devtools · **Medium:** B2C, marketplaces · **Lower (still important):** gaming                                                                                     |
| **Investor-frame impact**    | Hardcoded credentials → no rotation possible → on detection, full breach disclosure cycle. [IBM Cost of a Data Breach 2024](https://www.ibm.com/reports/data-breach): median credentials-related breach $4.5M; healthcare-specific $9.8M. One catch at lint-time prevents the entire cycle.           |

**Read also:** [`philosophy.md` §investor-frame](../../../../cicd-impact/philosophy.md#the-investor-frame--engineering-efficiency-as-a-portfolio-metric) · [`niche-presets.json`](../../../../cicd-impact/data/niche-presets.json) · [`analyzer-evaluation-framework.md`](../../../../cicd-impact/analyzer-evaluation-framework.md)

## Vulnerability and Risk

**Vulnerability:** Embedding sensitive credentials (like passwords, API keys, or database connection strings) directly in the source code.

**Risk:** This leads to credential exposure in version control systems, making them accessible to any developer with repository access or attackers if the code is leaked. It also makes credential rotation difficult and error-prone.

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
🔒 CWE-798 OWASP:A04 CVSS:9.8 | Hardcoded Credentials detected | CRITICAL [SOC2,PCI-DSS,HIPAA,GDPR,ISO27001,NIST-CSF]
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A04_2021/
```

### Message Components

| Component                 | Purpose                | Example                                                                                                                                                                                                                                                       |
| :------------------------ | :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Risk Standards**        | Security benchmarks    | [CWE-798](https://cwe.mitre.org/data/definitions/798.html) [OWASP:A04](https://owasp.org/Top10/A04_2021-Injection/) [CVSS:9.8](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description**     | Specific vulnerability | `Hardcoded Credentials detected`                                                                                                                                                                                                                              |
| **Severity & Compliance** | Impact assessment      | `CRITICAL [SOC2,PCI-DSS,HIPAA,GDPR,ISO27001,NIST-CSF]`                                                                                                                                                                                                        |
| **Fix Instruction**       | Actionable remediation | `Follow the remediation steps below`                                                                                                                                                                                                                          |
| **Technical Truth**       | Official reference     | [OWASP Top 10](https://owasp.org/Top10/A04_2021-Injection/)                                                                                                                                                                                                   |

## Rule Details

Hardcoded credentials are one of the most common security vulnerabilities. This rule detects passwords, API keys, tokens, and other sensitive values that are directly embedded in source code, which can be exposed in version control systems.

### Why This Matters

| Issue                 | Impact                              | Solution                   |
| --------------------- | ----------------------------------- | -------------------------- |
| 🔒 **Security**       | Credentials exposed in git history  | Use environment variables  |
| 🐛 **Data Breach**    | API keys can be stolen from code    | Secret management services |
| 🔐 **Access Control** | Passwords visible to all developers | AWS Secrets Manager, Vault |
| 📊 **Compliance**     | Violates security best practices    | CI/CD secret injection     |

## Detection Patterns

**The rule decides on the VALUE's shape, never on the key name alone.** A
credential-shaped name (`password`, `apiKey`, `secret`) is necessary-but-not-
sufficient: it can promote an ambiguous value, but it can never turn a message
constant into a finding.

That distinction is the whole rule. Name-driven matching reported
`errors: { password: 'incorrectPassword' }` — an i18n error key — at CVSS 9.8,
and on a 1,470-file corpus (webpack, lodash, eslint-plugin-import, two NestJS
boilerplates) that single pattern was 5 of 10 findings. The genuinely committed
50-character API secret in the same corpus was found by _shape_.

### Tier 1 — structural, reported on shape alone

- **Prefixed API keys**: Stripe (`sk_live_…`, `pk_test_…`), GitHub OAuth
  (`ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`), AWS (`AKIA…`)
- **JWTs**: `eyJ…` with three dot-separated base64 parts
- **Database connection strings**: `protocol://user:pass@host`
- **Random blobs**: 32+ contiguous alphanumeric characters, mixed case, with
  digits, Shannon entropy ≥ 3.5 bits/char, and no ascending character run.
  The charset is strict — punctuation rules a value out, because generated-code
  strings (`installedChunkData[1](error);`), comma-separated keyword lists and
  Postgres constraint names (`PK_b36bcfe02fc8de3c57a8b2391c2`) all carry
  punctuation that no API key does. The ascending-run check excludes charset
  constants such as `'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'`,
  which are maximally high-entropy and the exact opposite of a secret.

### Tier 2 — shape AND a credential-named slot

- **Random blobs of 20–31 characters**, e.g. `{ key: 'fyFGb7ywyM37TqDY8nuhAmGW5' }`.
  Shape alone is not enough at this length: `CreateUser1715028537217`, a TypeORM
  migration class name, passes every shape test there is.
- **Long base64 / hex strings** (32+), which also appear as hashes and IDs
- **Common weak passwords** (`password`, `admin`, `123456`)
- **Any secret-shaped value** in a credential-named slot: at least two character
  classes (or a 20+ high-entropy single-charset blob), no whitespace, and not a
  "natural word string". That last test is what rejects `incorrectPassword`,
  `SessionCacheProvider` and `experimental_onToolExecutionStart` — strings made
  only of pronounceable, dictionary-shaped tokens joined by camelCase or
  `_`, `-` and `.` separators, with no digits and no symbols. One trailing `:` is
  allowed (a key or clipboard prefix such as `huly-table-metadata:`); a colon
  between a label and a payload (`user:Zk9f...`) is not. `aaAA@123` has four
  character classes and is reported; `Please enter your password` has whitespace
  and is not.

`key` / `keys` are treated as _weak_ names — they label cache keys, map keys and
i18n keys far more often than API keys — so they only count as credential
context when the value is already a random blob by shape.

### Session middleware secrets — reported on the slot, not the shape

A string literal passed as `secret` to `express-session` or `cookie-session` (or as an element of `secret` / `keys`
in `cookie-session`) is reported whatever it looks like. The README example `secret: 'keyboard cat'` is prose, which
every shape test above correctly refuses elsewhere; here the call is resolved to the package that defines the option as
the key cookies are signed with, so the slot itself is the evidence. `process.env.X`, config lookups,
`process.env.X || 'dev'` defaults, placeholders and values in `ignorePatterns` are left alone, and so is a function that
merely happens to be named `session` but is not imported from one of those packages.

```js
import session from 'express-session';
app.use(session({ secret: 'keyboard cat' })); // reported
app.use(session({ secret: process.env.SESSION_SECRET })); // fine
```

## Examples

### ❌ Incorrect (seed phrase)

A mnemonic passed as a string literal to a wallet SDK's phrase importer (`ethers` `fromPhrase`/`fromMnemonic`, `viem/accounts` `mnemonicToAccount`, `tronweb` `fromMnemonic`) is reported. The callee is resolved to its module, so a same-named local function is not. The wallet it unlocks is compromised once the file is committed: rotate it, do not just move it.

```typescript
import { Wallet } from 'ethers';
Wallet.fromPhrase('test test test test test test test test test test test junk'); // ❌
Wallet.fromPhrase(process.env.WALLET_MNEMONIC); // ✅
```

### ❌ Incorrect


```typescript
// Hardcoded API key
const apiKey = 'sk_live_FAKE_LIVE_KEY_FOR_TESTING_PURPOSES_ONLY_1234567890';

// Hardcoded password
const password = 'admin123';

// Hardcoded JWT token
const token =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

// Database connection string with credentials
const dbUrl = 'mysql://user:password@localhost:3306/dbname';

// AWS access key
const awsKey = 'AKIAIOSFODNN7EXAMPLE';
```

### ✅ Correct

```typescript
// Environment variable
const apiKey = process.env.API_KEY;

// Secret manager
const password = await getSecret('database-password');

// Configuration service
const token = configService.get('JWT_TOKEN');

// Environment variable for database
const dbUrl = process.env.DATABASE_URL;

// AWS SDK with IAM roles (no keys needed)
const s3 = new AWS.S3(); // Uses IAM role
```

### ✅ Also correct — message constants in credential-named slots

These are the false positives the shape gate exists to prevent. The key is
named `password`; the value is an i18n key, a label, or a sentence.

```typescript
throw new UnprocessableEntityException({
  errors: { password: 'incorrectPassword' }, // ✅ i18n error key, not a secret
});

const errors = { token: 'notFoundToken', secret: 'missingSecret' }; // ✅
const password = 'Please enter your password'; // ✅ sentence
export const SessionCacheProvider = 'SessionCacheProvider'; // ✅ DI token
const secret = 'experimental_onToolExecutionStart'; // ✅ identifier
export const TABLE_METADATA_TOKEN = 'huly-table-metadata:'; // ✅ key prefix: words plus one trailing colon
```

### ✅ Also correct — self-evident placeholders

A value the developer is visibly expected to replace is not a leaked
credential. Skipped by default; set `allowPlaceholders: false` to report them.

```typescript
const TEST_CREDENTIALS = {
  apiKey: 'test-api-key',
  token: 'xxxxxxxxxxxx', // ✅ one character repeated
  password: 'changeme', // ✅ placeholder word
  secret: '<your-secret-here>', // ✅ bracketed template slot
};

const key = '{{API_SECRET}}'; // ✅ also `${…}` and `[…]`
```

The allowlist applies only to non-structural findings. A JWT, an `sk_live_`
key, or a `postgres://user:pass@host` string keeps its shape whatever words it
contains, so those still report.

### ✅ Also correct — a development default after `process.env`

```typescript
const apiKey = process.env.API_KEY || 'dev-only-default'; // ✅ `||`
const apiKey = process.env.API_KEY ?? 'dev-only-default'; // ✅ `??` is the same fallback
const apiKey = config.env.API_KEY || 'AKIA…'; // ❌ only `process.env` is the environment
```

### ✅ Also correct — routes, label tables, and values that restate their slot

```typescript
const authPaths = { callbackToken: '/auth/[provider]/token' }; // ✅ a route, dynamic segments included
export const GET_ACCESS_TOKEN = '/access-token/{id}'; // ✅ an OpenAPI path template
export const INFRA_TOKEN_INVALID_TOKEN = 'infra_token/invalid_token'; // ✅ an error code: lowercase words, no digits
const fieldLabels = { password: 'aaAA@123' }; // ✅ a table bound to a *Label(s)/*Name/*Placeholder name
const sha256Secret = 'SHA256_SECRET'; // ✅ the value spells its own slot
```

The `detect*` options gate a context-only finding by the category of the slot's
name, read from its last `_`/`-`-separated word and accepting a plural:
`reset_password_token` is a token, `oauth_token_secret` an API secret, and
`passwords` a password list.

## Configuration

```javascript
{
  rules: {
    'secure-coding/no-hardcoded-credentials': ['error', {
      ignorePatterns: ['^test-'],           // Ignore test credentials
      allowInTests: true,                   // Skip .test./.spec./__tests__ paths
      minLength: 8,                         // Minimum credential length
      detectApiKeys: true,                  // Detect API keys
      detectPasswords: true,                // Detect passwords
      detectTokens: true,                   // Detect tokens
      detectDatabaseStrings: true,         // Detect database strings
      allowPlaceholders: true              // Skip <your-secret-here>, changeme, xxxxxxxx
    }]
  }
}
```

## Options

| Option                       | Type       | Default                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Description                                                                                                                                                                                                                                                                               |
| ---------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `credentialWords`            | `string[]` | `["apikey","api_key","apiKey","secret","secretkey","secret_key","secretKey","clientsecret","client_secret","clientSecret","token","authtoken","auth_token","authToken","accesstoken","access_token","accessToken","refreshtoken","refresh_token","refreshToken","idtoken","id_token","idToken","password","passwd","pass","pwd","privatekey","private_key","privateKey","credentials","creds","authorization","auth","connectionstring","connection_string","connectionString","connectionuri","connectionURI","dburl","db_url","dbUrl","databaseurl","database_url","databaseUrl"]` | Variable and property names this project uses for a credential. REPLACES the default list.                                                                                                                                                                                                |
| `ignorePatterns`             | `string[]` | `[]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Regex patterns to ignore                                                                                                                                                                                                                                                                  |
| `allowInTests`               | `boolean`  | `true`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Allow credentials in test files                                                                                                                                                                                                                                                           |
| `minLength`                  | `number`   | `8`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Minimum length for credential detection                                                                                                                                                                                                                                                   |
| `detectApiKeys`              | `boolean`  | `true`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Detect API keys                                                                                                                                                                                                                                                                           |
| `detectPasswords`            | `boolean`  | `true`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Detect passwords                                                                                                                                                                                                                                                                          |
| `detectTokens`               | `boolean`  | `true`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Detect tokens                                                                                                                                                                                                                                                                             |
| `detectDatabaseStrings`      | `boolean`  | `true`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Detect database connection strings                                                                                                                                                                                                                                                        |
| `customPatterns`             | `object[]` | `[]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Custom credential patterns to detect                                                                                                                                                                                                                                                      |
| `allowPlaceholders`          | `boolean`  | `true`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Skip self-evident placeholder values (`<your-secret-here>`, `changeme`, `xxxxxxxx`)                                                                                                                                                                                                       |
| `placeholderWords`           | `string[]` | `["changeme","change","replaceme","replace","yours","your","placeholder","example","sample","dummy","todo","tbd","redacted","notreal","xxx"]`                                                                                                                                                                                                                                                                                                                                                                                                                                        | Words that mark a value as a self-evident stand-in rather than a secret, matched as a WHOLE token inside the value and never as a substring. Replaces the built-in list. Read only when `allowPlaceholders` is true.                                                                      |
| `additionalPlaceholderWords` | `string[]` | `[]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Extra placeholder words, on top of `placeholderWords`.                                                                                                                                                                                                                                    |
| `knownSessionSecrets`        | `string[]` | `["keyboard cat","secret","changeme","change-me","change_me","your-secret-key","your_secret_key","your-secret","yoursecret","mysecret","my-secret","supersecret","super-secret","shhhhh","session secret","secret key"]`                                                                                                                                                                                                                                                                                                                                                             | Secrets copied from a README or tutorial that are reported as the signing secret of a session middleware (`express-session`, `cookie-session`, `@fastify/session`) even when `allowPlaceholders` is true. Matched case-insensitively against the whole value. Replaces the built-in list. |

### Ignoring Test Credentials

```javascript
{
  rules: {
    'secure-coding/no-hardcoded-credentials': ['error', {
      ignorePatterns: ['^test-', '^mock-', '^fake-']
    }]
  }
}
```

### Reporting Credentials in Test Files

Test-file credentials are skipped by default. A corpus scan found 17 of 18
findings on a real repository were fixtures in `integration/auth.test.js`, and
a credential in a fixture is not an exploitable finding for this rule —
committed real secrets are a secret-scanning concern (gitleaks, trufflehog),
which scan history and rotate keys. Set `allowInTests: false` to report them
anyway.

```javascript
{
  rules: {
    'secure-coding/no-hardcoded-credentials': ['error', {
      allowInTests: false  // Report credentials in .test.ts and .spec.ts too
    }]
  }
}
```

## Rule Logic Flow

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'primaryColor': '#f8fafc',
    'primaryTextColor': '#1e293b',
    'primaryBorderColor': '#334155',
    'lineColor': '#475569',
    'c0': '#f8fafc',
    'c1': '#f1f5f9',
    'c2': '#e2e8f0',
    'c3': '#cbd5e1'
  }
}}%%
flowchart TD
    A[🔍 String Literal Found] --> B{In Test File?}
    B -->|Yes & allowInTests| C[✅ Skip]
    B -->|No| D{Matches Ignore Pattern?}
    D -->|Yes| C
    D -->|No| E{Check Credential Patterns}
    E --> F{Common Password?}
    F -->|Yes| G[🚨 Report Error]
    F -->|No| H{Database String?}
    H -->|Yes| G
    H -->|No| I{Length >= minLength?}
    I -->|No| C
    I -->|Yes| J{API Key Pattern?}
    J -->|Yes| G
    J -->|No| K{Token Pattern?}
    K -->|Yes| G
    K -->|No| L{Secret Key Pattern?}
    L -->|Yes| G
    L -->|No| C

    G --> M[💡 Suggest Fixes]
    M --> N[Environment Variable]
    M --> O[Secret Manager]

    classDef startNode fill:#f0fdf4,stroke:#16a34a,stroke-width:2px,color:#1f2937
    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#1f2937
    classDef processNode fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#1f2937
    classDef skipNode fill:#f1f5f9,stroke:#64748b,stroke-width:2px,color:#1f2937

    class A startNode
    class G errorNode
    class E,F,H,I,J,K,L processNode
    class C skipNode
```

## Best Practices

### 1. Use Environment Variables

```typescript
// ✅ Good
const apiKey = process.env.STRIPE_API_KEY;
if (!apiKey) {
  throw new Error('STRIPE_API_KEY is required');
}
```

### 2. Use Secret Management Services

```typescript
// ✅ Good - AWS Secrets Manager
import { SecretsManager } from '@aws-sdk/client-secrets-manager';

const client = new SecretsManager({ region: 'us-east-1' });
const secret = await client.getSecretValue({ SecretId: 'api-keys' });
const apiKey = JSON.parse(secret.SecretString).stripeKey;
```

### 3. Use Configuration Services

```typescript
// ✅ Good - Config service
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ApiService {
  constructor(private config: ConfigService) {}

  getApiKey() {
    return this.config.get<string>('API_KEY');
  }
}
```

### 4. Never Commit Credentials

```bash
# ✅ Good - Use .env files (gitignored)
echo "API_KEY=sk_live_FAKE_KEY_FOR_TESTING" >> .env
echo ".env" >> .gitignore
```

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Seed phrases held in a variable

**Why**: Only a literal passed straight to a wallet importer is reported; a phrase assigned to a constant first is not followed.

```typescript
// ❌ NOT DETECTED - phrase reaches the importer through a variable
const phrase = 'test test test test test test test test test test test junk';
Wallet.fromPhrase(phrase);
```

**Mitigation**: Pass the literal inline, or keep phrases out of source.

### Credentials from Config

**Why**: Config values not traced.

```typescript
// ❌ NOT DETECTED - From config
const password = config.dbPassword;
```

**Mitigation**: Use proper secrets management.

### Environment Variables

**Why**: Env var content not analyzed.

```typescript
// ❌ NOT DETECTED - Env var
const secret = process.env.API_KEY;
```

**Mitigation**: Never hardcode or expose secrets.

### Dynamic Credential Access

**Why**: Dynamic property access not traced.

```typescript
// ❌ NOT DETECTED - Dynamic
const cred = credentials[type];
```

**Mitigation**: Audit all credential access patterns.

## When Not To Use It

- **Test files with fixture secrets.** Test paths are already skipped by default (`allowInTests: true`). If your fixtures live elsewhere, add a pattern to `ignorePatterns` instead of turning the rule off.
- **Documentation and example code.** A sample app that shows a fake key on purpose is not leaking anything. Mark the value as a placeholder (`changeme`, `your-secret-here`) or disable the rule on that line.
- **Public-by-design values.** Some keys are meant to ship in client code, such as a publishable key. Disable the rule on that line and say why.

Prefer a single-line disable with a reason over turning the rule off everywhere:

```js
// eslint-disable-next-line secure-coding/no-hardcoded-credentials -- publishable key, public by design
const publishableKey = 'pk_live_FAKE_FOR_DOCS_ONLY_0000000000';
```

If the value is a real secret, do not disable the rule. Move it to an environment variable or a secrets manager, and rotate it, because it is already in git history.

## Related Rules

- [`no-sql-injection`](./no-sql-injection.md) - Detects SQL injection vulnerabilities
- [`database-injection`](./database-injection.md) - Comprehensive database security
- [`detect-eval-with-expression`](./detect-eval-with-expression.md) - Code injection detection

## Resources

- [CWE-798: Use of Hard-coded Credentials](https://cwe.mitre.org/data/definitions/798.html)
- [OWASP: Hardcoded Credentials](https://owasp.org/www-community/vulnerabilities/Use_of_hard-coded_cryptographic_key)
- [12 Factor App: Config](https://12factor.net/config)
- [AWS Secrets Manager](https://aws.amazon.com/secrets-manager/)
- [HashiCorp Vault](https://www.vaultproject.io/)

## Version History

- **1.3.0** - Initial release with comprehensive credential detection patterns

---

_If this rule caught a real vulnerability in your codebase, [⭐ star the repo](https://github.com/ofri-peretz/eslint) — it keeps the detection logic maintained._
