/**
 * Shapes the CDK checks must stay quiet on because they prove nothing: a value
 * from a variable, a receiver they cannot follow, a port or peer they cannot read.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import { noOpenAdminPort } from './no-open-admin-port';
import { requireEncryptedMessaging } from './require-encrypted-messaging';
import { requireEncryptedStorage } from './require-encrypted-storage';
import { requireSecureS3Bucket } from './require-secure-s3-bucket';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

const use = (service: string, line: string) => ({
  code: `import * as m from 'aws-cdk-lib/aws-${service}';\n${line}`,
  filename: 'lib/stack.ts',
});
const safe = 'enforceSSL: true, versioned: true';
const bucket = (block: string) =>
  use(
    's3',
    `new m.Bucket(this, 'B', { blockPublicAccess: ${block}, ${safe} });`,
  );

ruleTester.run('require-secure-s3-bucket (edges)', requireSecureS3Bucket, {
  valid: [
    { name: 'quiet on block', ...bucket('block') },
    {
      name: 'quiet on m.BlockPublicAccess.BLOCK_ALL',
      ...bucket('m.BlockPublicAccess.BLOCK_ALL'),
    },
    {
      name: 'quiet on new Other({ a: false })',
      ...bucket('new Other({ a: false })'),
    },
    {
      name: 'quiet on new m.BlockPublicAccess(options)',
      ...bucket('new m.BlockPublicAccess(options)'),
    },
    {
      name: 'quiet on new m.BlockPublicAccess({ ...options })',
      ...bucket('new m.BlockPublicAccess({ ...options })'),
    },
    {
      name: "quiet on new m.Bucket(this, 'B', props);",
      ...use('s3', "new m.Bucket(this, 'B', props);"),
    },
    {
      name: "quiet on new m.Bucket(this, 'B', { ...props });",
      ...use('s3', "new m.Bucket(this, 'B', { ...props });"),
    },
    {
      name: 'quiet on this.bucket.grantPublicAccess();',
      ...use('s3', 'this.bucket.grantPublicAccess();'),
    },
    {
      name: 'quiet on unknown.grantPublicAccess();',
      ...use('s3', 'unknown.grantPublicAccess();'),
    },
    {
      name: 'quiet on const other = make(); other.grantPublicAccess();',
      ...use('s3', 'const other = make(); other.grantPublicAccess();'),
    },
    {
      name: 'quiet on new Other().grantPublicAccess();',
      ...use('s3', 'new Other().grantPublicAccess();'),
    },
    {
      name: 'quiet on bucket.grantRead(role);',
      ...use('s3', 'bucket.grantRead(role);'),
    },
  ],
  invalid: [
    {
      name: "flags new m.Bucket(this, 'B', { publicReadAccess: true, ...props });",
      ...use(
        's3',
        "new m.Bucket(this, 'B', { publicReadAccess: true, ...props });",
      ),
      errors: [{ messageId: 'publicBucket' }],
    },
  ],
});

ruleTester.run(
  'require-encrypted-messaging (edges)',
  requireEncryptedMessaging,
  {
    valid: [
      { name: 'quiet on new Other();', ...use('sns', 'new Other();') },
      {
        name: 'quiet on new m.Topic.Imported();',
        ...use('sns', 'new m.Topic.Imported();'),
      },
      {
        name: "quiet on new m.Topic(this, 'T', props);",
        ...use('sns', "new m.Topic(this, 'T', props);"),
      },
      {
        name: "quiet on new m.Topic(this, 'T', { ...props });",
        ...use('sns', "new m.Topic(this, 'T', { ...props });"),
      },
      {
        name: "quiet on new m.Queue(this, 'Q');",
        ...use('sqs', "new m.Queue(this, 'Q');"),
      },
      {
        name: "quiet on new m.Queue(this, 'Q', {});",
        ...use('sqs', "new m.Queue(this, 'Q', {});"),
      },
      {
        name: "quiet on new m.Queue(this, 'Q', { encryption: chosen });",
        ...use('sqs', "new m.Queue(this, 'Q', { encryption: chosen });"),
      },
      {
        name: "quiet on new m.CfnQueue(this, 'Q', props);",
        ...use('sqs', "new m.CfnQueue(this, 'Q', props);"),
      },
      {
        name: "quiet on new m.CfnQueue(this, 'Q', { ...props });",
        ...use('sqs', "new m.CfnQueue(this, 'Q', { ...props });"),
      },
    ],
    invalid: [
      {
        name: "flags new m.CfnQueue(this, 'Q');",
        ...use('sqs', "new m.CfnQueue(this, 'Q');"),
        errors: [{ messageId: 'unencryptedMessaging' }],
      },
    ],
  },
);

const open = 'm.Peer.anyIpv4()';
const ingress = (peer: string, port: string) =>
  use('ec2', `sg.addIngressRule(${peer}, ${port});`);
const l1 = (props: string) =>
  use('ec2', `new m.CfnSecurityGroupIngress(this, 'I', ${props});`);

ruleTester.run('no-open-admin-port (edges)', noOpenAdminPort, {
  valid: [
    {
      name: 'quiet on sg.addIngressRule();',
      ...use('ec2', 'sg.addIngressRule();'),
    },
    {
      name: 'quiet on sg.addEgressRule(peer, port);',
      ...use('ec2', 'sg.addEgressRule(peer, port);'),
    },
    { name: 'quiet on m.Port.tcp(22)', ...ingress('peer', 'm.Port.tcp(22)') },
    {
      name: 'quiet on m.Port.tcp(22)',
      ...ingress('other()', 'm.Port.tcp(22)'),
    },
    {
      name: 'quiet on m.Port.tcp(22)',
      ...ingress('m.Peer.securityGroupId(id)', 'm.Port.tcp(22)'),
    },
    { name: 'quiet on open port', ...ingress(open, 'port') },
    { name: 'quiet on open m.Port.tcp', ...ingress(open, 'm.Port.tcp') },
    { name: 'quiet on m.Port.udp(22)', ...ingress(open, 'm.Port.udp(22)') },
    { name: 'quiet on m.Port.tcp(80)', ...ingress(open, 'm.Port.tcp(80)') },
    {
      name: 'quiet on m.Port.tcpRange(from, 30)',
      ...ingress(open, 'm.Port.tcpRange(from, 30)'),
    },
    {
      name: 'quiet on m.Port.tcpRange(80, 90)',
      ...ingress(open, 'm.Port.tcpRange(80, 90)'),
    },
    {
      name: "quiet on new m.Vpc(this, 'V');",
      ...use('ec2', "new m.Vpc(this, 'V');"),
    },
    { name: 'quiet on props', ...l1('props') },
    {
      name: "quiet on { cidrIp: '10.0.0.0/8', fromPort: 22, toPort: 22 }",
      ...l1("{ cidrIp: '10.0.0.0/8', fromPort: 22, toPort: 22 }"),
    },
    {
      name: "quiet on { cidrIp: '0.0.0.0/0' }",
      ...l1("{ cidrIp: '0.0.0.0/0' }"),
    },
    {
      name: "quiet on { cidrIp: '0.0.0.0/0', fromPort: 80, toPort: 90 }",
      ...l1("{ cidrIp: '0.0.0.0/0', fromPort: 80, toPort: 90 }"),
    },
  ],
  invalid: [
    {
      name: "flags { cidrIpv6: '::/0', fromPort: 0, toPort: 65535 }",
      ...l1("{ cidrIpv6: '::/0', fromPort: 0, toPort: 65535 }"),
      errors: [{ messageId: 'openAdminPort' }],
    },
    {
      name: 'flags m.Port.tcp(3389)',
      ...ingress("m.Peer.ipv6('::/0')", 'm.Port.tcp(3389)'),
      errors: [{ messageId: 'openAdminPort' }],
    },
  ],
});

ruleTester.run(
  'require-encrypted-storage (key on a domain)',
  requireEncryptedStorage,
  {
    valid: [],
    invalid: [
      {
        name: "flags new m.Domain(this, 'D', { kmsKey: key });",
        ...use(
          'opensearchservice',
          "new m.Domain(this, 'D', { kmsKey: key });",
        ),
        errors: [{ messageId: 'unencryptedStorage' }],
      },
    ],
  },
);
