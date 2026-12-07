Ecosystem-wide terms: [Interlace GLOSSARY](https://github.com/ofri-peretz/interlace/blob/main/GLOSSARY.md). This file defines only terms local to eslint.

# Interlace ESLint

Security-focused ESLint plugins, each shipped with an oxlint alias, whose findings carry a CWE, an OWASP mapping and the fix.

## Language

**Rule**:
One ESLint check in a plugin: its detector, messages, docs page and tests.
_Avoid_: Lint, check (alone)

**Security plugin**:
A package named `eslint-plugin-<ecosystem>-security` that protects one driver, framework or SDK.
_Avoid_: Protective plugin, SDK plugin

**Scope rule**:
The test that places a **Rule**: can it fire on code whose only dependency is the language and platform? If not, it belongs in the **Security plugin** of the SDK it needs.
_Avoid_: Taxonomy rule, placement rule

**Detection gate**:
The condition a **Rule** needs before it can fire, such as a driver's `.query()` sink; it decides plugin scope, not the vulnerability class.
_Avoid_: Trigger, precondition

**Oxlint alias**:
The `oxlint-plugin-*` twin of an ESLint plugin, so the same rules run on oxlint.
_Avoid_: Oxlint port, shim

**Plugin key**:
The namespace a plugin registers its rules under; pre-rename keys (`pg/`, `jwt/`) stay as aliases.
_Avoid_: Prefix, namespace

**Flagship rule**:
A **Rule** that meets all five flagship criteria and is held to the stricter false-positive bar.
_Avoid_: Top rule, hero rule

**Type-aware rule**:
A **Rule** that uses TypeScript type information; kept only if syntax alone cannot reproduce its true positives.
_Avoid_: Typed rule

**LLM message**:
The `formatLLMMessage` text of a finding: what, CWE, and the fix, written for the AI that will act on it.
_Avoid_: Error message, report text

**Fixture**:
A small code sample a rule's tests assert on, and that mutation testing must be noticed by.
_Avoid_: Test case, sample

**Interlace Lint Bench (ILB)**:
The benchmark suites in `benchmarks/` that score the plugins against competitors.
_Avoid_: Benchmark suite, bench
