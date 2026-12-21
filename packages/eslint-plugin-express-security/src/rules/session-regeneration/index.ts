/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: session-regeneration
 *
 * Detects a request handler that stores the signed-in user on the session
 * without first calling `req.session.regenerate()`. The session id the
 * attacker planted before login stays valid after it (session fixation).
 *
 * CWE-384: Session Fixation
 * OWASP A07:2021 – Identification and Authentication Failures
 *
 * ## Detection method: structural-api
 *
 * The request object is the first parameter of a handler function, whatever
 * it is called. The rule reports `<request>.session.<key> = <value>` where
 * `<key>` is one of the `identityKeys` (the session keys an app uses to say
 * who is signed in), unless an earlier `<request>.session.regenerate(...)`
 * call sits in the same handler. Assigning `null`, `undefined` or `false`
 * (a logout) is not a sign-in and is not reported.
 *
 * The key list is an option because `express-session` stores arbitrary keys:
 * no package says which one holds the identity.
 *
 * @see https://cwe.mitre.org/data/definitions/384.html
 * @see https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#renew-the-session-id-after-any-privilege-level-change
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import { fileUsesExpress } from '../../utils/express-evidence';

type MessageIds = 'noRegeneration';

export interface Options {
  /** Session keys that mean "this request is signed in". */
  identityKeys?: string[];
}
type RuleOptions = [Options?];

const DEFAULT_IDENTITY_KEYS = [
  'user',
  'userId',
  'uid',
  'account',
  'accountId',
  'isAuthenticated',
  'authenticated',
  'isLoggedIn',
  'loggedIn',
];

type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

function isFunction(node: TSESTree.Node): node is FunctionNode {
  return (
    node.type === AST_NODE_TYPES.FunctionDeclaration ||
    node.type === AST_NODE_TYPES.FunctionExpression ||
    node.type === AST_NODE_TYPES.ArrowFunctionExpression
  );
}

/** The nearest function around `node` whose first parameter is `name`. */
function handlerOf(node: TSESTree.Node, name: string): FunctionNode | null {
  for (let cur = node.parent; cur; cur = cur.parent) {
    if (!isFunction(cur)) continue;
    const first = cur.params[0];
    if (first?.type === AST_NODE_TYPES.Identifier && first.name === name) {
      return cur;
    }
  }
  return null;
}

/** `<name>.session` → `name`, else null. */
function sessionOwner(node: TSESTree.Node): string | null {
  if (
    node.type === AST_NODE_TYPES.MemberExpression &&
    node.object.type === AST_NODE_TYPES.Identifier &&
    propertyName(node) === 'session'
  ) {
    return node.object.name;
  }
  return null;
}

/** `<name>.session.<key>` or `<name>.session['<key>']` → [name, key]. */
function sessionKey(node: TSESTree.Node): [string, string] | null {
  if (node.type !== AST_NODE_TYPES.MemberExpression) return null;
  const owner = sessionOwner(node.object);
  const key = propertyName(node);
  return owner !== null && key !== null ? [owner, key] : null;
}

function isSignOut(value: TSESTree.Node): boolean {
  if (value.type === AST_NODE_TYPES.Identifier) {
    return value.name === 'undefined';
  }
  return (
    value.type === AST_NODE_TYPES.Literal &&
    (value.value === null || value.value === false)
  );
}

export const sessionRegeneration = createRule<RuleOptions, MessageIds>({
  name: 'session-regeneration',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-express-security/docs/rules/session-regeneration.md',
      description:
        'Require req.session.regenerate() before the signed-in user is stored on the session',
      cwe: 'CWE-384',
      cvss: 7.5,
      confidence: 'medium',
    },
    messages: {
      noRegeneration: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Session Not Regenerated at Sign-In (CWE-384)',
        cwe: 'CWE-384',
        cvss: 7.5,
        description:
          '{{request}}.session.{{key}} is set without {{request}}.session.regenerate() first. A session id an attacker planted before sign-in stays valid after it, so the attacker is signed in as the victim.',
        severity: 'HIGH',
        fix: 'Call {{request}}.session.regenerate((err) => { … }) and set {{request}}.session.{{key}} inside its callback.',
        documentationLink: 'https://cwe.mitre.org/data/definitions/384.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          identityKeys: {
            type: 'array',
            items: { type: 'string' },
            description: 'Session keys that mean the request is signed in',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let keys: Set<string>;
    let regenerations: { handler: FunctionNode; start: number }[];
    let signIns: {
      node: TSESTree.AssignmentExpression;
      request: string;
      key: string;
      handler: FunctionNode;
    }[];

    return {
      before() {
        if (!fileUsesExpress(context.sourceCode.ast)) return false;
        const [options] = currentOptions();
        keys = new Set(options?.identityKeys ?? DEFAULT_IDENTITY_KEYS);
        regenerations = [];
        signIns = [];
        return true;
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'regenerate'
        ) {
          return;
        }
        const request = sessionOwner(callee.object);
        if (request === null) return;
        const handler = handlerOf(node, request);
        if (handler) regenerations.push({ handler, start: node.range[0] });
      },
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (node.operator !== '=' || isSignOut(node.right)) return;
        const target = sessionKey(node.left);
        if (target === null || !keys.has(target[1])) return;
        const [request, key] = target;
        const handler = handlerOf(node, request);
        if (handler) signIns.push({ node, request, key, handler });
      },
      'Program:exit'() {
        for (const { node, request, key, handler } of signIns) {
          const regenerated = regenerations.some(
            (r) => r.handler === handler && r.start < node.range[0],
          );
          if (regenerated) continue;
          context.report({
            node,
            messageId: 'noRegeneration',
            data: { request, key },
          });
        }
      },
    };
  },
});
