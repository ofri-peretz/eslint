const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const VALUE = {
  Public4: '203.0.114.9',
  Private4: '192.168.1.1',
  OctalDotted: '0300.0250.0.1',
  Cidr: '10.0.0.0/8',
  Public6: '2001:4860:4860::8888',
  Loopback4: '127.0.0.1',
  Unspecified4: '0.0.0.0',
  Doc4: '192.0.2.1',
  Loopback6: '::1',
  Version: '1.2.3',
  WithPort: '10.0.0.1:80',
  Hostname: 'example.com',
};

const POS = {
  StringLiteral: (v) => `const a = '${v}';`,
  PlainTemplate: (v) => `const a = \`${v}\`;`,
  InterpolatedTemplate: (v) => `const a = \`\${host}${v}\`;`,
  TaggedTemplate: (v) => `const a = tag\`${v}\`;`,
};

module.exports = {
  rule: 'no-hardcoded-ip-address',
  domain: 12 * 4 * 2,
  traces: 1500,
  key: keyOf('value', 'pos', 'file'),
  filename: (s) => (tag(s.file) === 'Test' ? 'src/app.test.ts' : 'src/app.ts'),
  code: (s) =>
    [
      'declare const host: string;',
      'declare function tag(s: TemplateStringsArray): string;',
      POS[tag(s.pos)](VALUE[tag(s.value)]),
      '',
    ].join('\n'),
};
