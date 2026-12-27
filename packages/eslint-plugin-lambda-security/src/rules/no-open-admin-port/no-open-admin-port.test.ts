import { describe, it, afterAll } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

import { noOpenAdminPort } from './index';

const cdk = "import * as ec2 from 'aws-cdk-lib/aws-ec2';\n";

ruleTester.run('no-open-admin-port', noOpenAdminPort, {
  valid: [
    {
      name: 'HTTPS open to all',
      code: cdk + 'sg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(443));',
    },
    {
      name: 'SSH from one network',
      code:
        cdk +
        "sg.addIngressRule(ec2.Peer.ipv4('10.0.0.0/8'), ec2.Port.tcp(22));",
    },
    {
      name: 'a port from a variable',
      code: cdk + 'sg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(port));',
    },
    {
      name: 'a range without admin ports',
      code:
        cdk +
        'sg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcpRange(80, 443));',
    },
    {
      name: 'CloudFormation HTTPS',
      code:
        cdk +
        "new ec2.CfnSecurityGroupIngress(this, 'I', { cidrIp: '0.0.0.0/0', fromPort: 443, toPort: 443 });",
    },
    {
      name: 'CloudFormation private SSH',
      code:
        cdk +
        "new ec2.CfnSecurityGroupIngress(this, 'I', { cidrIp: '10.0.0.0/8', fromPort: 22, toPort: 22 });",
    },
  ],
  invalid: [
    {
      name: 'SSH from any IPv4',
      code: cdk + 'sg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(22));',
      errors: [{ messageId: 'openAdminPort' }],
    },
    {
      name: 'RDP from any IPv6',
      code: cdk + 'sg.addIngressRule(ec2.Peer.anyIpv6(), ec2.Port.tcp(3389));',
      errors: [{ messageId: 'openAdminPort' }],
    },
    {
      name: 'a literal open CIDR',
      code:
        cdk +
        "sg.addIngressRule(ec2.Peer.ipv4('0.0.0.0/0'), ec2.Port.allTraffic());",
      errors: [{ messageId: 'openAdminPort' }],
    },
    {
      name: 'a range covering SSH',
      code:
        cdk +
        'sg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcpRange(20, 30));',
      errors: [{ messageId: 'openAdminPort' }],
    },
    {
      name: 'all TCP',
      code: cdk + 'sg.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.allTcp());',
      errors: [{ messageId: 'openAdminPort' }],
    },
    {
      name: 'CloudFormation open SSH',
      code:
        cdk +
        "new ec2.CfnSecurityGroupIngress(this, 'I', { cidrIp: '0.0.0.0/0', fromPort: 22, toPort: 22 });",
      errors: [{ messageId: 'openAdminPort' }],
    },
    {
      name: 'CloudFormation open RDP over IPv6',
      code:
        cdk +
        "new ec2.CfnSecurityGroupIngress(this, 'I', { cidrIpv6: '::/0', fromPort: 3000, toPort: 4000 });",
      errors: [{ messageId: 'openAdminPort' }],
    },
  ],
});
