---
title: no-format-string-injection
description: Detects format string injection vulnerabilities
tags: ['security', 'core']
category: security
severity: critical
cwe: CWE-134
autofix: false
---

> **Keywords:** format string injection, CWE-134, printf, util.format, logging, security

<!-- @rule-summary -->
Detects format string injection vulnerabilities
<!-- @/rule-summary -->

**CWE:** [CWE-74](https://cwe.mitre.org/data/definitions/74.html)  
**OWASP Mobile:** [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/)

Detects format string injection vulnerabilities. This rule is part of [`eslint-plugin-secure-coding`](https://www.npmjs.com/package/eslint-plugin-secure-coding).

💼 This rule is set to **error** in the `recommended` config.

## Quick Summary

| Aspect            | Details                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------- |
| **CWE Reference** | [CWE-134](https://cwe.mitre.org/data/definitions/134.html) (Format String Vulnerability) |
| **Severity**      | Critical (CVSS 9.8)                                                                      |
| **Auto-Fix**      | 💡 Suggestions available                                                                 |
| **Category**   | Security |

## Vulnerability and Risk

**Vulnerability:** Format string injection occurs when user input is passed as the format string argument to functions like `printf` or `util.format` in Node.js.

**Risk:** Attackers can use format specifiers (like `%s`, `%d`, or `%n`) to read data from the stack, crash the application (DoS), or potentially execute arbitrary code if the underlying library or language supports writing to memory via format strings.

## Rule Details

Format string injection occurs when user input is used as a format string in functions like `util.format()`, `printf`-style functions, or logging functions. Attackers can use format specifiers (%s, %d, %x) to:

- Leak sensitive memory contents
- Crash the application (DoS)
- Read stack data and bypass ASLR
- Potentially execute arbitrary code

### Why This Matters

| Issue                 | Impact                 | Solution                   |
| --------------------- | ---------------------- | -------------------------- |
| 💾 **Memory Leak**    | Information disclosure | Use static format strings  |
| 💥 **Crash**          | Denial of service      | Validate format specifiers |
| 🔓 **Code Execution** | Full system compromise | Escape user input          |

## Examples

### ❌ Incorrect

```typescript
// User input as format string
const message = util.format(userInput, data);

// Printf-style with user-controlled format
console.log(userFormat, value);
logger.info(req.body.message);

// Template string from user input
const format = getUserFormat();
const output = sprintf(format, ...args);
```

### ✅ Correct

```typescript
util.format("User: %s, Age: %d", name, age);

// Untrusted data as an ARGUMENT is the mitigation, not the vulnerability:
// util.format substitutes values verbatim and never re-scans them, so a "%d"
// inside req.body.format reaches the output as the two characters "%d".
util.format("%s", req.body.format);

// A const-bound literal is still a constant format string.
const template = "User: %s, Data: %j";
util.format(template, user, data);
```

## Configuration

```javascript
{
  rules: {
    'secure-coding/no-format-string-injection': ['error', {
      formatFunctions: ['util.format', 'sprintf', 'printf'],
      formatSpecifiers: ['%s', '%d', '%x', '%n'],
      userInputVariables: ['req', 'request', 'input', 'body']
    }]
  }
}
```

## Options

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `formatFunctions` | `string[]` | `["util.format","console.log","console.error","console.warn","sprintf","printf","vsprintf"]` | Functions whose first argument is a format string |
| `formatSpecifiers` | `string[]` | `["%s","%d","%i","%f","%j","%o","%O","%c","%%"]` | Format specifiers recognised in a format string |
| `userInputVariables` | `string[]` | `["req","request","body","query","params","input","data","userInput"]` | Variable names treated as user-controlled input |
| `userInputAliases` | `string[]` | `["user","userinput","userdata","userparam","userparams","usermessage","usertemplate","userformat","uservar"]` | The user-input name family recognised on top of `userInputVariables`, compared case-insensitively as a whole name or a whole dotted segment — never as a substring. Replaces the built-in list. |
| `additionalUserInputAliases` | `string[]` | `[]` | Extra user-input aliases, on top of `userInputAliases`. |
| `trustedSanitizers` | `string[]` | `[]` | Additional function names to consider as format string sanitizers |

## Error Message Format

```
🔒 CWE-134 OWASP:A03-Injection CVSS:9.8 | Format String Injection | CRITICAL [SOC2,PCI-DSS]
   Fix: Use hardcoded format strings or validate user formats | https://cwe.mitre.org/...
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

- **Command-line scripts and dev tooling.** If the only person who can supply the format is the developer running the script, there is no attacker to exploit it.
- **Your own logging wrapper that never forwards untrusted text as the format.** The rule checks `console.log`, `util.format`, `sprintf` and the other calls in `formatFunctions`. Remove a call from that list if your project uses the same name for something else.
- **Test files.** Tests often pass odd formats to check a formatter. Turn the rule off for the test folder only.

Prefer a single-line disable with a reason over turning the rule off everywhere:

```js
// eslint-disable-next-line secure-coding/no-format-string-injection -- format comes from our own i18n table
const line = util.format(translations[key], name);
```

If the format can come from a user, do not disable the rule. Use a fixed format and pass the user's value as an argument: `util.format('%s', value)`.

## Further Reading

- **[CWE-134](https://cwe.mitre.org/data/definitions/134.html)** - Format string vulnerability
- **[OWASP Format String](https://owasp.org/www-community/attacks/Format_string_attack)** - Attack techniques

## Related Rules

- [`no-sql-injection`](./no-sql-injection.md) - SQL injection prevention
- [`detect-eval-with-expression`](./detect-eval-with-expression.md) - Code injection prevention