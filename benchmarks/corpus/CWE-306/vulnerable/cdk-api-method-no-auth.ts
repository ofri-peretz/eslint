import * as apigw from 'aws-cdk-lib/aws-apigateway';

export function wire(
  orders: apigw.Resource,
  integration: apigw.Integration,
): void {
  // Anyone on the internet can call this method.
  orders.addMethod('GET', integration, {
    authorizationType: apigw.AuthorizationType.NONE,
  });
}
