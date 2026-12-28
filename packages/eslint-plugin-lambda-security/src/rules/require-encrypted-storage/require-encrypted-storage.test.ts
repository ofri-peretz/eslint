import { describe, it, afterAll } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

import { requireEncryptedStorage } from './index';

const ec2 = "import * as ec2 from 'aws-cdk-lib/aws-ec2';\n";
const efs = "import * as efs from 'aws-cdk-lib/aws-efs';\n";
const os = "import * as os from 'aws-cdk-lib/aws-opensearchservice';\n";

ruleTester.run('require-encrypted-storage', requireEncryptedStorage, {
  valid: [
    {
      name: 'an encrypted volume',
      code:
        ec2 +
        "new ec2.Volume(this, 'V', { availabilityZone: 'a', size: s, encrypted: true });",
    },
    {
      name: 'encryption set from a variable',
      code: ec2 + "new ec2.Volume(this, 'V', { encrypted: flag });",
    },
    {
      name: 'a spread may carry the prop',
      code: ec2 + "new ec2.Volume(this, 'V', { ...shared });",
    },
    {
      name: 'a construct-library file system encrypts by default',
      code: efs + "new efs.FileSystem(this, 'F', { vpc });",
    },
    {
      name: 'an encrypted CloudFormation file system',
      code: efs + "new efs.CfnFileSystem(this, 'F', { encrypted: true });",
    },
    {
      name: 'a domain with encryption at rest',
      code:
        os +
        "new os.Domain(this, 'D', { encryptionAtRest: { enabled: true } });",
    },
    {
      name: 'a key alone turns encryption on',
      code:
        os + "new os.Domain(this, 'D', { encryptionAtRest: { kmsKey: key } });",
    },
    {
      name: 'a Volume from another package',
      code: "import { Volume } from 'some-lib';\nnew Volume(this, 'V', {});",
    },
    {
      name: 'a local class named Volume',
      code: ec2 + "class Volume {}\nnew Volume(this, 'V', {});",
    },
    {
      name: 'a namespaced member that is not a construct',
      code: ec2 + "new ec2.Volume.Other(this, 'V', {});",
    },
    { name: 'a file with no AWS evidence', code: "new Volume(this, 'V', {});" },
    {
      name: 'a test file',
      filename: 'stack.test.ts',
      code: ec2 + "new ec2.Volume(this, 'V', {});",
    },
  ],
  invalid: [
    {
      name: 'a volume with no encrypted prop',
      code: ec2 + "new ec2.Volume(this, 'V', { size: s });",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a volume with encrypted false',
      code: ec2 + "new ec2.Volume(this, 'V', { encrypted: false });",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a volume with no props at all',
      code: ec2 + "new ec2.Volume(this, 'V');",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a CloudFormation volume',
      code: ec2 + "new ec2.CfnVolume(this, 'V', { availabilityZone: 'a' });",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a named import',
      code: "import { Volume } from 'aws-cdk-lib/aws-ec2';\nnew Volume(this, 'V', {});",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'the aws_ec2 namespace of aws-cdk-lib',
      code: "import { aws_ec2 as e } from 'aws-cdk-lib';\nnew e.Volume(this, 'V', {});",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a require binding',
      code: "const ec2 = require('aws-cdk-lib/aws-ec2');\nnew ec2.Volume(this, 'V', {});",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a construct-library file system with encrypted false',
      code: efs + "new efs.FileSystem(this, 'F', { encrypted: false });",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a CloudFormation file system with no prop',
      code: efs + "new efs.CfnFileSystem(this, 'F', {});",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a domain with no encryption block',
      code: os + "new os.Domain(this, 'D', { version: v });",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a domain with enabled false',
      code:
        os +
        "new os.Domain(this, 'D', { encryptionAtRest: { enabled: false } });",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'an empty encryption block',
      code: os + "new os.Domain(this, 'D', { encryptionAtRest: {} });",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a CloudFormation domain with no block',
      code: os + "new os.CfnDomain(this, 'D', {});",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
    {
      name: 'a spread cannot hide an explicit false',
      code: ec2 + "new ec2.Volume(this, 'V', { ...shared, encrypted: false });",
      errors: [{ messageId: 'unencryptedStorage' }],
    },
  ],
});
