import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import { requireEncryptedStorage } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.describe = describe;

const cdk = (service: string, cls: string, props: string) => ({
  code: `import * as m from 'aws-cdk-lib/aws-${service}';
new m.${cls}(this, 'X', ${props});`,
  filename: 'lib/stack.ts',
});
const error = { messageId: 'unencryptedStorage' as const };

new RuleTester().run(
  'require-encrypted-storage (databases)',
  requireEncryptedStorage,
  {
    valid: [
      {
        name: 'quiet on rds DatabaseInstance { storageEncrypted: true }',
        ...cdk('rds', 'DatabaseInstance', '{ storageEncrypted: true }'),
      },
      {
        name: 'quiet on rds DatabaseInstance { storageEncryptionKey: key }',
        ...cdk('rds', 'DatabaseInstance', '{ storageEncryptionKey: key }'),
      },
      {
        name: 'quiet on rds DatabaseCluster { storageEncrypted: flag }',
        ...cdk('rds', 'DatabaseCluster', '{ storageEncrypted: flag }'),
      },
      {
        name: "quiet on rds CfnDBInstance { dbClusterIdentifier: 'c' }",
        ...cdk('rds', 'CfnDBInstance', "{ dbClusterIdentifier: 'c' }"),
      },
      {
        name: "quiet on rds CfnDBCluster { snapshotIdentifier: 's' }",
        ...cdk('rds', 'CfnDBCluster', "{ snapshotIdentifier: 's' }"),
      },
      {
        name: 'quiet on sagemaker CfnNotebookInstance { kmsKeyId: key.keyId }',
        ...cdk('sagemaker', 'CfnNotebookInstance', '{ kmsKeyId: key.keyId }'),
      },
    ],
    invalid: [
      {
        name: 'flags { engine }',
        ...cdk('rds', 'DatabaseInstance', '{ engine }'),
        errors: [error],
      },
      {
        name: 'flags { storageEncrypted: false }',
        ...cdk('rds', 'DatabaseCluster', '{ storageEncrypted: false }'),
        errors: [error],
      },
      {
        name: 'flags { allocatedStorage: 20 }',
        ...cdk('rds', 'CfnDBInstance', '{ allocatedStorage: 20 }'),
        errors: [error],
      },
      {
        name: 'flags {}',
        ...cdk('rds', 'CfnDBCluster', '{}'),
        errors: [error],
      },
      {
        name: "flags { instanceType: 't' }",
        ...cdk('sagemaker', 'CfnNotebookInstance', "{ instanceType: 't' }"),
        errors: [error],
      },
    ],
  },
);
