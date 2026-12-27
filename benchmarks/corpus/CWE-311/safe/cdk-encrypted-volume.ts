import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Stack } from 'aws-cdk-lib';

export class DataStack extends Stack {
  constructor(scope: any, id: string) {
    super(scope, id);
    new ec2.Volume(this, 'Data', {
      availabilityZone: 'us-east-1a',
      size: undefined as never,
      encrypted: true,
    });
  }
}
