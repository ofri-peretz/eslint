import * as sns from 'aws-cdk-lib/aws-sns';

export function events(scope, key) {
  return new sns.Topic(scope, 'Events', { masterKey: key });
}
