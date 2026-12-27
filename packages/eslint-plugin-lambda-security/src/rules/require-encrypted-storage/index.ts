/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-encrypted-storage
 * Detects CDK storage constructs created without encryption at rest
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

type MessageIds = 'unencryptedStorage';
type RuleOptions = [];

interface Check {
  /** The prop that turns encryption on. */
  prop: string;
  /** `flag` is a boolean, `atRest` is `{ enabled, kmsKey }`, `key` is a KMS key. */
  shape: 'flag' | 'atRest' | 'key';
  /** Whether leaving the prop out is a finding (the construct defaults off). */
  absentReports: boolean;
  /** The prop that carries a key, which turns encryption on by itself. */
  keyProp?: string;
  /** Props that make the resource take its encryption from somewhere else. */
  inheritedFrom?: readonly string[];
}

/**
 * @protocol-constant the construct names and the prop that switches encryption on are aws-cdk-lib's published API, not a vocabulary a project extends.
 */
const CONSTRUCTS: Readonly<Record<string, Check>> = {
  'ec2:Volume': { prop: 'encrypted', shape: 'flag', absentReports: true },
  'ec2:CfnVolume': { prop: 'encrypted', shape: 'flag', absentReports: true },
  // The L2 file system encrypts by default, so only an explicit `false` is a finding.
  'efs:FileSystem': { prop: 'encrypted', shape: 'flag', absentReports: false },
  'efs:CfnFileSystem': {
    prop: 'encrypted',
    shape: 'flag',
    absentReports: true,
  },
  'opensearchservice:Domain': {
    prop: 'encryptionAtRest',
    shape: 'atRest',
    absentReports: true,
    keyProp: 'kmsKey',
  },
  'opensearchservice:CfnDomain': {
    prop: 'encryptionAtRestOptions',
    shape: 'atRest',
    absentReports: true,
    keyProp: 'kmsKeyId',
  },
  'elasticsearch:Domain': {
    prop: 'encryptionAtRest',
    shape: 'atRest',
    absentReports: true,
    keyProp: 'kmsKey',
  },
  'elasticsearch:CfnDomain': {
    prop: 'encryptionAtRestOptions',
    shape: 'atRest',
    absentReports: true,
    keyProp: 'kmsKeyId',
  },
  'rds:DatabaseInstance': {
    prop: 'storageEncrypted',
    shape: 'flag',
    absentReports: true,
    keyProp: 'storageEncryptionKey',
  },
  'rds:DatabaseCluster': {
    prop: 'storageEncrypted',
    shape: 'flag',
    absentReports: true,
    keyProp: 'storageEncryptionKey',
  },
  // An Aurora member, a replica and a restored snapshot inherit their source's encryption.
  'rds:CfnDBInstance': {
    prop: 'storageEncrypted',
    shape: 'flag',
    absentReports: true,
    inheritedFrom: [
      'dbClusterIdentifier',
      'sourceDbInstanceIdentifier',
      'dbSnapshotIdentifier',
    ],
  },
  'rds:CfnDBCluster': {
    prop: 'storageEncrypted',
    shape: 'flag',
    absentReports: true,
    inheritedFrom: [
      'snapshotIdentifier',
      'sourceDbClusterIdentifier',
      'globalClusterIdentifier',
    ],
  },
  'sagemaker:CfnNotebookInstance': {
    prop: 'kmsKeyId',
    shape: 'key',
    absentReports: true,
  },
};

export const requireEncryptedStorage = createRule<RuleOptions, MessageIds>({
  name: 'require-encrypted-storage',
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-lambda-security/docs/rules/require-encrypted-storage.md',
      description:
        'Require encryption at rest on CDK volumes, file systems, databases, notebooks and search domains',
      cwe: 'CWE-311',
      cvss: 5.9,
    },
    messages: {
      unencryptedStorage: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unencrypted Storage',
        cwe: 'CWE-311',
        cvss: 5.9,
        description:
          '{{construct}} is created without encryption at rest ({{property}}). Anyone with access to the underlying storage reads the data in clear text.',
        severity: 'MEDIUM',
        fix: 'Set {{property}} to turn encryption on, with a customer-managed KMS key when the data is regulated.',
        documentationLink:
          'https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib-readme.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `true` when the value provably turns encryption off, `null` when unknowable. */
    function isOff(
      value: TSESTree.Node | undefined,
      check: Check,
    ): boolean | null {
      if (value === undefined) return check.absentReports;
      // Any key, literal or from a variable, encrypts.
      if (check.shape === 'key') return false;
      if (check.shape === 'flag') {
        if (value.type !== AST_NODE_TYPES.Literal) return null;
        return value.value === false;
      }
      if (value.type !== AST_NODE_TYPES.ObjectExpression) return null;
      if (hasSpread(value)) return null;
      const enabled = propValue(value, 'enabled');
      if (enabled !== undefined) {
        return enabled.type === AST_NODE_TYPES.Literal
          ? enabled.value === false
          : null;
      }
      // A key with no `enabled` still encrypts: the key is the opt-in.
      return !(check.keyProp && propValue(value, check.keyProp) !== undefined);
    }

    return {
      before() {
        return fileIsLambda(context.sourceCode.ast);
      },
      NewExpression(node: TSESTree.NewExpression) {
        const name = cdkName(node.callee, context.sourceCode.getScope(node));
        if (!name || name.rest.length > 0) return;
        const check = CONSTRUCTS[`${name.service}:${name.name}`];
        if (!check) return;
        const props = propsOf(node);
        if (!props) {
          // `new Volume(this, 'V')` has no props at all: every default applies.
          if (node.arguments.length === 2 && check.absentReports) {
            report(node, name.name, check.prop);
          }
          return;
        }
        if (hasSpread(props) && propValue(props, check.prop) === undefined) {
          return;
        }
        const value = propValue(props, check.prop);
        if (
          value === undefined &&
          [check.keyProp, ...(check.inheritedFrom ?? [])].some(
            (p) => p !== undefined && propValue(props, p) !== undefined,
          ) &&
          check.shape === 'flag'
        ) {
          return;
        }
        if (isOff(value, check) === true) {
          report(node, name.name, check.prop);
        }
      },
    };

    function report(
      node: TSESTree.NewExpression,
      construct: string,
      property: string,
    ): void {
      context.report({
        node,
        messageId: 'unencryptedStorage',
        data: { construct, property },
      });
    }
  },
});
