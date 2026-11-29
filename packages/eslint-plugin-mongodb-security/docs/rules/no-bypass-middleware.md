---
title: no-bypass-middleware
description: Detects Mongoose operations that bypass middleware hooks (pre/post hooks).
tags: ['security', 'mongodb']
category: security
severity: medium
cwe: CWE-284
owasp: "A01:2021"
autofix: false
---

> **Keywords:** CWE-284, middleware, hooks, Mongoose, pre, post, security


<!-- @rule-summary -->
Detects Mongoose operations that bypass middleware hooks (pre/post hooks).
<!-- @/rule-summary -->

Detects Mongoose operations that bypass middleware hooks (pre/post hooks).

⚠️ This rule **warns** by default in the `recommended` config.

## Quick Summary

| Aspect            | Details                           |
| ----------------- | --------------------------------- |
| **CWE Reference** | CWE-284 (Improper Access Control) |
| **OWASP**         | A01:2021 - Broken Access Control  |
| **Severity**      | Medium (CVSS: 5.3)                |
| **Category**   | Security |

## Error Message Format

The rule provides **LLM-optimized error messages** (Compact 2-line format) with actionable security guidance:

```text
🔒 CWE-284 OWASP:A01 CVSS:7.5 | Improper Access Control detected | HIGH
   Fix: Review and apply the recommended fix | https://owasp.org/Top10/A01_2021/
```

### Message Components

| Component | Purpose | Example |
| :--- | :--- | :--- |
| **Risk Standards** | Security benchmarks | [CWE-284](https://cwe.mitre.org/data/definitions/284.html) [OWASP:A01](https://owasp.org/Top10/A01_2021-Injection/) [CVSS:7.5](https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=AV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH) |
| **Issue Description** | Specific vulnerability | `Improper Access Control detected` |
| **Severity & Compliance** | Impact assessment | `HIGH` |
| **Fix Instruction** | Actionable remediation | `Follow the remediation steps below` |
| **Technical Truth** | Official reference | [OWASP Top 10](https://owasp.org/Top10/A01_2021-Injection/) |

## Rule Details

Some Mongoose methods bypass middleware hooks, which may skip:

- Password hashing
- Audit logging
- Access control checks
- Data sanitization

### Methods That Bypass Middleware

| Method                      | Runs `save` Middleware? |
| --------------------------- | ----------------------- |
| `Model.updateOne()`         | ❌ No                   |
| `Model.updateMany()`        | ❌ No                   |
| `Model.findOneAndUpdate()`  | ❌ No                   |
| `Model.findByIdAndUpdate()` | ❌ No                   |
| `document.save()`           | ✅ Yes                  |

### ❌ Incorrect

```typescript
// Bypasses pre('save') middleware - password won't be hashed!
User.findByIdAndUpdate(id, { password: 'newpassword' });

// Bypasses all document middleware
User.updateMany({ role: 'user' }, { verified: true });
```

### ✅ Correct

```typescript
// Use findOne + save to trigger middleware
const user = await User.findById(id);
user.password = 'newpassword';
await user.save(); // pre('save') runs, password gets hashed

// Or use update hooks (if implemented)
userSchema.pre('findOneAndUpdate', function () {
  // Hash password here if modified
});
```

## Receiver Requirement

`updateOne()`, `findOneAndUpdate()`, `deleteMany()` and friends are are not MongoDB-exclusive. This rule only fires when the receiver is
plausibly a Mongo model, collection or database handle — a PascalCase model
identifier (`User.find(...)`), a name ending in `Model`/`Collection`/`Schema`
(`this.userModel`, the idiomatic `@InjectModel()` injection), a bare
`db`/`model`/`collection`, a `db.collection('users')` chain, or a value bound
to a `mongodb`/`mongoose` import. PascalCase counts only for a module-level
identifier, not for a property reached through `this` — `this.UserRepository`
is an injected service, not a model.

Middleware is a Mongoose feature, so the rule also needs Mongoose in the file: a Mongoose package or plugin import, a `mongoose` binding, `new Schema(...)`, `Types.ObjectId` or `.lean()`. A file that only uses the native `mongodb` driver is silent, and so is a `connection.collection('x')` handle in a file that uses both.

It stays silent on:

- Generic repository wrappers (`this.birdRepository.updateOne(...)`) — only a
  Mongoose model has pre/post middleware to bypass in the first place.
- Other ORMs that share the method vocabulary.

## What The Rule Reads

Middleware is registered in the schema module, not in the service that calls
the model, so the rule follows the receiver to it: the import behind
`@InjectModel(X.name)`, the `X` of an injected `Model<X>`, an imported
binding, or a `mongoose.model(name, schema)` whose `new Schema(...)` is in the
same file. It reads that module and every project module it imports (up to 250
files, parsed with your configured parser) and reports only if one of them
registers a write hook the call does not itself run.

- `updateOne` runs `pre('updateOne')`, `findByIdAndUpdate` runs
  `pre('findOneAndUpdate')`, `findByIdAndDelete` runs `pre('findOneAndDelete')`:
  not bypassed. Every other write hook (`save`, `validate`, a different
  method's) is skipped by the call.
- A `find` or `count` hook is not a write hook.
- `schema.plugin(...)`, or `schema.pre(event, fn)` with an event that is not a
  literal, may install any hook: the call is reported.
- A model that cannot be traced to a readable module (a function parameter, an
  unresolved import, a graph past the cap) is reported, as before.

**Remaining gap:** a hook registered where the model's import graph does not
reach is not seen. `MongooseModule.forFeatureAsync({ useFactory })` in a Nest
module file and a global `mongoose.plugin(...)` in bootstrap code import the
schema, not the other way round. A model whose only hook lives there is not
reported.

## Known False Negatives

### Dynamic Method Calls

```typescript
// ❌ NOT DETECTED
const method = 'updateOne';
Model[method]({ ... });
```

## When Not To Use It

- When you've implemented `pre('updateOne')` and similar hooks
- For operations that intentionally skip middleware

## References

- [Mongoose Middleware](https://mongoosejs.com/docs/middleware.html)
- [CWE-284](https://cwe.mitre.org/data/definitions/284.html)

## ⚙️ Options

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `allowInTests` | `boolean` | `true` | Skip this rule in `*.test.*` / `*.spec.*` files |
