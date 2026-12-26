const { tag } = require('../../lib.cjs');

const PORT = {
  Ssh: 'ec2.Port.tcp(22)',
  Rdp: 'ec2.Port.tcp(3389)',
  Https: 'ec2.Port.tcp(443)',
  AllTraffic: 'ec2.Port.allTraffic()',
  AnyPortVar: 'ec2.Port.tcp(port)',
};
const PEER = {
  AnyV4: 'ec2.Peer.anyIpv4()',
  AnyV6: 'ec2.Peer.anyIpv6()',
  Office: "ec2.Peer.ipv4('10.0.0.0/8')",
  PeerVar: 'ec2.Peer.ipv4(office)',
};

module.exports = {
  domain: 40, // 5 ports x 4 peers x 2 sources
  traces: 600,
  pkg: 'eslint-plugin-lambda-security',
  rule: 'no-open-admin-port',
  filename: 'lib/stack.ts',
  key: (s) => `${tag(s.port)}|${tag(s.peer)}|${tag(s.src)}`,
  code: (s) => {
    const from = tag(s.src) === 'Cdk' ? 'aws-cdk-lib/aws-ec2' : 'other-lib';
    return [
      "import 'aws-cdk-lib';",
      `import * as ec2 from '${from}';`,
      'declare const port: number;',
      'declare const office: string;',
      `sg.addIngressRule(${PEER[tag(s.peer)]}, ${PORT[tag(s.port)]});`,
    ].join('\n');
  },
  model: (s) => s.verdict,
};
