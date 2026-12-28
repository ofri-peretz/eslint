/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noHardcodedIpAddress } from './no-hardcoded-ip-address';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const ip = (value: string) => [
  { messageId: 'hardcodedIp' as const, data: { ip: value } },
];

ruleTester.run('no-hardcoded-ip-address', noHardcodedIpAddress, {
  valid: [
    ...[
      '127.0.0.1',
      '127.0.255.0',
      '0.0.0.0',
      '0.0.0.0/0',
      '255.255.255.255',
      '192.0.2.5',
      '198.51.100.5',
      '203.0.113.5',
      '::1',
      '0:0:0:0:0:0:0:1',
      '::1/128',
      '::',
      '0:0:0:0:0:0:0:0',
      '2001:db8:acad:1::ff',
      '2001:DB8::1',
      '::ffff:127.0.0.1',
      '::ffff:0:127.0.0.0',
      '::ffff:0:198.51.100.5',
      '0.00.0.0',
      '0177.0000.0000.0001',
      '2.5.4.3',
    ].map((value) => ({
      name: `${value} has one meaning on every deployment`,
      code: `address = "${value}";`,
    })),
    ...[
      '0.0.0.0:8080',
      '[1.1.1.1]',
      '1.2.03.4',
      '7f.00.00.01',
      '256.1.1.1',
      '1.2.3',
      '1.2.3.4.5',
      'localhost',
      'example.com',
      '12:30',
      '::g',
      '10.0.0.1 and more',
      '',
      '/32',
      'v1.2.3.4',
      '08.08.08.08',
      '0777.0.0.00',
    ].map((value) => ({
      name: `${JSON.stringify(value)} is not an address`,
      code: `address = ${JSON.stringify(value)};`,
    })),
    { name: 'a number', code: 'address = 42;' },
    { name: 'a regex', code: 'const r = /10.0.0.1/;' },
    {
      name: 'a template with an interpolation',
      code: 'const a = `10.0.0.${last}`;',
    },
    {
      name: 'a tagged template is not a plain string',
      code: 'const a = tag`10.0.0.1`;',
    },
    {
      name: 'a template of a non-address',
      code: 'const a = `host`;',
    },
    {
      name: 'an address in a comment',
      code: '// connect to 10.0.0.1\nconst a = 1;',
    },
    {
      name: 'a test file, by default',
      code: 'const a = "10.0.0.1";',
      filename: 'src/api.test.ts',
    },
    {
      name: 'a test directory, by default',
      code: 'const a = "10.0.0.1";',
      filename: 'test/helpers/net.ts',
    },
  ],
  invalid: [
    ...['192.168.12.42', '10.10.10.1', '8.8.8.8', '10.10.10.1/32'].map(
      (value) => ({
        name: `${value} is an environment-specific address`,
        code: `address = "${value}";`,
        errors: ip(value),
      }),
    ),
    {
      name: 'an IPv6 address',
      code: 'address = "2001:0db9:3c4d:0015:0000:0000:1a2f:1a2b";',
      errors: ip('2001:0db9:3c4d:0015:0000:0000:1a2f:1a2b'),
    },
    {
      name: 'a compressed IPv6 address',
      code: 'address = "fe80::1";',
      errors: ip('fe80::1'),
    },
    {
      name: 'an IPv6 address that ends in a double colon',
      code: 'address = "2606:4700::";',
      errors: ip('2606:4700::'),
    },
    {
      name: 'an IPv6 address with a zone',
      code: 'address = "fe80::1%eth0";',
      errors: ip('fe80::1%eth0'),
    },
    {
      name: 'an IPv6 address with a prefix length',
      code: 'allow = "2606:4700::/32";',
      errors: ip('2606:4700::/32'),
    },
    {
      name: 'an address embedded in IPv6',
      code: 'address = "::ffff:10.10.10.1";',
      errors: ip('::ffff:10.10.10.1'),
    },
    {
      name: 'an address in the translated IPv4 form',
      code: 'address = "::ffff:0:10.10.10.1";',
      errors: ip('::ffff:0:10.10.10.1'),
    },
    {
      name: 'a documentation-like prefix that is not 2001:db8',
      code: 'address = "2001:db9::1";',
      errors: ip('2001:db9::1'),
    },
    {
      name: 'the loopback prefix on a non-loopback IPv6',
      code: 'address = "::2";',
      errors: ip('::2'),
    },
    {
      name: 'a fully written IPv6 that only resembles the mapped form',
      code: 'address = "0:0:0:1:0:ffff:7f00:1";',
      errors: ip('0:0:0:1:0:ffff:7f00:1'),
    },
    {
      name: 'octal octets',
      code: 'address = "0012.0012.0012.0001";',
      errors: ip('0012.0012.0012.0001'),
    },
    {
      name: 'octal octets mixed with decimal ones',
      code: 'address = "0300.168.0.1";',
      errors: ip('0300.168.0.1'),
    },
    {
      name: 'hex octets mixed with decimal ones',
      code: 'address = "0xa.10.10.1";',
      errors: ip('0xa.10.10.1'),
    },
    {
      name: 'hex octets',
      code: 'address = "0xa.0xa.0xa.0x1";',
      errors: ip('0xa.0xa.0xa.0x1'),
    },
    {
      name: 'an address as a call argument',
      code: 'server.listen(8080, "10.1.2.3");',
      errors: ip('10.1.2.3'),
    },
    {
      name: 'an address in an object',
      code: 'const cfg = { host: "10.1.2.3" };',
      errors: ip('10.1.2.3'),
    },
    {
      name: 'an address as a property key',
      code: 'const cfg = { "10.1.2.3": "db" };',
      errors: ip('10.1.2.3'),
    },
    {
      name: 'an interpolation-free template',
      code: 'const host = `10.1.2.3`;',
      errors: ip('10.1.2.3'),
    },
    {
      name: 'a broadcast-like address that is not the limited broadcast',
      code: 'const b = "255.255.255.0";',
      errors: ip('255.255.255.0'),
    },
    {
      name: 'a neighbour of a documentation range',
      code: 'const a = "192.0.3.5"; const b = "198.51.101.5"; const c = "203.0.114.5";',
      errors: [ip('192.0.3.5')[0], ip('198.51.101.5')[0], ip('203.0.114.5')[0]],
    },
    {
      name: 'the 2.x network that is not the X.500 arc',
      code: 'const a = "2.6.4.3";',
      errors: ip('2.6.4.3'),
    },
    {
      name: 'a test file with ignoreTestFiles: false',
      code: 'const a = "10.0.0.1";',
      filename: 'src/api.test.ts',
      options: [{ ignoreTestFiles: false }],
      errors: ip('10.0.0.1'),
    },
    {
      name: 'a directory that only resembles a test directory',
      code: 'const a = "10.0.0.1";',
      filename: 'src/testimonials/net.ts',
      errors: ip('10.0.0.1'),
    },
  ],
});
