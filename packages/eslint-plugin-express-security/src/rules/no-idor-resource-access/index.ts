/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-idor-resource-access
 *
 * Detects a resource fetched by an identifier taken straight from the
 * request, inside a handler that never mentions the authenticated principal:
 *
 *   app.get('/invoices/:id', (req, res) =>
 *     Invoice.findById(req.params.id).then((doc) => res.json(doc)));
 *
 * Change the id in the URL, read someone else's invoice. This is CWE-639 —
 * authorization bypass through a user-controlled key (IDOR). The fix is to
 * scope the query to the principal (`{ _id: req.params.id, owner:
 * req.user.id }`) or to check ownership on the loaded document.
 *
 * CWE-639: Authorization Bypass Through User-Controlled Key
 * OWASP A01:2021 – Broken Access Control
 *
 * ## Detection method: naming-heuristic (ships as `warn`)
 *
 * Structural half: a lookup call (`findById`, `findOne`, `findByPk`,
 * `findUnique`, …) whose key argument is a member expression rooted at
 * `req.params` / `req.query` / `req.body`, inside a function that takes a
 * `req` parameter. Heuristic half: "the handler never reads the principal"
 * stands in for "there is no ownership check", so the rule never carries
 * enforcement severity (scope audit invariant I3).
 *
 * The rule cannot see an ownership check performed in a helper function —
 * a documented false positive; suppress it with the `lookupMethods` option or
 * an inline disable.
 *
 * @see https://cwe.mitre.org/data/definitions/639.html
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import {
  DEFAULT_REQUEST_NAMES,
  isClientRequestMember,
  isNamed,
  readsPrincipal,
  walk,
} from '../../utils';
import { fileUsesExpress } from '../../utils/express-evidence';

type MessageIds = 'unscopedResourceLookup';

export interface Options {
  /** Lookup methods considered a single-resource fetch by key. */
  lookupMethods?: string[];

  /**
   * Names of the request parameter, ignoring case. REPLACES the default
   * `['req', 'request']`.
   */
  requestNames?: string[];
}

type RuleOptions = [Options?];

const DEFAULT_LOOKUP_METHODS = [
  'findById',
  'findByPk',
  'findOne',
  'findUnique',
  'findFirst',
  'findByIdAndUpdate',
  'findByIdAndDelete',
  'findByIdAndRemove',
  'getById',
  'deleteOne',
  'deleteById',
  'updateOne',
  'replaceOne',
];

/** A function with a request parameter is an Express handler. */
function isHandlerFunction(
  node: TSESTree.Node,
  requestNames: readonly string[],
): node is
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression {
  if (
    node.type !== AST_NODE_TYPES.FunctionDeclaration &&
    node.type !== AST_NODE_TYPES.FunctionExpression &&
    node.type !== AST_NODE_TYPES.ArrowFunctionExpression
  ) {
    return false;
  }
  return node.params.some(
    (param) =>
      param.type === AST_NODE_TYPES.Identifier &&
      isNamed(param.name, requestNames),
  );
}

/** Does this argument carry a request-supplied key? */
function isRequestKeyArgument(
  arg: TSESTree.Node,
  requestNames: readonly string[],
): boolean {
  if (isClientRequestMember(arg, requestNames)) return true;
  // { _id: req.params.id } / { where: { id: req.params.id } }
  if (arg.type === AST_NODE_TYPES.ObjectExpression) {
    let found = false;
    walk(arg, (child) => {
      if (found) return;
      if (isClientRequestMember(child, requestNames)) found = true;
    });
    return found;
  }
  return false;
}

export const noIdorResourceAccess = createRule<RuleOptions, MessageIds>({
  name: 'no-idor-resource-access',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-express-security/docs/rules/no-idor-resource-access.md',
      description:
        'Disallow fetching a resource by a request-supplied key in a handler with no principal in scope',
      cwe: 'CWE-639',
      cvss: 7.5,
      confidence: 'medium',
    },
    messages: {
      unscopedResourceLookup: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Resource Fetched By Client-Supplied Key (CWE-639)',
        cwe: 'CWE-639',
        cvss: 7.5,
        description:
          '{{method}}() is keyed on {{key}} and nothing in this handler ties the lookup to the caller. Incrementing the id in the URL returns another tenant’s record.',
        severity: 'HIGH',
        fix: 'Scope the query to the principal — {{method}}({ _id: {{key}}, owner: req.user.id }) — or verify ownership on the loaded document before responding.',
        documentationLink: 'https://cwe.mitre.org/data/definitions/639.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          lookupMethods: {
            type: 'array',
            items: { type: 'string' },
            description: 'Lookup methods treated as a fetch-by-key',
          },
          requestNames: {
            type: 'array',
            items: { type: 'string' },
            default: [...DEFAULT_REQUEST_NAMES],
            description:
              'Names of the request parameter, ignoring case. Replaces the default.',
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
    let lookups: Set<string>;
    let requestNames: string[];

    /** Nearest enclosing handler function, if any. */
    function enclosingHandler(node: TSESTree.Node): TSESTree.Node | null {
      let current: TSESTree.Node | undefined = node.parent;
      while (current) {
        if (isHandlerFunction(current, requestNames)) return current;
        current = current.parent;
      }
      return null;
    }

    return {
      before() {
        const [options] = currentOptions();
        // Every rule here is Express-specific, and none of them knew it: over
        // 107,382 files, 75% of this plugin's findings were in files with no
        // Express import. Registering no visitors is both the gate and the cheap
        // path — a file with no Express in it does no work.
        if (!fileUsesExpress(context.sourceCode.ast)) return false;

        const { lookupMethods } = options as Options;
        requestNames =
          (options as Options).requestNames ?? DEFAULT_REQUEST_NAMES;
        lookups = new Set(lookupMethods ?? DEFAULT_LOOKUP_METHODS);
        return true;
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        if (callee.property.type !== AST_NODE_TYPES.Identifier) return;
        if (callee.computed) return;
        const method = callee.property.name;
        if (!lookups.has(method)) return;

        const keyArg = node.arguments.find((arg) =>
          isRequestKeyArgument(arg, requestNames),
        );
        if (!keyArg) return;

        const handler = enclosingHandler(node);
        if (!handler) return;
        if (readsPrincipal(handler, requestNames)) return;

        context.report({
          node,
          messageId: 'unscopedResourceLookup',
          data: {
            method,
            key: context.sourceCode.getText(keyArg),
          },
        });
      },
    };
  },
});
