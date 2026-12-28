import * as apigw from 'aws-cdk-lib/aws-apigateway';

export function wire(
  orders: apigw.Resource,
  integration: apigw.Integration,
): void {
  orders.addMethod('GET', integration, {
    authorizationType: apigw.AuthorizationType.IAM,
  });
}
