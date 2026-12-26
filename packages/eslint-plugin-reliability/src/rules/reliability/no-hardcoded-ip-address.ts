/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-hardcoded-ip-address
 * A string whose whole value is an IPv4 or IPv6 address (optionally with a
 * `/prefix` length) is a deployment detail baked into the code: the address
 * changes when the service moves, and the code has to be rebuilt to follow it.
 * The rule decides by parsing, never by guessing what a host is for: the value
 * must be a well-formed address, in decimal, or in the octal and hexadecimal
 * dotted forms that resolvers also accept.
 *
 * Addresses whose meaning is fixed by the IP standards and the same on every
 * deployment are not deployment details and are not reported: the unspecified
 * address (`0.0.0.0`, `::`), loopback (`127.0.0.0/8`, `::1`), the limited
 * broadcast address, and the documentation ranges reserved for examples
 * (RFC 5737, RFC 3849). Private ranges (`10.*`, `192.168.*`) are NOT exempt:
 * they differ per network. Test files are skipped (`ignoreTestFiles`, default
 * true): a fixture address is the point of a test.
 */
import { isIP } from 'node:net';
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isTestFilePath,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'hardcodedIp';
type RuleOptions = [{ ignoreTestFiles?: boolean }?];

type Octets = readonly [number, number, number, number];

const CIDR_SUFFIX = /^([^/]+)\/\d{1,3}$/;
const OCTAL_OCTET = /^0[0-7]*$/;
const DECIMAL_OCTET = /^[1-9]\d*$/;
const HEX_OCTET = /^0[xX][0-9a-fA-F]+$/;

/**
 * IPv4 addresses that mean the same thing on every deployment.
 *
 * @vocabulary IANA IPv4 Special-Purpose Address Registry, RFC 5737 (documentation),
 * RFC 1122 (this network, loopback), RFC 919 (limited broadcast); `2.5.*` is the
 * X.500 arc of ASN.1 object identifiers, which are dotted strings that look like addresses.
 */
function isFixedMeaningV4([a, b, c, d]: Octets): boolean {
  if (a === 127 || a === 0) return true;
  if (a === 255 && b === 255 && c === 255 && d === 255) return true;
  if (a === 2 && b === 5) return true;
  return (
    (a === 192 && b === 0 && c === 2) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  );
}

/** The four octets of a dotted IPv4 address in decimal, octal or hex form. */
function v4Octets(text: string): Octets | undefined {
  const parts = text.split('.');
  if (parts.length !== 4) return undefined;
  const values: number[] = [];
  let decimal = 0;
  let proven = false;
  for (const part of parts) {
    if (OCTAL_OCTET.test(part)) {
      values.push(Number.parseInt(part, 8));
      // `0300` read as decimal is 300, which no octet can be: only octal explains it.
      proven ||= Number(part) > 255;
    } else if (HEX_OCTET.test(part)) {
      values.push(Number.parseInt(part, 16));
      proven = true;
    } else if (DECIMAL_OCTET.test(part)) {
      values.push(Number.parseInt(part, 10));
      decimal++;
    } else return undefined;
  }
  // `1.2.03.4` is a version-like string; mixed forms count only when a part proves the base.
  if (decimal > 0 && !proven) return undefined;
  if (values.some((value) => value > 255)) return undefined;
  return values as unknown as Octets;
}

/** The eight 16-bit groups of a valid IPv6 address, an embedded IPv4 tail included. */
function v6Groups(text: string): number[] {
  const bare = text.split('%')[0];
  let address = bare;
  if (bare.includes('.')) {
    const cut = bare.lastIndexOf(':') + 1;
    const [a, b, c, d] = bare.slice(cut).split('.').map(Number);
    address = `${bare.slice(0, cut)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head, tail] = address.split('::');
  const first = head ? head.split(':') : [];
  const last = tail === undefined ? [] : tail ? tail.split(':') : [];
  const gap = tail === undefined ? 0 : 8 - first.length - last.length;
  return [...first, ...Array.from({ length: gap }, () => '0'), ...last].map(
    (group) => Number.parseInt(group, 16),
  );
}

function isFixedMeaningV6(text: string): boolean {
  const g = v6Groups(text);
  const zeroUpTo = (end: number) =>
    g.slice(0, end).every((group) => group === 0);
  // `::` and `::1`.
  if (zeroUpTo(7) && g[7] <= 1) return true;
  // 2001:db8::/32, reserved for documentation (RFC 3849).
  if (g[0] === 0x2001 && g[1] === 0xdb8) return true;
  // IPv4 carried in IPv6 (`::ffff:a.b.c.d`, `::ffff:0:a.b.c.d`) is as fixed as the IPv4 inside.
  const carriesV4 =
    zeroUpTo(4) &&
    ((g[4] === 0 && g[5] === 0xffff) || (g[4] === 0xffff && g[5] === 0));
  return (
    carriesV4 &&
    isFixedMeaningV4([g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255])
  );
}

/** Is the whole text an address, and not one of the fixed-meaning ones? */
function isHardcodedAddress(value: string): boolean {
  const address = CIDR_SUFFIX.exec(value)?.[1] ?? value;
  const kind = isIP(address);
  if (kind === 4)
    return !isFixedMeaningV4(
      address.split('.').map(Number) as unknown as Octets,
    );
  if (kind === 6) return !isFixedMeaningV6(address);
  const octets = v4Octets(address);
  return octets !== undefined && !isFixedMeaningV4(octets);
}

export const noHardcodedIpAddress = createRule<RuleOptions, MessageIds>({
  name: 'no-hardcoded-ip-address',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-hardcoded-ip-address.md',
      description: 'Disallow IP addresses hardcoded in string literals',
    },
    messages: {
      hardcodedIp: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Hardcoded IP address',
        description:
          'The address {{ip}} is hardcoded; it changes when the service moves and the code must be rebuilt to follow',
        severity: 'MEDIUM',
        fix: 'Read the address from configuration or resolve a host name at runtime',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-hardcoded-ip-address.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignoreTestFiles: {
            type: 'boolean',
            default: true,
            description: 'Skip test files.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ ignoreTestFiles: true }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node, value: string): void => {
      if (!isHardcodedAddress(value)) return;
      // Read per report, not in createOnce: options and filename are per file.
      if (
        (context.options[0]?.ignoreTestFiles ?? true) &&
        isTestFilePath(context.filename)
      )
        return;
      context.report({ node, messageId: 'hardcodedIp', data: { ip: value } });
    };

    return {
      Literal(node: TSESTree.Literal) {
        if (typeof node.value === 'string') check(node, node.value);
      },
      TemplateLiteral(node: TSESTree.TemplateLiteral) {
        if (
          node.expressions.length === 0 &&
          node.parent.type !== AST_NODE_TYPES.TaggedTemplateExpression
        )
          check(node, String(node.quasis[0].value.cooked));
      },
    };
  },
});
