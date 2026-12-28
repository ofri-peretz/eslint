/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-secure-s3-bucket
 * Detects CDK S3 buckets that are public, allow plain HTTP or keep no versions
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
} from '@interlace/eslint-devkit';
import { fileIsLambda } from '../../utils/lambda-evidence';
import {
  cdkName,
  hasSpread,
  propsOf,
  propValue,
} from '../../utils/cdk-construct';

type MessageIds =
  | 'publicBucket'
  | 'publicGrant'
  | 'insecureTransport'
  | 'noVersioning';
type RuleOptions = [];

const ISSUES: Record<MessageIds, [string, string, string, number]> = {
  publicBucket: ['Public S3 Bucket', 'CWE-284', 'HIGH', 7.5],
  publicGrant: ['Public S3 Bucket Grant', 'CWE-284', 'HIGH', 7.5],
  insecureTransport: ['S3 Bucket Allows Plain HTTP', 'CWE-319', 'MEDIUM', 5.9],
  noVersioning: ['S3 Bucket Without Versioning', 'CWE-693', 'LOW', 3.7],
};

const message = (
  id: MessageIds,
  description: string,
  fix: string,
  link: string,
): string => {
  const [issueName, cwe, severity, cvss] = ISSUES[id];
  return formatLLMMessage({
    icon: MessageIcons.SECURITY,
    issueName,
    cwe,
    cvss,
    description,
    severity: severity as 'HIGH',
    fix,
    documentationLink: link,
  });
};

const GUIDE = 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/';

export const requireSecureS3Bucket = createRule<RuleOptions, MessageIds>({
  name: 'require-secure-s3-bucket',
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-lambda-security/docs/rules/require-secure-s3-bucket.md',
      description:
        'Require CDK S3 buckets to block public access, enforce TLS and keep versions',
      cwe: 'CWE-284',
      cvss: 7.5,
    },
    messages: {
      publicBucket: message(
        'publicBucket',
        'This S3 bucket is public: {{reason}}.',
        'Set blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL and drop publicReadAccess; serve public files through CloudFront with an origin access control.',
        `${GUIDE}access-control-block-public-access.html`,
      ),
      publicGrant: message(
        'publicGrant',
        'grantPublicAccess() lets anyone on the internet read objects in this bucket.',
        'Grant a specific principal with grantRead(), or put CloudFront in front of the bucket.',
        `${GUIDE}access-control-block-public-access.html`,
      ),
      insecureTransport: message(
        'insecureTransport',
        'This S3 bucket accepts requests over plain HTTP ({{reason}}).',
        'Set enforceSSL: true so the bucket policy denies requests that are not sent over TLS.',
        `${GUIDE}security-best-practices.html#transit`,
      ),
      noVersioning: message(
        'noVersioning',
        'This S3 bucket keeps no object versions ({{reason}}); an overwrite or delete is permanent.',
        'Set versioned: true, with a lifecycle rule to expire old versions.',
        `${GUIDE}Versioning.html`,
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `true`/`false` for a literal, `null` when the value is not known. */
    function flag(value: TSESTree.Node | undefined): boolean | null {
      return value?.type === AST_NODE_TYPES.Literal &&
        typeof value.value === 'boolean'
        ? value.value
        : null;
    }

    /** Whether `blockPublicAccess` is missing or switches a protection off. */
    function blockReason(
      value: TSESTree.Node | undefined,
      scope: TSESLint.Scope.Scope,
    ): string | null {
      if (value === undefined) return 'blockPublicAccess is not set';
      const built =
        value.type === AST_NODE_TYPES.NewExpression
          ? cdkName(value.callee, scope)
          : null;
      const options =
        value.type === AST_NODE_TYPES.NewExpression
          ? value.arguments[0]
          : undefined;
      if (
        built?.service === 's3' &&
        built.name === 'BlockPublicAccess' &&
        options?.type === AST_NODE_TYPES.ObjectExpression &&
        options.properties.some(
          (p) => p.type === AST_NODE_TYPES.Property && flag(p.value) === false,
        )
      ) {
        return 'blockPublicAccess turns a protection off';
      }
      return null;
    }

    /** Variables initialised with `new s3.Bucket(...)`, for `grantPublicAccess`. */
    function isBucketReceiver(
      object: TSESTree.Node,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      if (object.type === AST_NODE_TYPES.NewExpression) {
        return isBucket(object.callee, scope);
      }
      if (object.type !== AST_NODE_TYPES.Identifier) return false;
      for (let s: TSESLint.Scope.Scope | null = scope; s; s = s.upper) {
        const variable = s.set.get(object.name);
        if (!variable) continue;
        return variable.defs.some(
          (d) =>
            d.node.type === AST_NODE_TYPES.VariableDeclarator &&
            d.node.init?.type === AST_NODE_TYPES.NewExpression &&
            isBucket(d.node.init.callee, scope),
        );
      }
      return false;
    }

    function isBucket(
      callee: TSESTree.Node,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      const name = cdkName(callee, scope);
      return (
        name?.service === 's3' &&
        name.name === 'Bucket' &&
        name.rest.length === 0
      );
    }

    return {
      before() {
        return fileIsLambda(context.sourceCode.ast);
      },
      NewExpression(node: TSESTree.NewExpression) {
        const scope = context.sourceCode.getScope(node);
        if (!isBucket(node.callee, scope)) return;
        const props = propsOf(node);
        // Props passed as a variable could set anything, so abstain.
        if (!props && node.arguments.length > 2) return;
        const check = (
          name: string,
        ): { value: TSESTree.Node | undefined; at: TSESTree.Node } | null => {
          const value = props ? propValue(props, name) : undefined;
          if (value === undefined && props && hasSpread(props)) return null;
          return { value, at: value ?? node };
        };

        const block = check('blockPublicAccess');
        if (block) {
          const reason = blockReason(block.value, scope);
          if (reason) {
            context.report({
              node: block.at,
              messageId: 'publicBucket',
              data: { reason },
            });
          }
        }
        const read = props ? propValue(props, 'publicReadAccess') : undefined;
        if (flag(read) === true) {
          context.report({
            node: read!,
            messageId: 'publicBucket',
            data: { reason: 'publicReadAccess is true' },
          });
        }
        for (const [prop, messageId] of [
          ['enforceSSL', 'insecureTransport'],
          ['versioned', 'noVersioning'],
        ] as const) {
          const found = check(prop);
          if (
            found &&
            (found.value === undefined || flag(found.value) === false)
          ) {
            context.report({
              node: found.at,
              messageId,
              data: {
                reason:
                  found.value === undefined
                    ? `${prop} is not set`
                    : `${prop} is false`,
              },
            });
          }
        }
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'grantPublicAccess'
        ) {
          return;
        }
        if (
          isBucketReceiver(callee.object, context.sourceCode.getScope(node))
        ) {
          context.report({ node, messageId: 'publicGrant' });
        }
      },
    };
  },
});
