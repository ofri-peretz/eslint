/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-open-admin-port
 * Detects CDK security groups that open SSH or RDP to the whole internet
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
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';
import { fileIsLambda } from '../../utils/lambda-evidence';
import { cdkName, propValue } from '../../utils/cdk-construct';

type MessageIds = 'openAdminPort';
type RuleOptions = [];

/** SSH and RDP: the two ports whose exposure to every address is a finding. */
const ADMIN_PORTS = [22, 3389];
const ANY_V4 = '0.0.0.0/0';
const ANY_V6 = '::/0';

export const noOpenAdminPort = createRule<RuleOptions, MessageIds>({
  name: 'no-open-admin-port',
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-lambda-security/docs/rules/no-open-admin-port.md',
      description:
        'Disallow security group rules that open SSH (22) or RDP (3389) to any address',
      cwe: 'CWE-284',
      cvss: 8.1,
    },
    messages: {
      openAdminPort: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Admin Port Open To The Internet',
        cwe: 'CWE-284',
        cvss: 8.1,
        description:
          'This rule opens {{port}} to every address ({{peer}}). Brute-force and exploit traffic reaches the host directly.',
        severity: 'HIGH',
        fix: 'Allow only a known CIDR (ec2.Peer.ipv4(office)) or use Session Manager and close the port.',
        documentationLink:
          'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-rules-reference.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function number(node: TSESTree.Node | undefined): number | null {
      return node?.type === AST_NODE_TYPES.Literal &&
        typeof node.value === 'number'
        ? node.value
        : null;
    }

    /** The admin port a `Port.*` call covers, or null. */
    function adminPort(
      node: TSESTree.Node,
      scope: TSESLint.Scope.Scope,
    ): number | null {
      const call = node.type === AST_NODE_TYPES.CallExpression ? node : null;
      const name = cdkName(call ? call.callee : node, scope);
      if (name?.service !== 'ec2' || name.name !== 'Port') return null;
      const method = name.rest[0];
      if (method === 'allTcp' || method === 'allTraffic') return ADMIN_PORTS[0];
      if (!call) return null;
      if (method === 'tcp') {
        const port = number(call.arguments[0]);
        return port !== null && ADMIN_PORTS.includes(port) ? port : null;
      }
      if (method === 'tcpRange') {
        const from = number(call.arguments[0]);
        const to = number(call.arguments[1]);
        if (from === null || to === null) return null;
        return ADMIN_PORTS.find((p) => from <= p && p <= to) ?? null;
      }
      return null;
    }

    /** `Peer.anyIpv4()`, `Peer.anyIpv6()` or `Peer.ipv4('0.0.0.0/0')`. */
    function openPeer(
      node: TSESTree.Node,
      scope: TSESLint.Scope.Scope,
    ): string | null {
      if (node.type !== AST_NODE_TYPES.CallExpression) return null;
      const name = cdkName(node.callee, scope);
      if (name?.service !== 'ec2' || name.name !== 'Peer') return null;
      const method = name.rest[0];
      if (method === 'anyIpv4') return ANY_V4;
      if (method === 'anyIpv6') return ANY_V6;
      const cidr = staticString(node.arguments[0]);
      return (method === 'ipv4' && cidr === ANY_V4) ||
        (method === 'ipv6' && cidr === ANY_V6)
        ? cidr
        : null;
    }

    return {
      before() {
        return fileIsLambda(context.sourceCode.ast);
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'addIngressRule'
        ) {
          return;
        }
        const scope = context.sourceCode.getScope(node);
        const peer = node.arguments[0] && openPeer(node.arguments[0], scope);
        const port = node.arguments[1] && adminPort(node.arguments[1], scope);
        if (peer && port) {
          context.report({
            node,
            messageId: 'openAdminPort',
            data: { port: String(port), peer },
          });
        }
      },
      // The L1 form: `new CfnSecurityGroupIngress(this, 'I', { cidrIp, fromPort, toPort })`.
      NewExpression(node: TSESTree.NewExpression) {
        const scope = context.sourceCode.getScope(node);
        const name = cdkName(node.callee, scope);
        if (
          name?.service !== 'ec2' ||
          name.rest.length > 0 ||
          name.name !== 'CfnSecurityGroupIngress'
        ) {
          return;
        }
        const props = node.arguments[2];
        if (props?.type !== AST_NODE_TYPES.ObjectExpression) return;
        const peer =
          staticString(propValue(props, 'cidrIp')) ??
          staticString(propValue(props, 'cidrIpv6'));
        if (peer !== ANY_V4 && peer !== ANY_V6) return;
        const from = number(propValue(props, 'fromPort'));
        const to = number(propValue(props, 'toPort'));
        if (from === null || to === null) return;
        const port = ADMIN_PORTS.find((p) => from <= p && p <= to);
        if (port) {
          context.report({
            node,
            messageId: 'openAdminPort',
            data: { port: String(port), peer },
          });
        }
      },
    };
  },
});
