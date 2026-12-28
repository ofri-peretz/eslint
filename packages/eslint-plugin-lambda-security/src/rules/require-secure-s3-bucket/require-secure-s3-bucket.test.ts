import { describe, it, afterAll } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

import { requireSecureS3Bucket } from './index';

const cdk = "import * as s3 from 'aws-cdk-lib/aws-s3';\n";

ruleTester.run('require-secure-s3-bucket', requireSecureS3Bucket, {
  valid: [
    {
      name: 'all three set',
      code:
        cdk +
        "new s3.Bucket(this, 'B', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, enforceSSL: true, versioned: true });",
    },
    {
      name: 'props from a variable',
      code: cdk + "new s3.Bucket(this, 'B', props);",
    },
    {
      name: 'a spread may set the rest',
      code: cdk + "new s3.Bucket(this, 'B', { ...base });",
    },
    {
      name: 'values from variables',
      code:
        cdk +
        "new s3.Bucket(this, 'B', { blockPublicAccess: block, enforceSSL: tls, versioned: keep });",
    },
    {
      name: 'every option on',
      code:
        cdk +
        "new s3.Bucket(this, 'B', { blockPublicAccess: new s3.BlockPublicAccess({ blockPublicAcls: true }), enforceSSL: true, versioned: true });",
    },
    {
      name: 'grantPublicAccess on something else',
      code: cdk + 'other.grantPublicAccess();',
    },
    {
      name: 'a Bucket from another package',
      code: cdk + "new Other.Bucket(this, 'B');",
    },
  ],
  invalid: [
    {
      name: 'no props',
      code: cdk + "new s3.Bucket(this, 'B');",
      errors: [
        { messageId: 'publicBucket' },
        { messageId: 'insecureTransport' },
        { messageId: 'noVersioning' },
      ],
    },
    {
      name: 'public read',
      code:
        cdk +
        "new s3.Bucket(this, 'B', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, enforceSSL: true, versioned: true, publicReadAccess: true });",
      errors: [{ messageId: 'publicBucket' }],
    },
    {
      name: 'a protection off',
      code:
        cdk +
        "new s3.Bucket(this, 'B', { blockPublicAccess: new s3.BlockPublicAccess({ blockPublicAcls: false }), enforceSSL: true, versioned: true });",
      errors: [{ messageId: 'publicBucket' }],
    },
    {
      name: 'TLS off',
      code:
        cdk +
        "new s3.Bucket(this, 'B', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, enforceSSL: false, versioned: true });",
      errors: [{ messageId: 'insecureTransport' }],
    },
    {
      name: 'versioning off',
      code:
        cdk +
        "new s3.Bucket(this, 'B', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, enforceSSL: true, versioned: false });",
      errors: [{ messageId: 'noVersioning' }],
    },
    {
      name: 'a public grant',
      code:
        cdk +
        "const site = new s3.Bucket(this, 'B', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, enforceSSL: true, versioned: true });\nsite.grantPublicAccess();",
      errors: [{ messageId: 'publicGrant' }],
    },
  ],
});
