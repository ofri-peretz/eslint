import { describe, it, afterAll } from 'vitest';
import { RuleTester } from '@typescript-eslint/rule-tester';
RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;
const ruleTester = new RuleTester();

import { noPublicDatabaseInstance } from './index';

const rds =
  "import * as rds from 'aws-cdk-lib/aws-rds';\nimport * as ec2 from 'aws-cdk-lib/aws-ec2';\n";

ruleTester.run('no-public-database-instance', noPublicDatabaseInstance, {
  valid: [
    {
      name: 'publiclyAccessible false',
      code:
        rds +
        "new rds.DatabaseInstance(this, 'D', { publiclyAccessible: false });",
    },
    {
      name: 'no flag at all',
      code: rds + "new rds.DatabaseInstance(this, 'D', { engine });",
    },
    {
      name: 'a private subnet',
      code:
        rds +
        "new rds.DatabaseInstance(this, 'D', { vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS } });",
    },
    {
      name: 'a flag from a variable',
      code:
        rds +
        "new rds.DatabaseInstance(this, 'D', { publiclyAccessible: open });",
    },
    {
      name: 'a class of the same name from another package',
      code: "import { DatabaseInstance } from 'other';\nnew DatabaseInstance(this, 'D', { publiclyAccessible: true });",
    },
    { name: 'no props', code: rds + "new rds.DatabaseInstance(this, 'D');" },
    {
      name: 'a test file',
      filename: 'db.test.ts',
      code:
        rds +
        "new rds.DatabaseInstance(this, 'D', { publiclyAccessible: true });",
    },
  ],
  invalid: [
    {
      name: 'publiclyAccessible true',
      code:
        rds +
        "new rds.DatabaseInstance(this, 'D', { publiclyAccessible: true });",
      errors: [{ messageId: 'publicInstance' }],
    },
    {
      name: 'a public subnet',
      code:
        rds +
        "new rds.DatabaseInstance(this, 'D', { vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC } });",
      errors: [{ messageId: 'publicInstance' }],
    },
    {
      name: 'a cluster in a public subnet',
      code:
        rds +
        "new rds.DatabaseCluster(this, 'C', { vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC } });",
      errors: [{ messageId: 'publicInstance' }],
    },
    {
      name: 'a CloudFormation instance',
      code:
        rds + "new rds.CfnDBInstance(this, 'D', { publiclyAccessible: true });",
      errors: [{ messageId: 'publicInstance' }],
    },
    {
      name: 'a DMS replication instance',
      code: "import * as dms from 'aws-cdk-lib/aws-dms';\nnew dms.CfnReplicationInstance(this, 'R', { publiclyAccessible: true });",
      errors: [{ messageId: 'publicInstance' }],
    },
    {
      name: 'a named import',
      code: "import { DatabaseInstance } from 'aws-cdk-lib/aws-rds';\nnew DatabaseInstance(this, 'D', { publiclyAccessible: true });",
      errors: [{ messageId: 'publicInstance' }],
    },
  ],
});
