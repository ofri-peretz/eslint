/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-public-api-gateway-method
 * Detects API Gateway methods declared with no authorization
 * CWE-306: Missing Authentication for Critical Function
 *
 * @see https://cwe.mitre.org/data/definitions/306.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  staticString,
} from '@interlace/eslint-devkit';
import { fileIsLambda } from '../../utils/lambda-evidence';
import { cdkName } from '../../utils/cdk-construct';

type MessageIds = 'publicMethod';
type RuleOptions = [];

/** The CORS preflight verb is public by design: browsers send it without credentials. */
const PREFLIGHT = 'OPTIONS';

export const noPublicApiGatewayMethod = createRule<RuleOptions, MessageIds>({
  name: 'no-public-api-gateway-method',
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-lambda-security/docs/rules/no-public-api-gateway-method.md',
      description:
        'Disallow API Gateway methods declared with AuthorizationType.NONE',
      cwe: 'CWE-306',
      cvss: 7.3,
    },
    messages: {
      publicMethod: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Public API Gateway Method',
        cwe: 'CWE-306',
        cvss: 7.3,
        description:
          'This API Gateway method has authorizationType NONE, so anyone on the internet can call it.',
        severity: 'HIGH',
        fix: 'Use AuthorizationType.IAM, COGNITO or CUSTOM, or an authorizer on the method or the API defaults.',
        documentationLink:
          'https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-control-access-to-api.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `AuthorizationType.NONE` proven to come from apigateway. */
    function isNoneEnum(
      value: TSESTree.Node,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      const name = cdkName(value, scope);
      return (
        name?.service === 'apigateway' &&
        name.name === 'AuthorizationType' &&
        name.rest.length === 1 &&
        name.rest[0] === 'NONE'
      );
    }

    /** The verb written in the surrounding call or props, when it is a string. */
    function verbOf(property: TSESTree.Property): string | null {
      const object = property.parent as TSESTree.ObjectExpression;
      const call = object.parent;
      if (call.type === AST_NODE_TYPES.CallExpression) {
        return staticString(call.arguments[0]);
      }
      for (const p of object.properties) {
        if (
          p.type === AST_NODE_TYPES.Property &&
          objectKeyName(p) === 'httpMethod'
        ) {
          return staticString(p.value);
        }
      }
      return null;
    }

    return {
      before() {
        return fileIsLambda(context.sourceCode.ast);
      },
      Property(node: TSESTree.Property) {
        if (objectKeyName(node) !== 'authorizationType') return;
        if (node.parent.type !== AST_NODE_TYPES.ObjectExpression) return;
        const scope = context.sourceCode.getScope(node);
        const none =
          isNoneEnum(node.value, scope) ||
          // The L1 construct takes the CloudFormation string.
          (staticString(node.value) === 'NONE' && isL1Method(node, scope));
        if (!none) return;
        if (verbOf(node)?.toUpperCase() === PREFLIGHT) return;
        context.report({ node, messageId: 'publicMethod' });
      },
    };

    function isL1Method(
      node: TSESTree.Property,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      const owner = node.parent.parent;
      if (owner.type !== AST_NODE_TYPES.NewExpression) return false;
      const name = cdkName(owner.callee, scope);
      return (
        (name?.service === 'apigateway' && name.name === 'CfnMethod') ||
        (name?.service === 'apigatewayv2' && name.name === 'CfnRoute')
      );
    }
  },
});
