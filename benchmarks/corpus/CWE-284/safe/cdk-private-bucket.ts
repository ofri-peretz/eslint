import * as s3 from 'aws-cdk-lib/aws-s3';

export function uploads(scope) {
  return new s3.Bucket(scope, 'Uploads', {
    blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
    enforceSSL: true,
    versioned: true,
  });
}
