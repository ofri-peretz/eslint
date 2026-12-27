import { describe, it, afterAll } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

import { noPublicApiGatewayMethod } from './index';

const gw = "import * as apigw from 'aws-cdk-lib/aws-apigateway';\n";

ruleTester.run('no-public-api-gateway-method', noPublicApiGatewayMethod, {
  valid: [
    {
      name: 'IAM authorization',
      code:
        gw +
        "res.addMethod('GET', integ, { authorizationType: apigw.AuthorizationType.IAM });",
    },
    {
      name: 'a Cognito authorizer',
      code:
        gw +
        "res.addMethod('GET', integ, { authorizationType: apigw.AuthorizationType.COGNITO });",
    },
    {
      name: 'no authorizationType at all',
      code: gw + "res.addMethod('GET', integ, { apiKeyRequired: true });",
    },
    {
      name: 'the CORS preflight is public by design',
      code:
        gw +
        "res.addMethod('OPTIONS', integ, { authorizationType: apigw.AuthorizationType.NONE });",
    },
    {
      name: 'an enum from another package',
      code:
        gw +
        "import { AuthorizationType } from 'other';\nres.addMethod('GET', integ, { authorizationType: AuthorizationType.NONE });",
    },
    {
      name: 'a plain NONE string outside a CloudFormation method',
      code: gw + "const cfg = { authorizationType: 'NONE' };",
    },
    {
      name: 'a preflight CloudFormation method',
      code:
        gw +
        "new apigw.CfnMethod(this, 'M', { httpMethod: 'OPTIONS', authorizationType: 'NONE' });",
    },
    {
      name: 'a test file',
      filename: 'api.test.ts',
      code:
        gw +
        "res.addMethod('GET', integ, { authorizationType: apigw.AuthorizationType.NONE });",
    },
  ],
  invalid: [
    {
      name: 'AuthorizationType.NONE on addMethod',
      code:
        gw +
        "res.addMethod('GET', integ, { authorizationType: apigw.AuthorizationType.NONE });",
      errors: [{ messageId: 'publicMethod' }],
    },
    {
      name: 'a named enum import',
      code: "import { AuthorizationType } from 'aws-cdk-lib/aws-apigateway';\nres.addMethod('POST', integ, { authorizationType: AuthorizationType.NONE });",
      errors: [{ messageId: 'publicMethod' }],
    },
    {
      name: 'the aws_apigateway namespace',
      code: "import { aws_apigateway as a } from 'aws-cdk-lib';\nres.addMethod('GET', integ, { authorizationType: a.AuthorizationType.NONE });",
      errors: [{ messageId: 'publicMethod' }],
    },
    {
      name: 'a method of unknown verb',
      code:
        gw +
        'res.addMethod(verb, integ, { authorizationType: apigw.AuthorizationType.NONE });',
      errors: [{ messageId: 'publicMethod' }],
    },
    {
      name: 'a CloudFormation method with the CloudFormation string',
      code:
        gw +
        "new apigw.CfnMethod(this, 'M', { httpMethod: 'GET', authorizationType: 'NONE' });",
      errors: [{ messageId: 'publicMethod' }],
    },
    {
      name: 'a CloudFormation HTTP API route',
      code: "import * as v2 from 'aws-cdk-lib/aws-apigatewayv2';\nnew v2.CfnRoute(this, 'R', { authorizationType: 'NONE' });",
      errors: [{ messageId: 'publicMethod' }],
    },
    {
      name: 'a default method option',
      code:
        gw +
        "new apigw.RestApi(this, 'A', { defaultMethodOptions: { authorizationType: apigw.AuthorizationType.NONE } });",
      errors: [{ messageId: 'publicMethod' }],
    },
  ],
});
