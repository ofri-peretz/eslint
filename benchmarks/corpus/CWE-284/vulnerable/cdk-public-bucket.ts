import * as s3 from 'aws-cdk-lib/aws-s3';

export function uploads(scope) {
  return new s3.Bucket(scope, 'Uploads', { publicReadAccess: true });
}
