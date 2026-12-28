import { describe, it, afterAll } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

import { requireEncryptedMessaging } from './index';

const cdk =
  "import * as sns from 'aws-cdk-lib/aws-sns';\nimport * as sqs from 'aws-cdk-lib/aws-sqs';\n";

ruleTester.run('require-encrypted-messaging', requireEncryptedMessaging, {
  valid: [
    {
      name: 'topic with a key',
      code: cdk + "new sns.Topic(this, 'T', { masterKey: key });",
    },
    {
      name: 'CloudFormation topic with a key',
      code: cdk + "new sns.CfnTopic(this, 'T', { kmsMasterKeyId: id });",
    },
    {
      name: 'topic props from a variable',
      code: cdk + "new sns.Topic(this, 'T', props);",
    },
    {
      name: 'queue with its default encryption',
      code: cdk + "new sqs.Queue(this, 'Q');",
    },
    {
      name: 'queue with KMS',
      code:
        cdk +
        "new sqs.Queue(this, 'Q', { encryption: sqs.QueueEncryption.KMS });",
    },
    {
      name: 'CloudFormation queue with managed SSE',
      code:
        cdk + "new sqs.CfnQueue(this, 'Q', { sqsManagedSseEnabled: true });",
    },
    {
      name: 'CloudFormation queue with a key',
      code: cdk + "new sqs.CfnQueue(this, 'Q', { kmsMasterKeyId: id });",
    },
  ],
  invalid: [
    {
      name: 'topic with no props',
      code: cdk + "new sns.Topic(this, 'T');",
      errors: [{ messageId: 'unencryptedMessaging' }],
    },
    {
      name: 'topic without a key',
      code: cdk + "new sns.Topic(this, 'T', { displayName: 'x' });",
      errors: [{ messageId: 'unencryptedMessaging' }],
    },
    {
      name: 'CloudFormation topic without a key',
      code: cdk + "new sns.CfnTopic(this, 'T', {});",
      errors: [{ messageId: 'unencryptedMessaging' }],
    },
    {
      name: 'queue explicitly unencrypted',
      code:
        cdk +
        "new sqs.Queue(this, 'Q', { encryption: sqs.QueueEncryption.UNENCRYPTED });",
      errors: [{ messageId: 'unencryptedMessaging' }],
    },
    {
      name: 'CloudFormation queue with nothing set',
      code: cdk + "new sqs.CfnQueue(this, 'Q', {});",
      errors: [{ messageId: 'unencryptedMessaging' }],
    },
    {
      name: 'CloudFormation queue with managed SSE off',
      code:
        cdk + "new sqs.CfnQueue(this, 'Q', { sqsManagedSseEnabled: false });",
      errors: [{ messageId: 'unencryptedMessaging' }],
    },
  ],
});
