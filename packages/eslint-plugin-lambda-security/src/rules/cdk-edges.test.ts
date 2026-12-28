/**
 * Shapes the CDK checks must stay quiet on because they prove nothing: a value
 * from a variable, a construct they do not know, a key outside an object literal.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import { noOverlyPermissiveIamPolicy } from './no-overly-permissive-iam-policy';
import { noPublicApiGatewayMethod } from './no-public-api-gateway-method';
import { noPublicDatabaseInstance } from './no-public-database-instance';
import { requireEncryptedStorage } from './require-encrypted-storage';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

const use = (service: string, line: string) => ({
  code: `import * as m from 'aws-cdk-lib/aws-${service}';\n${line}`,
  filename: 'lib/stack.ts',
});

ruleTester.run('require-encrypted-storage (edges)', requireEncryptedStorage, {
  valid: [
    {
      name: "quiet on new m.Vpc(this, 'V', {});",
      ...use('ec2', "new m.Vpc(this, 'V', {});"),
    },
    {
      name: "quiet on new m.Volume(this, 'V', props);",
      ...use('ec2', "new m.Volume(this, 'V', props);"),
    },
    {
      name: "quiet on new m.Volume(this, 'V', { encrypted: flag });",
      ...use('ec2', "new m.Volume(this, 'V', { encrypted: flag });"),
    },
    {
      name: "quiet on new m.FileSystem(this, 'F');",
      ...use('efs', "new m.FileSystem(this, 'F');"),
    },
    {
      name: "quiet on new m.Domain(this, 'D', { encryptionAtRest: atRest });",
      ...use(
        'opensearchservice',
        "new m.Domain(this, 'D', { encryptionAtRest: atRest });",
      ),
    },
    {
      name: "quiet on new m.Domain(this, 'D', { encryptionAtRest: { ...atRest } });",
      ...use(
        'opensearchservice',
        "new m.Domain(this, 'D', { encryptionAtRest: { ...atRest } });",
      ),
    },
    {
      name: "quiet on new m.Domain(this, 'D', { encryptionAtRest: { enabled: flag } });",
      ...use(
        'opensearchservice',
        "new m.Domain(this, 'D', { encryptionAtRest: { enabled: flag } });",
      ),
    },
    {
      name: "quiet on new m.Domain(this, 'D', { encryptionAtRest: { kmsKey: key } });",
      ...use(
        'opensearchservice',
        "new m.Domain(this, 'D', { encryptionAtRest: { kmsKey: key } });",
      ),
    },
    {
      name: "quiet on new cdk(this, 'X', {});",
      code: "import * as cdk from 'aws-cdk-lib';\nnew cdk(this, 'X', {});",
      filename: 'lib/stack.ts',
    },
  ],
  invalid: [
    {
      name: "flags new m.Volume(this, 'V');",
      ...use('ec2', "new m.Volume(this, 'V');"),
      errors: [{ messageId: 'unencryptedStorage' }],
    },
  ],
});

ruleTester.run(
  'no-public-database-instance (edges)',
  noPublicDatabaseInstance,
  {
    valid: [
      {
        name: "quiet on new m.OptionGroup(this, 'O', { publiclyAccessible: true });",
        ...use(
          'rds',
          "new m.OptionGroup(this, 'O', { publiclyAccessible: true });",
        ),
      },
      {
        name: "quiet on new m.DatabaseInstance(this, 'D', { vpcSubnets: {} });",
        ...use('rds', "new m.DatabaseInstance(this, 'D', { vpcSubnets: {} });"),
      },
    ],
    invalid: [],
  },
);

ruleTester.run(
  'no-public-api-gateway-method (edges)',
  noPublicApiGatewayMethod,
  {
    valid: [
      {
        name: 'quiet on const { authorizationType } = options;',
        ...use('apigateway', 'const { authorizationType } = options;'),
      },
    ],
    invalid: [],
  },
);

ruleTester.run(
  'no-overly-permissive-iam-policy (CDK edges)',
  noOverlyPermissiveIamPolicy,
  {
    valid: [
      {
        name: 'principals that are not CDK star principals',
        ...use(
          'iam',
          'new m.PolicyStatement({ principals: [role, new Other()] });',
        ),
      },
      {
        name: 'principals held in a variable',
        ...use('iam', 'new m.PolicyStatement({ principals: everyone });'),
      },
      {
        name: 'a named account, a hole and a non-principal',
        ...use(
          'iam',
          "new m.PolicyStatement({ principals: [new m.AccountPrincipal('1'), , new m.Effect.Allow()] });",
        ),
      },
      {
        name: 'an effect decided at runtime',
        ...use('iam', 'new m.PolicyStatement({ effect: chosen });'),
      },
    ],
    invalid: [],
  },
);
