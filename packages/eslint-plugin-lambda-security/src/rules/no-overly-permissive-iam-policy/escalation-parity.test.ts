import { describe, it, afterAll } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
import { noOverlyPermissiveIamPolicy } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

const iam = "import * as iam from 'aws-cdk-lib/aws-iam';\n";
const json = "import type { Handler } from 'aws-lambda';\n";
const role = 'arn:aws:iam::123456789012:role/*';
const escalation = { messageId: 'privilegeEscalation' as const };
const wildcard = { messageId: 'permissivePolicy' as const };

ruleTester.run(
  'no-overly-permissive-iam-policy (escalation parity)',
  noOverlyPermissiveIamPolicy,
  {
    valid: [
      {
        name: 'a service action narrowed by a condition',
        code:
          json +
          `const p = { Effect: 'Allow', Action: 'sts:AssumeRole', Resource: '${role}', Condition: { StringEquals: {} } };`,
      },
      {
        name: 'a trust statement that names its principal',
        code:
          json +
          `const p = { Effect: 'Allow', Action: 'sts:AssumeRole', Resource: '${role}', Principal: { Service: 'lambda.amazonaws.com' } };`,
      },
      {
        name: 'a CDK service action narrowed by conditions',
        code:
          iam +
          `new iam.PolicyStatement({ actions: ['sts:AssumeRole'], resources: ['${role}'], conditions: {} });`,
      },
      {
        name: 'AssumeRole on one role',
        code:
          json +
          "const p = { Effect: 'Allow', Action: 'sts:AssumeRole', Resource: 'arn:aws:iam::123456789012:role/app' };",
      },
      {
        name: 'escalation action with no resource',
        code: json + "const p = { Effect: 'Allow', Action: 'sts:AssumeRole' };",
      },
    ],
    invalid: [
      {
        name: 'AssumeRole on every role of the account',
        code:
          json +
          `const p = { Effect: 'Allow', Action: 'sts:AssumeRole', Resource: '${role}' };`,
        errors: [escalation],
      },
      {
        name: 'CDK PassRole on every role, conditions or not',
        code:
          iam +
          `new iam.PolicyStatement({ actions: ['iam:PassRole'], resources: ['${role}'], conditions: {} });`,
        errors: [escalation],
      },
      {
        name: 'UpdateFunctionCode on every resource',
        code:
          json +
          "const p = { Effect: 'Allow', Action: 'lambda:UpdateFunctionCode', Resource: '*' };",
        errors: [escalation, wildcard],
      },
    ],
  },
);
