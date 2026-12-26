---
title: no-hardcoded-ip-address
description: Disallow IP addresses written into string literals, which tie code to one deployment.
tags: ['reliability', 'configuration']
category: quality
autofix: false
---

> **Keywords:** no-hardcoded-ip-address, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A string whose whole value is an IP address (`'10.0.4.17'`, `'2001:4860:4860::8888'`, a CIDR such as `'10.0.0.0/8'`) is a deployment detail baked into the code: when the service moves, the code has to be rebuilt. The rule decides by parsing the value, never by guessing what a host is for, and it understands the decimal, octal and hexadecimal dotted IPv4 forms and every IPv6 spelling, including an embedded IPv4 tail and a zone id. Addresses whose meaning is fixed by the IP standards and is the same on every deployment are not reported: unspecified (`0.0.0.0`, `::`), loopback, limited broadcast, and the documentation ranges reserved for examples. Private ranges (`10.*`, `192.168.*`) differ per network and are reported. Test files are skipped by default.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                    |
| **Auto-Fix** | No                                                                                        |
| **Category** | Reliability                                                                               |
| **Same as**  | [`sonarjs/no-hardcoded-ip`](https://sonarsource.github.io/rspec/#/rspec/S1313/javascript) |

## Examples

### ❌ Incorrect

```js
const primary = '203.0.114.9';
const gateway = '192.168.1.1';
const dns = `2001:4860:4860::8888`;
```

### ✅ Correct

```js
const primary = process.env.PRIMARY_HOST;
const bind = '127.0.0.1'; // loopback is the same everywhere
const any = '0.0.0.0';
const version = '1.2.3'; // not an address
```

## What is not reported

- A string that is not exactly an address (`'1.2.3'`, `'http://10.0.0.1'`, `'10.0.0.1:80'`, a sentence containing an address).
- Loopback, unspecified, limited broadcast, and the RFC 5737 / RFC 3849 documentation ranges. This is the one place the rule differs from sonarjs's own tests: sonarjs reports `2001:0db8:3c4d:0015:0000:0000:1a2f:1a2b` yet accepts `2001:db8:acad:1::ff`, which are both inside `2001:db8::/32`. We decide by range, so both are exempt (6 of 7 sonarjs cases match).
- ASN.1 object identifiers in the `2.5.*` arc, which are dotted numbers that look like addresses.
- Template literals with an interpolation, and tagged templates.
- Test files (`*.test.*`, `*.spec.*`, `__tests__`) unless `ignoreTestFiles` is `false`.

## Options

```js
{
  'reliability/no-hardcoded-ip-address': ['warn', { ignoreTestFiles: true }]
}
```

| Option            | Type      | Default | Meaning                         |
| ----------------- | --------- | ------- | ------------------------------- |
| `ignoreTestFiles` | `boolean` | `true`  | Skip files recognised as tests. |

## When Not To Use It

Turn it off in code whose job is to name addresses: a network-policy library, a firewall rule table, a DNS or CIDR parser. Keep the address in a configuration file and read it from there where you can. The rule is on as a warning in the recommended preset.

## Known False Negatives

- An address assembled from parts (`['10', '0', '0', '1'].join('.')`) is not tracked.
- A dotted object identifier in the `2.5.*` arc is treated as not an address.
- A version string that happens to have four numeric parts (`'1.2.3.4'`) is reported: it parses as an address and the rule does not guess intent.
