const { tag } = require('../../lib.cjs');

const LEN = {
  Short: '1024',
  JustShort: '2047',
  Floor: '2048',
  Long: '4096',
  Unknown: 'bits',
};
const TYPE = { Rsa: 'rsa', Dsa: 'dsa', Ec: 'ec' };

module.exports = {
  pkg: 'eslint-plugin-node-security',
  rule: 'no-short-key-size',
  domain: 150, // 5 bindings x 2 functions x 3 key types x 5 lengths
  traces: 900,
  key: (s) => `${tag(s.binding)}|${tag(s.fn)}|${tag(s.keyType)}|${tag(s.len)}`,
  config: () => undefined,
  code: (s) => {
    const f = tag(s.fn) === 'Sync' ? 'generateKeyPairSync' : 'generateKeyPair';
    const cb = tag(s.fn) === 'Sync' ? '' : ', cb';
    const a = `'${TYPE[tag(s.keyType)]}', { modulusLength: ${LEN[tag(s.len)]} }${cb}`;
    return {
      Named: `import { ${f} } from 'node:crypto';\n${f}(${a});`,
      Renamed: `import { ${f} as gen } from 'node:crypto';\ngen(${a});`,
      Namespace: `import * as crypto from 'node:crypto';\ncrypto.${f}(${a});`,
      RequireWhole: `const crypto = require('crypto');\ncrypto.${f}(${a});`,
      Local: `const crypto = { ${f}() {} };\ncrypto.${f}(${a});`,
    }[tag(s.binding)];
  },
  model: (s) => s.verdict,
};
