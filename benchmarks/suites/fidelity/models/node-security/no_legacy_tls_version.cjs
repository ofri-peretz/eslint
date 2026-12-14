const { tag } = require('../../lib.cjs');

const VALUE = {
  MinVersion: {
    Old10: 'TLSv1',
    Old11: 'TLSv1.1',
    Modern12: 'TLSv1.2',
    Newest: 'TLSv1.3',
  },
  MaxVersion: {
    Old10: 'TLSv1',
    Old11: 'TLSv1.1',
    Modern12: 'TLSv1.2',
    Newest: 'TLSv1.3',
  },
  SecureProtocol: {
    Old10: 'TLSv1_method',
    Old11: 'TLSv1_1_method',
    Modern12: 'TLSv1_2_method',
    Newest: 'SSLv23_method',
  },
};

module.exports = {
  pkg: 'eslint-plugin-node-security',
  rule: 'no-legacy-tls-version',
  domain: 48, // 4 bindings x 3 options x 4 levels
  traces: 200,
  key: (s) => `${tag(s.binding)}|${tag(s.option)}|${tag(s.level)}`,
  config: () => undefined,
  code: (s) => {
    const o = tag(s.option);
    const a = `{ host, ${o[0].toLowerCase()}${o.slice(1)}: '${VALUE[o][tag(s.level)]}' }`;
    return {
      Named: `import { connect } from 'node:tls';\nconnect(${a});`,
      Namespace: `import * as tls from 'node:tls';\ntls.connect(${a});`,
      RequireWhole: `const tls = require('tls');\ntls.connect(${a});`,
      Local: `const tls = { connect() {} };\ntls.connect(${a});`,
    }[tag(s.binding)];
  },
  model: (s) => s.verdict,
};
