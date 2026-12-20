---
title: no-graphql-injection
description: Detects GraphQL injection vulnerabilities and DoS attacks
tags: ['security', 'core']
category: security
severity: critical
cwe: CWE-943
autofix: false
---

> **Keywords:** GraphQL injection, CWE-943, CWE-400, security, DoS, introspection, query complexity, LLM-optimized

<!-- @rule-summary -->
Detects GraphQL injection vulnerabilities and DoS attacks
<!-- @/rule-summary -->

**CWE:** [CWE-74](https://cwe.mitre.org/data/definitions/74.html)  
**OWASP Mobile:** [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/)

Detects GraphQL injection vulnerabilities and DoS attacks. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding) and provides LLM-optimized error messages.

💼 This rule is set to **error** in the `recommended` config.

## Quick Summary

| Aspect            | Details                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **CWE Reference** | [CWE-943](https://cwe.mitre.org/data/definitions/943.html) (GraphQL Injection), [CWE-400](https://cwe.mitre.org/data/definitions/400.html) (DoS) |
| **Severity**      | Critical                                                                                                                                         |
| **Auto-Fix**      | 💡 Suggestions available                                                                                                                         |
| **Category**   | Security |

## Value & investment case

> Why this rule pays for itself. Framework: [`cicd-impact/philosophy.md`](../../../../cicd-impact/philosophy.md).

| Dimension | Value |
| :--- | :--- |
| **CWE** | [CWE-943](https://cwe.mitre.org/data/definitions/943.html) — Improper Neutralization in Data Query Logic + [CWE-400](https://cwe.mitre.org/data/definitions/400.html) (DoS) |
| **Feedback-loop tier** | Editor / pre-commit (sub-second) — cheapest layer per the [feedback-loop hierarchy](../../../../cicd-impact/philosophy.md#the-feedback-loop-hierarchy--why-a-high-end-static-analyzer-is-the-highest-leverage-investment) |
| **Defensive-layer leverage** | ~10× cheaper than unit-test · ~1,000× cheaper than production rollback · 10,000+× cheaper than customer disclosure ([cost-ratio anchors](../../../../cicd-impact/philosophy.md#deliverability-axis--quality-risk-and-ma-diligence)) |
| **Niche relevance** | **Critical:** B2B SaaS (GraphQL-heavy modern API surface), fintech · **High:** marketplaces, infra/devtools, healthtech · **Medium:** B2C |
| **Investor-frame impact** | GraphQL injection → unauthorized data access across multiple tenants in a B2B SaaS = single-incident multi-customer disclosure cycle. Catch at lint-time prevents the breach class entirely. |

**Read also:** [`philosophy.md` §investor-frame](../../../../cicd-impact/philosophy.md#the-investor-frame--engineering-efficiency-as-a-portfolio-metric) · [`niche-presets.json`](../../../../cicd-impact/data/niche-presets.json) · [`analyzer-evaluation-framework.md`](../../../../cicd-impact/analyzer-evaluation-framework.md)

## Vulnerability and Risk

**Vulnerability:** GraphQL injection arises when backend queries are constructed dynamically using user inputs via string concatenation or interpolation, instead of using standard GraphQL variables.

**Risk:** Attackers can manipulate the query structure to bypass permissions, access unauthorized data fields, perform Denial of Service (DoS) via nested queries, or execute batching attacks to overload the server.

## Rule Details

GraphQL injection occurs when user input is improperly inserted into GraphQL queries, allowing attackers to:

- Read or modify unauthorized data
- Perform DoS attacks with complex/nested queries
- Extract schema information via introspection

### What counts as a GraphQL document

A template literal is not a GraphQL query just because it has braces in it. Two
requirements were tightened in 2026-07 after a 1,470-file corpus run (webpack,
lodash, eslint-plugin-import, two NestJS boilerplates) produced 41 findings at
CVSS 9.8, every one of them an ordinary message or code-generation string:

1. **Operation and schema keywords must start a line.** GraphQL declares
   `query`, `mutation`, `subscription`, `fragment`, `type`, `interface`, `enum`,
   `scalar` and `input` at the start of a line; English mentions them mid-clause.
   Matching them anywhere in the text turned
   `` `Please specify --type ${a} or ${b}` `` and `` `Invalid type ${t}` `` into
   GraphQL-injection findings. A schema keyword additionally requires the text
   to contain a `{` — a type definition has a body.
2. **A bare selection set must BE the whole string.** Nested braces inside a
   larger message are not a selection set. Requiring the trimmed text to start
   with `{` and end with `}` is what stops webpack's
   `` `resolve.fallback: { "${request}": require.resolve("${alias}") }` `` from
   matching. The opening brace must also close at the end, and outside string
   values the text may hold only GraphQL tokens (names, numbers and
   `! $ & ( ) ... : = @ [ ] { | }`). Code generators that build objects in
   pieces, like ajv's `" { keyword: '" + k + "' , params: {} "`, and JS object
   templates like `` `{ model: 'm', messages: [{ content: ${v} }] }` `` fail
   both tests.

String concatenations are evaluated on their reassembled **static string
value**, not on `sourceCode.getText()` — otherwise the JS quoting (`"query {…`)
sits in front of the query and defeats the start-of-line test.

Templates, string literals and concatenations go through **one** scan, and it
looks at every line-leading occurrence of a keyword — a comment line that
mentions `query` before the operation does not hide the operation. A
`query {` whose selection is entirely interpolated counts as GraphQL when the
string is attributed to GraphQL (a `gql`/`graphql` tag, a `typeDefs`/`schema`/
`sdl` binding, or a GraphQL library call); without attribution it must name at
least one field.

Interpolating another GraphQL document is composition, not input: a `const`
holding a fragment clears its `${FRAGMENT}` whether the constant is a template
or a plain string literal.

The same holds for a `gql`/`graphql` tagged template, written in place or bound
to a single-assignment `const`. A `gql` tag makes its template a document even
when it has no static text, so a `gql` template that is nothing but an interpolation is checked, not exempt. An
**imported** fragment still reports, whatever it is called: an import cannot be
resolved within the file, so nothing shows it is a document.

### Why This Matters

| Issue            | Impact                   | Solution                            |
| ---------------- | ------------------------ | ----------------------------------- |
| 🔒 **Injection** | Unauthorized data access | Use GraphQL variables               |
| 🔥 **DoS**       | Service unavailability   | Limit query depth/complexity        |
| 🔍 **Info Leak** | Schema exposure          | Disable introspection in production |

## Examples

### ❌ Incorrect

```typescript
// String interpolation in GraphQL query
const query = `
  query {
    user(id: "${userId}") {
      name
      email
    }
  }
`;

// Introspection query in production
const introspect = `{ __schema { types { name } } }`;

// String concatenation
const searchQuery = 'query { users(name: "' + userInput + '") { id } }';
```

### ✅ Correct

```typescript
// Use GraphQL variables
const query = gql`
  query GetUser($userId: ID!) {
    user(id: $userId) {
      name
      email
    }
  }
`;
await client.query({ query, variables: { userId } });

// Use query builders
import { buildQuery } from 'graphql-tools';
const safeQuery = buildQuery({ user: { id: userId } });
```

## Configuration

```javascript
{
  rules: {
    'secure-coding/no-graphql-injection': ['error', {
      allowIntrospection: false,       // Disable introspection detection
      maxQueryDepth: 10,               // Maximum query nesting depth
      trustedGraphqlLibraries: ['graphql', 'apollo-server', 'graphql-tools'],
      validationFunctions: ['validate', 'sanitize']
    }]
  }
}
```

## Options

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `allowIntrospection` | `boolean` | `false` | Allow introspection queries |
| `maxQueryDepth` | `number` | `10` | Maximum query nesting depth before reporting a DoS risk |
| `trustedGraphqlLibraries` | `string[]` | `["graphql","apollo-server","graphql-tools","graphql-tag"]` | GraphQL libraries recognised as query builders |
| `validationFunctions` | `string[]` | `["validate","sanitize","isValid","assertValid"]` | Function names that count as query validation |
| `safeTemplateLiteralCallers` | `string[]` | `[]` | Additional callers where template literals are never GraphQL. Format: object.method or ClassName. |
| `trustedSanitizers` | `string[]` | `[]` | Additional function names to consider as GraphQL sanitizers |
| `trustedAnnotations` | `string[]` | `[]` | Additional JSDoc annotations to consider as safe markers |
| `strictMode` | `boolean` | `false` | Disable all false positive detection (strict mode) |

## Error Message Format

```
🔒 CWE-943 OWASP:A03-Injection CVSS:8.6 | GraphQL Injection detected | CRITICAL [SOC2,PCI-DSS]
   Fix: Use GraphQL variables instead of string interpolation | https://owasp.org/...
```

## Known False Negatives

The following patterns are **not detected** due to static analysis limitations:

### Query from Variable

**Why**: Query strings from variables not traced.

```typescript
// ❌ NOT DETECTED - Query from variable
const query = `SELECT * FROM users WHERE id = ${userId}`;
db.execute(query);
```

**Mitigation**: Always use parameterized queries.

### Custom Query Builders

**Why**: Custom ORM/query builders not recognized.

```typescript
// ❌ NOT DETECTED - Custom builder
customQuery.where(userInput).execute();
```

**Mitigation**: Review all query builder patterns.

### Template Engines

**Why**: Template-based queries not analyzed.

```typescript
// ❌ NOT DETECTED - Template
executeTemplate('query.sql', { userId });
```

**Mitigation**: Validate all template variables.

## When Not To Use It

- **Schema and codegen tooling.** Scripts that fetch your schema with an introspection query (`{ __schema { types { name } } }`) on purpose, against your own server in development, are not a risk. Disable the rule on that line.
- **Queries built only from constants.** If every interpolated piece is a fixed value or another GraphQL fragment you defined, no user value reaches the query.
- **Test files.** Tests often build a query string by hand to check a server. Turn the rule off for the test folder only.

Prefer a single-line disable with a reason over turning the rule off everywhere:

```js
// eslint-disable-next-line secure-coding/no-graphql-injection -- dev-only schema download for codegen
const introspect = `{ __schema { types { name } } }`;
```

If a user's value can reach the query, do not disable the rule. Use GraphQL variables instead.

## Further Reading

- **[GraphQL Security](https://graphql.org/learn/authorization/)** - Official security guide
- **[Apollo Security Checklist](https://www.apollographql.com/docs/apollo-server/security/)** - Production security
- **[CWE-943](https://cwe.mitre.org/data/definitions/943.html)** - GraphQL injection documentation

## Related Rules

- [`no-sql-injection`](./no-sql-injection.md) - SQL injection prevention
- [`detect-eval-with-expression`](./detect-eval-with-expression.md) - Code injection prevention