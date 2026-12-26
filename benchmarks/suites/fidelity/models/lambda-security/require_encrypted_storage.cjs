const { tag } = require('../../lib.cjs');

const SERVICE = {
  Volume: 'ec2',
  EfsL2: 'efs',
  EfsL1: 'efs',
  Domain: 'opensearchservice',
};
const CLASS = {
  Volume: 'Volume',
  EfsL2: 'FileSystem',
  EfsL1: 'CfnFileSystem',
  Domain: 'Domain',
};
const PROP = {
  Volume: 'encrypted',
  EfsL2: 'encrypted',
  EfsL1: 'encrypted',
  Domain: 'encryptionAtRest',
};

function value(construct, setting) {
  if (setting === 'Dynamic') return 'flag';
  const on = setting === 'On';
  return construct === 'Domain' ? `{ enabled: ${on} }` : String(on);
}

module.exports = {
  domain: 32, // 4 constructs x 4 settings x 2 sources
  traces: 600,
  pkg: 'eslint-plugin-lambda-security',
  rule: 'require-encrypted-storage',
  filename: 'lib/stack.ts',
  key: (s) => `${tag(s.construct)}|${tag(s.setting)}|${tag(s.src)}`,
  code: (s) => {
    const c = tag(s.construct);
    const setting = tag(s.setting);
    const from =
      tag(s.src) === 'Cdk' ? `aws-cdk-lib/aws-${SERVICE[c]}` : 'other-lib';
    const prop =
      setting === 'Absent' ? '' : `, ${PROP[c]}: ${value(c, setting)}`;
    return [
      "import 'aws-cdk-lib';",
      `import * as m from '${from}';`,
      `declare const flag: boolean;`,
      `new m.${CLASS[c]}(this, 'X', { size: 1${prop} });`,
    ].join('\n');
  },
  model: (s) => s.verdict,
};
