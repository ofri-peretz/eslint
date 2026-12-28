const { tag } = require('../../lib.cjs');

const MODULE = { Instance: 'rds', Cluster: 'rds', CfnDb: 'rds', Dms: 'dms' };
const CLASS = {
  Instance: 'DatabaseInstance',
  Cluster: 'DatabaseCluster',
  CfnDb: 'CfnDBInstance',
  Dms: 'CfnReplicationInstance',
};

module.exports = {
  domain: 96, // 4 constructs x 4 flag values x 3 subnet choices x 2 sources
  traces: 800,
  pkg: 'eslint-plugin-lambda-security',
  rule: 'no-public-database-instance',
  filename: 'lib/db.ts',
  key: (s) =>
    `${tag(s.construct)}|${tag(s.flag)}|${tag(s.subnet)}|${tag(s.src)}`,
  code: (s) => {
    const c = tag(s.construct);
    const flag = tag(s.flag);
    const subnet = tag(s.subnet);
    const from =
      tag(s.src) === 'Cdk' ? `aws-cdk-lib/aws-${MODULE[c]}` : 'other-lib';
    const props = [];
    if (flag !== 'Absent') {
      props.push(
        `publiclyAccessible: ${flag === 'Dynamic' ? 'open' : flag === 'True'}`,
      );
    }
    if (subnet !== 'None') {
      props.push(
        `vpcSubnets: { subnetType: ec2.SubnetType.${subnet === 'Public' ? 'PUBLIC' : 'PRIVATE_ISOLATED'} }`,
      );
    }
    return [
      "import * as ec2 from 'aws-cdk-lib/aws-ec2';",
      `import * as m from '${from}';`,
      'declare const open: boolean;',
      `new m.${CLASS[c]}(this, 'D', { ${props.join(', ')} });`,
    ].join('\n');
  },
  model: (s) => s.verdict,
};
