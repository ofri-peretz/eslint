/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-public-database-instance
 * Detects RDS and DMS instances reachable from the internet
 * CWE-284: Improper Access Control
 *
 * @see https://cwe.mitre.org/data/definitions/284.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { fileIsLambda } from '../../utils/lambda-evidence';
import { cdkName, propsOf, propValue } from '../../utils/cdk-construct';

type MessageIds = 'publicInstance';
type RuleOptions = [];

/**
 * @protocol-constant the construct names are aws-cdk-lib's published API for RDS and DMS instances, not a vocabulary a project extends.
 */
const INSTANCES = new Set([
  'rds:DatabaseInstance',
  'rds:DatabaseInstanceReadReplica',
  'rds:DatabaseCluster',
  'rds:CfnDBInstance',
  'dms:CfnReplicationInstance',
]);

export const noPublicDatabaseInstance = createRule<RuleOptions, MessageIds>({
  name: 'no-public-database-instance',
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-lambda-security/docs/rules/no-public-database-instance.md',
      description:
        'Disallow RDS and DMS instances that are publicly accessible or placed in a public subnet',
      cwe: 'CWE-284',
      cvss: 7.5,
    },
    messages: {
      publicInstance: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Publicly Reachable Database',
        cwe: 'CWE-284',
        cvss: 7.5,
        description:
          '{{construct}} is {{reason}}, which puts the database on the internet.',
        severity: 'HIGH',
        fix: 'Set publiclyAccessible to false and place the instance in a private subnet; reach it through a bastion or VPN.',
        documentationLink:
          'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_VPC.WorkingWithRDSInstanceinaVPC.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function isTrue(value: TSESTree.Node | undefined): boolean {
      return value?.type === AST_NODE_TYPES.Literal && value.value === true;
    }

    /** `subnetType: ec2.SubnetType.PUBLIC` inside `vpcSubnets`. */
    function inPublicSubnet(
      props: TSESTree.ObjectExpression,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      const subnets = propValue(props, 'vpcSubnets');
      if (subnets?.type !== AST_NODE_TYPES.ObjectExpression) return false;
      const type = propValue(subnets, 'subnetType');
      if (!type) return false;
      const name = cdkName(type, scope);
      return (
        name?.service === 'ec2' &&
        name.name === 'SubnetType' &&
        name.rest[0] === 'PUBLIC'
      );
    }

    return {
      before() {
        return fileIsLambda(context.sourceCode.ast);
      },
      NewExpression(node: TSESTree.NewExpression) {
        const scope = context.sourceCode.getScope(node);
        const name = cdkName(node.callee, scope);
        if (!name || name.rest.length > 0) return;
        if (!INSTANCES.has(`${name.service}:${name.name}`)) return;
        const props = propsOf(node);
        if (!props) return;
        const reason = isTrue(propValue(props, 'publiclyAccessible'))
          ? 'publiclyAccessible'
          : inPublicSubnet(props, scope)
            ? 'placed in a public subnet'
            : null;
        if (reason === null) return;
        context.report({
          node,
          messageId: 'publicInstance',
          data: { construct: name.name, reason },
        });
      },
    };
  },
});
