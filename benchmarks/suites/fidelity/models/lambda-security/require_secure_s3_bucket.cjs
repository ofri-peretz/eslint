const { tag } = require('../../lib.cjs');

const BLOCK = {
  BlockAll: 'm.BlockPublicAccess.BLOCK_ALL',
  BlockOff: 'new m.BlockPublicAccess({ blockPublicPolicy: false })',
  BlockDynamic: 'block',
};
const VALUE = { On: 'true', Off: 'false', Dynamic: 'flag' };

module.exports = {
  domain: 128, // 4 block settings x 4 ssl x 4 versioned x 2 sources
  traces: 1500,
  pkg: 'eslint-plugin-lambda-security',
  rule: 'require-secure-s3-bucket',
  filename: 'lib/stack.ts',
  key: (s) => `${tag(s.block)}|${tag(s.ssl)}|${tag(s.versioned)}|${tag(s.src)}`,
  code: (s) => {
    const from = tag(s.src) === 'Cdk' ? 'aws-cdk-lib/aws-s3' : 'other-lib';
    const props = [];
    const block = BLOCK[tag(s.block)];
    if (block) props.push(`blockPublicAccess: ${block}`);
    if (VALUE[tag(s.ssl)]) props.push(`enforceSSL: ${VALUE[tag(s.ssl)]}`);
    if (VALUE[tag(s.versioned)]) {
      props.push(`versioned: ${VALUE[tag(s.versioned)]}`);
    }
    return [
      `import * as m from '${from}';`,
      'declare const flag: boolean;',
      'declare const block: any;',
      `new m.Bucket(this, 'B', { ${props.join(', ')} });`,
    ].join('\n');
  },
  model: (s) => s.verdict,
};
