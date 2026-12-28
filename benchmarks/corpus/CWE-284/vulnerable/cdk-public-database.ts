import * as rds from 'aws-cdk-lib/aws-rds';
import { Stack } from 'aws-cdk-lib';

export class DbStack extends Stack {
  constructor(scope: any, id: string, engine: rds.IInstanceEngine, vpc: any) {
    super(scope, id);
    // A public address: the security group is the only thing in front of the engine.
    new rds.DatabaseInstance(this, 'Db', {
      engine,
      vpc,
      publiclyAccessible: true,
    });
  }
}
