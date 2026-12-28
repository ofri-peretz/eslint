/**
 * Boundaries and look-alikes of the CDK checks, each one found by a surviving
 * mutant: another construct or method with the same shape, a port range that
 * starts or ends on the admin port, a value of the wrong type.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import { noOpenAdminPort } from './no-open-admin-port';
import { noPublicApiGatewayMethod } from './no-public-api-gateway-method';
import { requireSecureS3Bucket } from './require-secure-s3-bucket';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

const quiet = (service: string, line: string) => ({
  code: `import * as m from 'aws-cdk-lib/aws-${service}';\n${line}`,
  filename: 'lib/stack.ts',
});
const rule = (peer: string, port: string) =>
  `sg.addIngressRule(${peer}, ${port});`;
const open = 'm.Peer.anyIpv4()';
const l1 = (cls: string, props: string) => `new m.${cls}(this, 'I', ${props});`;
const world = "cidrIp: '0.0.0.0/0'";

ruleTester.run('no-open-admin-port (boundaries)', noOpenAdminPort, {
  valid: [
    {
      name: 'a port written as a string',
      ...quiet('ec2', rule(open, "m.Port.tcp('22')")),
    },
    {
      name: 'another allTraffic',
      ...quiet('ec2', rule(open, 'm.Other.allTraffic()')),
    },
    {
      name: 'a UDP range',
      ...quiet('ec2', rule(open, 'm.Port.udpRange(0, 100)')),
    },
    {
      name: 'another anyIpv4',
      ...quiet('ec2', rule('m.Other.anyIpv4()', 'm.Port.tcp(22)')),
    },
    {
      name: 'the IPv6 wildcard given to ipv4',
      ...quiet('ec2', rule("m.Peer.ipv4('::/0')", 'm.Port.tcp(22)')),
    },
    {
      name: 'the IPv4 wildcard given to ipv6',
      ...quiet('ec2', rule("m.Peer.ipv6('0.0.0.0/0')", 'm.Port.tcp(22)')),
    },
    {
      name: 'a private range',
      ...quiet('ec2', rule("m.Peer.ipv4('10.0.0.0/8')", 'm.Port.tcp(22)')),
    },
    {
      name: 'another peer method holding the wildcard',
      ...quiet('ec2', rule("m.Peer.prefixList('0.0.0.0/0')", 'm.Port.tcp(22)')),
    },
    {
      name: 'another construct with ingress props',
      ...quiet('ec2', l1('CfnOther', `{ ${world}, fromPort: 22, toPort: 22 }`)),
    },
    {
      name: 'a member of the ingress construct',
      ...quiet(
        'ec2',
        l1(
          'CfnSecurityGroupIngress.X',
          `{ ${world}, fromPort: 22, toPort: 22 }`,
        ),
      ),
    },
    {
      name: 'no lower port',
      ...quiet(
        'ec2',
        l1('CfnSecurityGroupIngress', `{ ${world}, toPort: 22 }`),
      ),
    },
    {
      name: 'no upper port',
      ...quiet(
        'ec2',
        l1('CfnSecurityGroupIngress', `{ ${world}, fromPort: 22 }`),
      ),
    },
  ],
  invalid: [
    {
      name: 'a range that is only the admin port',
      ...quiet('ec2', rule(open, 'm.Port.tcpRange(22, 22)')),
      errors: [{ messageId: 'openAdminPort' }],
    },
  ],
});

const method = (value: string) =>
  `resource.addMethod('GET', integration, { authorizationType: ${value} });`;

ruleTester.run(
  'no-public-api-gateway-method (look-alikes)',
  noPublicApiGatewayMethod,
  {
    valid: [
      {
        name: 'NONE of another enum',
        ...quiet('apigateway', method('m.Other.NONE')),
      },
      {
        name: 'a member below NONE',
        ...quiet('apigateway', method('m.AuthorizationType.NONE.x')),
      },
      {
        name: 'the NONE string on another construct',
        ...quiet('apigateway', l1('CfnOther', "{ authorizationType: 'NONE' }")),
      },
      {
        name: 'the NONE string on another apigatewayv2 construct',
        ...quiet(
          'apigatewayv2',
          l1('CfnOther', "{ authorizationType: 'NONE' }"),
        ),
      },
    ],
    invalid: [],
  },
);

const bucket = (block: string) =>
  `new m.Bucket(this, 'B', { blockPublicAccess: ${block}, enforceSSL: true, versioned: true });`;

ruleTester.run('require-secure-s3-bucket (boundaries)', requireSecureS3Bucket, {
  valid: [
    {
      name: 'another s3 construct given false',
      ...quiet('s3', bucket('new m.Other({ a: false })')),
    },
    {
      name: 'every protection left on',
      ...quiet(
        's3',
        bucket('new m.BlockPublicAccess({ blockPublicAcls: true })'),
      ),
    },
    {
      name: 'a grant on a parameter',
      ...quiet('s3', 'function share(b) { b.grantPublicAccess(); }'),
    },
    {
      name: 'a grant on another construct',
      ...quiet('s3', 'const b = new m.Other(); b.grantPublicAccess();'),
    },
    {
      name: 'a member of Bucket',
      ...quiet('s3', "new m.Bucket.Other(this, 'B', {});"),
    },
  ],
  invalid: [
    {
      name: 'one protection of two switched off',
      ...quiet(
        's3',
        bucket(
          'new m.BlockPublicAccess({ blockPublicAcls: true, ignorePublicAcls: false })',
        ),
      ),
      errors: [{ messageId: 'publicBucket' }],
    },
    {
      name: 'the message names the missing prop',
      ...quiet(
        's3',
        "new m.Bucket(this, 'B', { blockPublicAccess: m.BlockPublicAccess.BLOCK_ALL, enforceSSL: true });",
      ),
      errors: [
        {
          messageId: 'noVersioning',
          data: { reason: 'versioned is not set' },
        },
      ],
    },
  ],
});
