import { describe, it, afterAll } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { noOverlyPermissiveIamPolicy } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

const iam = "import * as iam from 'aws-cdk-lib/aws-iam';\n";
const lambdaJson = "import type { Handler } from 'aws-lambda';\n";

ruleTester.run(
  'no-overly-permissive-iam-policy (CDK and escalation)',
  noOverlyPermissiveIamPolicy,
  {
    valid: [
      {
        name: 'a scoped CDK statement',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['s3:GetObject'], resources: [bucket.arnForObjects('*')] });",
      },
      {
        name: 'a CDK deny of everything',
        code:
          iam +
          "new iam.PolicyStatement({ effect: iam.Effect.DENY, actions: ['*'], resources: ['*'] });",
      },
      {
        name: 'a statement with no props',
        code: iam + 'new iam.PolicyStatement();',
      },
      {
        name: 'a statement built from a spread',
        code: iam + 'new iam.PolicyStatement(props);',
      },
      {
        name: 'PassRole on one role ARN',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['iam:PassRole'], resources: [role.roleArn] });",
      },
      {
        name: 'PassRole in JSON on one role',
        code:
          lambdaJson +
          "const p = { Effect: 'Allow', Action: 'iam:PassRole', Resource: 'arn:aws:iam::123456789012:role/app' };",
      },
      {
        name: 'an escalation action under Deny',
        code:
          lambdaJson +
          "const p = { Effect: 'Deny', Action: 'iam:PutRolePolicy', Resource: '*' };",
      },
      {
        name: 'a PolicyStatement from another package',
        code:
          iam +
          "import { PolicyStatement } from 'other';\nnew PolicyStatement({ actions: ['*'], resources: ['*'] });",
      },
      {
        name: 'a named principal',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['s3:GetObject'], resources: [arn], principals: [new iam.ServicePrincipal('lambda.amazonaws.com')] });",
      },
      {
        name: 'an ArnPrincipal of one role',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['s3:GetObject'], resources: [arn], principals: [new iam.ArnPrincipal(roleArn)] });",
      },
    ],
    invalid: [
      {
        name: 'actions star in a CDK statement',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['*'], resources: [arn] });",
        errors: [{ messageId: 'permissivePolicy' }],
      },
      {
        name: 'resources star in a CDK statement',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['s3:GetObject'], resources: ['*'] });",
        errors: [{ messageId: 'permissivePolicy' }],
      },
      {
        name: 'both star',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['*'], resources: ['*'] });",
        errors: [
          { messageId: 'permissivePolicy' },
          { messageId: 'permissivePolicy' },
        ],
      },
      {
        name: 'an explicit Effect.ALLOW',
        code:
          iam +
          "new iam.PolicyStatement({ effect: iam.Effect.ALLOW, resources: ['*'], actions: ['s3:ListBucket'] });",
        errors: [{ messageId: 'permissivePolicy' }],
      },
      {
        name: 'AnyPrincipal',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['s3:GetObject'], resources: [arn], principals: [new iam.AnyPrincipal()] });",
        errors: [{ messageId: 'permissivePolicy' }],
      },
      {
        name: 'StarPrincipal',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['s3:GetObject'], resources: [arn], principals: [new iam.StarPrincipal()] });",
        errors: [{ messageId: 'permissivePolicy' }],
      },
      {
        name: 'ArnPrincipal of star',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['s3:GetObject'], resources: [arn], principals: [new iam.ArnPrincipal('*')] });",
        errors: [{ messageId: 'permissivePolicy' }],
      },
      {
        name: 'a named import of the statement',
        code: "import { PolicyStatement } from 'aws-cdk-lib/aws-iam';\nnew PolicyStatement({ actions: ['*'], resources: [a] });",
        errors: [{ messageId: 'permissivePolicy' }],
      },
      {
        name: 'PassRole on every resource in CDK',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['iam:PassRole'], resources: ['*'] });",
        errors: [
          { messageId: 'privilegeEscalation' },
          { messageId: 'permissivePolicy' },
        ],
      },
      {
        name: 'escalation action names are not case sensitive',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['IAM:putrolepolicy'], resources: ['*'] });",
        errors: [
          { messageId: 'privilegeEscalation' },
          { messageId: 'permissivePolicy' },
        ],
      },
      {
        name: 'one escalation action among several',
        code:
          iam +
          "new iam.PolicyStatement({ actions: ['s3:GetObject', 'iam:CreateAccessKey'], resources: ['*'] });",
        errors: [
          { messageId: 'privilegeEscalation' },
          { messageId: 'permissivePolicy' },
        ],
      },
      {
        name: 'PassRole on every resource in a JSON policy',
        code:
          lambdaJson +
          "const p = { Effect: 'Allow', Action: ['iam:PassRole'], Resource: '*' };",
        errors: [
          { messageId: 'privilegeEscalation' },
          { messageId: 'permissivePolicy' },
        ],
      },
    ],
  },
);
