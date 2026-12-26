/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-encrypted-messaging
 * Detects CDK SNS topics and SQS queues created without encryption at rest
 * CWE-311: Missing Encryption of Sensitive Data
 *
 * @see https://cwe.mitre.org/data/definitions/311.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { fileIsLambda } from '../../utils/lambda-evidence';
import {
  cdkName,
  hasSpread,
  propsOf,
  propValue,
} from '../../utils/cdk-construct';

type MessageIds = 'unencryptedMessaging';
type RuleOptions = [];

export const requireEncryptedMessaging = createRule<RuleOptions, MessageIds>({
  name: 'require-encrypted-messaging',
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-lambda-security/docs/rules/require-encrypted-messaging.md',
      description:
        'Require encryption at rest on CDK SNS topics and SQS queues',
      cwe: 'CWE-311',
      cvss: 5.9,
    },
    messages: {
      unencryptedMessaging: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unencrypted Messaging',
        cwe: 'CWE-311',
        cvss: 5.9,
        description:
          '{{construct}} is created without encryption at rest ({{reason}}). Messages are stored in clear text.',
        severity: 'MEDIUM',
        fix: 'Set {{fix}}.',
        documentationLink:
          'https://docs.aws.amazon.com/sns/latest/dg/sns-server-side-encryption.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function report(
      node: TSESTree.Node,
      construct: string,
      reason: string,
      fix: string,
    ): void {
      context.report({
        node,
        messageId: 'unencryptedMessaging',
        data: { construct, reason, fix },
      });
    }

    function isFalse(value: TSESTree.Node | undefined): boolean {
      return value?.type === AST_NODE_TYPES.Literal && value.value === false;
    }

    return {
      before() {
        return fileIsLambda(context.sourceCode.ast);
      },
      NewExpression(node: TSESTree.NewExpression) {
        const name = cdkName(node.callee, context.sourceCode.getScope(node));
        if (!name || name.rest.length > 0) return;
        const id = `${name.service}:${name.name}`;
        const props = propsOf(node);
        // `new Topic(this, 'T')` has no props: every default applies.
        const missing = (prop: string): boolean =>
          props
            ? propValue(props, prop) === undefined && !hasSpread(props)
            : node.arguments.length === 2;

        if (id === 'sns:Topic' && missing('masterKey')) {
          report(
            node,
            name.name,
            'masterKey is not set',
            'masterKey to a KMS key',
          );
        } else if (id === 'sns:CfnTopic' && missing('kmsMasterKeyId')) {
          report(
            node,
            name.name,
            'kmsMasterKeyId is not set',
            'kmsMasterKeyId',
          );
        } else if (id === 'sqs:Queue' && props) {
          const encryption = propValue(props, 'encryption');
          if (
            encryption &&
            cdkName(encryption, context.sourceCode.getScope(node))?.rest[0] ===
              'UNENCRYPTED'
          ) {
            report(
              encryption,
              name.name,
              'encryption is UNENCRYPTED',
              'encryption to QueueEncryption.SQS_MANAGED or KMS',
            );
          }
        } else if (id === 'sqs:CfnQueue') {
          const managed = props && propValue(props, 'sqsManagedSseEnabled');
          if (
            missing('kmsMasterKeyId') &&
            (missing('sqsManagedSseEnabled') || isFalse(managed || undefined))
          ) {
            report(
              node,
              name.name,
              'neither kmsMasterKeyId nor sqsManagedSseEnabled is set',
              'sqsManagedSseEnabled: true or kmsMasterKeyId',
            );
          }
        }
      },
    };
  },
});
