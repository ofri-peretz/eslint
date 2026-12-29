/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-overly-permissive-iam-policy
 * Detects IAM policies with overly broad permissions
 * CWE-732: Incorrect Permission Assignment for Critical Resource
 *
 * @see https://cwe.mitre.org/data/definitions/732.html
 * @see https://owasp.org/www-project-serverless-top-10/
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { fileIsLambda } from '../../utils/lambda-evidence';
import { cdkName, propValue } from '../../utils/cdk-construct';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  isTestFilePath,
  objectKeyName,
  staticString,
} from '@interlace/eslint-devkit';

/**
 * @vocabulary `Effect`, `Action`, `Resource` and `*` are the IAM policy
 * grammar AWS publishes. A policy that spells them differently is not a
 * policy.
 *
 * @see https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements.html
 */
type MessageIds = 'permissivePolicy' | 'privilegeEscalation';

export interface Options {
  /** Allow in test files. Default: true */
  allowInTests?: boolean;
}

type RuleOptions = [Options?];

// IAM policy property names
const POLICY_PROPERTIES = new Set(['Resource', 'Action', 'Principal']);

/**
 * @protocol-constant these are the IAM actions AWS documents as letting a principal grant itself or another principal more access; the list is AWS's, not a project vocabulary. The non-IAM ones run or change compute that carries a role.
 */
const ESCALATION_ACTIONS = new Set([
  'iam:passrole',
  'iam:createaccesskey',
  'iam:createloginprofile',
  'iam:updateloginprofile',
  'iam:attachuserpolicy',
  'iam:attachgrouppolicy',
  'iam:attachrolepolicy',
  'iam:putuserpolicy',
  'iam:putgrouppolicy',
  'iam:putrolepolicy',
  'iam:createpolicyversion',
  'iam:setdefaultpolicyversion',
  'iam:addusertogroup',
  'iam:updateassumerolepolicy',
  'sts:assumerole',
  'cloudformation:createstack',
  'datapipeline:createpipeline',
  'datapipeline:putpipelinedefinition',
  'ec2:runinstances',
  'glue:createdevendpoint',
  'glue:updatedevendpoint',
  'lambda:addpermission',
  'lambda:createeventsourcemapping',
  'lambda:createfunction',
  'lambda:invokefunction',
  'lambda:updatefunctioncode',
]);

/** Every role, user or group of an account: `arn:aws:iam::123:role/*`. */
const EVERY_IDENTITY = /^arn:[^:]*:[^:]*:[^:]*:[^:]*:(?:role|user|group)\/\*$/;

/** CDK principals that are everyone, whatever the account. */
const PUBLIC_PRINCIPALS = new Set(['AnyPrincipal', 'StarPrincipal']);

// Wildcards that indicate overly permissive
const DANGEROUS_WILDCARDS = new Set(['*', 'arn:aws:*', 'arn:*:*:*:*:*']);

