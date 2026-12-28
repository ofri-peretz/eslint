const { tag } = require('../../lib.cjs');

const SERVICE = {
  Topic: 'sns',
  CfnTopic: 'sns',
  Queue: 'sqs',
  CfnQueue: 'sqs',
};
// `Off` is how each construct says "no encryption"; a topic has no such value,
// so for a topic it is another prop and no key.
const PROPS = {
  Topic: {
    On: 'masterKey: key',
    Off: "topicName: 't'",
    Dynamic: 'masterKey: key',
  },
  CfnTopic: {
    On: "kmsMasterKeyId: 'alias/aws/sns'",
    Off: "topicName: 't'",
    Dynamic: 'kmsMasterKeyId: key',
  },
  Queue: {
    On: 'encryption: m.QueueEncryption.SQS_MANAGED',
    Off: 'encryption: m.QueueEncryption.UNENCRYPTED',
    Dynamic: 'encryption: key',
  },
  CfnQueue: {
    On: 'sqsManagedSseEnabled: true',
    Off: 'sqsManagedSseEnabled: false',
    Dynamic: 'sqsManagedSseEnabled: key',
  },
};

module.exports = {
  domain: 32, // 4 constructs x 4 settings x 2 sources
  traces: 600,
  pkg: 'eslint-plugin-lambda-security',
  rule: 'require-encrypted-messaging',
  filename: 'lib/stack.ts',
  key: (s) => `${tag(s.construct)}|${tag(s.setting)}|${tag(s.src)}`,
  code: (s) => {
    const c = tag(s.construct);
    const from =
      tag(s.src) === 'Cdk' ? `aws-cdk-lib/aws-${SERVICE[c]}` : 'other-lib';
    return [
      "import 'aws-cdk-lib';",
      `import * as m from '${from}';`,
      'declare const key: any;',
      `new m.${c}(this, 'X', { ${PROPS[c][tag(s.setting)] ?? ''} });`,
    ].join('\n');
  },
  model: (s) => s.verdict,
};
