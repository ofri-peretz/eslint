import * as sns from 'aws-cdk-lib/aws-sns';

export function events(scope) {
  return new sns.Topic(scope, 'Events');
}