export const noOverlyPermissiveIamPolicy = createRule<RuleOptions, MessageIds>({
  name: 'no-overly-permissive-iam-policy',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-lambda-security/docs/rules/no-overly-permissive-iam-policy.md',
      description:
        'Detects IAM policies with overly broad permissions (wildcards)',
      cwe: 'CWE-732',
      cvss: 6.5,
    },
    messages: {
      permissivePolicy: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Overly Permissive IAM Policy',
        cwe: 'CWE-732',
        cvss: 6.5,
        description:
          'IAM policy has wildcard {{property}}: "{{value}}". Violates principle of least privilege.',
        severity: 'HIGH',
        fix: 'Restrict {{property}} to specific resources/actions. Example: "arn:aws:s3:::my-bucket/*" instead of "*"',
        documentationLink:
          'https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html#grant-least-privilege',
      }),
      privilegeEscalation: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'IAM Privilege Escalation',
        cwe: 'CWE-269',
        cvss: 8.8,
        description:
          '{{action}} on every resource lets the caller grant itself more access than this policy gives it.',
        severity: 'HIGH',
        fix: 'Scope Resource to the exact role or policy ARN, or drop the action. Pair iam:PassRole with an iam:PassedToService condition.',
        documentationLink:
          'https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_use_passrole.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowInTests: {
            type: 'boolean',
            default: true,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ allowInTests: true }],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    /**
     * Check if a value is a dangerous wildcard
     */
    function isDangerousWildcard(value: string): boolean {
      return (
        DANGEROUS_WILDCARDS.has(value) ||
        (value.endsWith('*') && value.includes(':*:'))
      );
    }

    /** Report each dangerous wildcard among a value's literal strings. */
    function checkWildcards(
      value: TSESTree.Node,
      report: TSESTree.Node,
      propertyName: string,
    ): void {
      const staticText = staticString(value);
      if (staticText !== null && isDangerousWildcard(staticText)) {
        context.report({
          node: report,
          messageId: 'permissivePolicy',
          data: { property: propertyName, value: staticText },
        });
      }
      if (value.type === AST_NODE_TYPES.ArrayExpression) {
        for (const element of value.elements) {
          if (element) checkWildcards(element, element, propertyName);
        }
      }
    }

    /**
     * Whether the statement holding this property denies rather than allows.
     * `{ Effect: 'Deny', Resource: '*' }` grants nothing — it is the standard
     * "deny everything" policy a Lambda authorizer returns.
     */
    function inDenyStatement(node: TSESTree.Property): boolean {
      const statement = node.parent as TSESTree.ObjectExpression;
      // A repeated key keeps its last value, as in the object IAM receives.
      const effects = statement.properties.filter(
        (p): p is TSESTree.Property =>
          p.type === AST_NODE_TYPES.Property && objectKeyName(p) === 'Effect',
      );
      return staticString(effects.at(-1)?.value) === 'Deny';
    }

    /**
     * Check property values for wildcards
     */
    function checkPolicyProperty(
      node: TSESTree.Property,
      propertyName: string,
    ): void {
      if (inDenyStatement(node)) return;
      checkWildcards(node.value, node, propertyName);
      // `Principal: { AWS: '*' }` is everyone, as `Principal: '*'` is.
      if (
        propertyName === 'Principal' &&
        node.value.type === AST_NODE_TYPES.ObjectExpression
      ) {
        for (const p of node.value.properties) {
          if (p.type === AST_NODE_TYPES.Property) {
            checkWildcards(p.value, p, propertyName);
          }
        }
      }
    }

    /** Every string an `Action` or `actions` value spells, lowercased. */
    function actionStrings(value: TSESTree.Node): TSESTree.Node[] {
      return value.type === AST_NODE_TYPES.ArrayExpression
        ? (value.elements.filter(Boolean) as TSESTree.Node[])
        : [value];
    }

    /** Whether any resource is a dangerous wildcard or every identity. */
    function everyResource(value: TSESTree.Node): boolean {
      return actionStrings(value).some((element) => {
        const text = staticString(element);
        return (
          text !== null &&
          (isDangerousWildcard(text) || EVERY_IDENTITY.test(text))
        );
      });
    }

    /** Report each escalation action when the statement spans every resource. */
    function checkEscalation(
      actions: TSESTree.Node | undefined,
      resources: TSESTree.Node | undefined,
      narrowed: boolean,
    ): void {
      if (!actions || !resources || !everyResource(resources)) return;
      for (const element of actionStrings(actions)) {
        const text = staticString(element);
        const action = text?.toLowerCase();
        // A condition or a named principal narrows who can use a service
        // action; an IAM one rewrites access whoever holds it.
        if (narrowed && !action?.startsWith('iam:')) continue;
        if (action !== undefined && ESCALATION_ACTIONS.has(action)) {
          context.report({
            node: element,
            messageId: 'privilegeEscalation',
            data: { action: text as string },
          });
        }
      }
    }

    /** The `Action`/`Resource` pair of the JSON-shaped statement holding this property. */
    function checkStatementEscalation(node: TSESTree.Property): void {
      if (inDenyStatement(node)) return;
      const statement = node.parent as TSESTree.ObjectExpression;
      checkEscalation(
        propValue(statement, 'Action'),
        propValue(statement, 'Resource'),
        Boolean(
          propValue(statement, 'Condition') ??
          propValue(statement, 'Principal'),
        ),
      );
    }

    /** `effect: iam.Effect.DENY` restricts instead of granting. */
    function cdkDenies(
      props: TSESTree.ObjectExpression,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      const effect = propValue(props, 'effect');
      if (!effect) return false;
      const name = cdkName(effect, scope);
      return (
        name?.service === 'iam' &&
        name.name === 'Effect' &&
        name.rest[0] === 'DENY'
      );
    }

    /** `new iam.AnyPrincipal()`, or `new iam.ArnPrincipal('*')`. */
    function isPublicPrincipal(
      node: TSESTree.Node,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      if (node.type !== AST_NODE_TYPES.NewExpression) return false;
      const name = cdkName(node.callee, scope);
      if (name?.service !== 'iam' || name.rest.length > 0) return false;
      if (PUBLIC_PRINCIPALS.has(name.name)) return true;
      return (
        name.name === 'ArnPrincipal' && staticString(node.arguments[0]) === '*'
      );
    }

    function checkCdkStatement(node: TSESTree.NewExpression): void {
      const scope = context.sourceCode.getScope(node);
      const name = cdkName(node.callee, scope);
      if (
        name?.service !== 'iam' ||
        name.name !== 'PolicyStatement' ||
        name.rest.length > 0
      ) {
        return;
      }
      // `new PolicyStatement()` with no props, or a spread, says nothing.
      const props = node.arguments[0];
      if (props?.type !== AST_NODE_TYPES.ObjectExpression) return;
      if (cdkDenies(props, scope)) return;
      const actions = propValue(props, 'actions');
      const resources = propValue(props, 'resources');
      if (actions) checkWildcards(actions, actions, 'Action');
      if (resources) checkWildcards(resources, resources, 'Resource');
      const principals = propValue(props, 'principals');
      checkEscalation(
        actions,
        resources,
        Boolean(propValue(props, 'conditions') ?? principals),
      );
      if (principals?.type === AST_NODE_TYPES.ArrayExpression) {
        for (const principal of principals.elements) {
          if (principal && isPublicPrincipal(principal, scope)) {
            context.report({
              node: principal,
              messageId: 'permissivePolicy',
              data: { property: 'Principal', value: '*' },
            });
          }
        }
      }
    }

    return {
      before() {
        const [options = {}] = currentOptions();
        // Every rule here is Lambda-specific, and none of them knew it: over 107,382
        // files, 98% of this plugin's findings were in files with no AWS anything.
        // Registering no visitors is both the gate and the cheap path.
        if (!fileIsLambda(context.sourceCode.ast)) return false;

        const { allowInTests = true } = options as Options;
        const filename = context.filename;
        const isTestFile = isTestFilePath(filename);

        if (allowInTests && isTestFile) {
          return false;
        }
        return true;
      },
      Property(node: TSESTree.Property) {
        // `Resource`, `'Resource'` and `['Resource']` are the same element.
        const keyName = objectKeyName(node);
        if (keyName !== null && POLICY_PROPERTIES.has(keyName)) {
          checkPolicyProperty(node, keyName);
        }
        if (keyName === 'Action') checkStatementEscalation(node);
      },
      NewExpression: checkCdkStatement,
    };
  },
});
