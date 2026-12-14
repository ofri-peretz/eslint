/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-x-powered-by-header
 *
 * Detects an Express application that still sends `X-Powered-By: Express`.
 *
 * CWE-200: Exposure of Sensitive Information to an Unauthorized Actor
 * OWASP A05:2021 – Security Misconfiguration
 *
 * ## Detection method: structural-api
 *
 * An app is `const x = express()` where `express` is bound to the `express`
 * package. It is handled when the same file calls `x.disable('x-powered-by')`,
 * `x.set('x-powered-by', false)`, or mounts `helmet` (which removes the header
 * by default). `helmet({ xPoweredBy: false })` and `{ hidePoweredBy: false }`
 * keep the header and do not count; that case belongs to
 * `no-disabled-helmet-protections`.
 *
 * @see https://cwe.mitre.org/data/definitions/200.html
 * @see https://expressjs.com/en/advanced/best-practice-security.html
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';
import {
  isPackageCallee,
  packageBindings,
  type PackageBindings,
} from '../../utils/import-bindings';

type MessageIds = 'poweredByHeader';
type RuleOptions = [];

const HEADER = 'x-powered-by';

/** `helmet(...)` or `helmet.hidePoweredBy()` that does not turn the removal off. */
function helmetRemovesHeader(
  call: TSESTree.CallExpression,
  helmet: PackageBindings,
): boolean {
  if (isPackageCallee(call.callee, helmet, 'hidePoweredBy')) return true;
  if (!isPackageCallee(call.callee, helmet)) return false;
  const options = call.arguments[0];
  if (options === undefined) return true;
  if (options.type !== AST_NODE_TYPES.ObjectExpression) return true;
  for (const prop of options.properties) {
    if (prop.type !== AST_NODE_TYPES.Property) continue;
    const key = objectKeyName(prop);
    if (
      (key === 'xPoweredBy' || key === 'hidePoweredBy') &&
      prop.value.type === AST_NODE_TYPES.Literal &&
      prop.value.value === false
    ) {
      return false;
    }
  }
  return true;
}

export const noXPoweredByHeader = createRule<RuleOptions, MessageIds>({
  name: 'no-x-powered-by-header',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-express-security/docs/rules/no-x-powered-by-header.md',
      description:
        'Disallow an Express app that still sends the X-Powered-By header',
      cwe: 'CWE-200',
      cvss: 3.7,
      confidence: 'high',
    },
    messages: {
      poweredByHeader: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'X-Powered-By Header Left On (CWE-200)',
        cwe: 'CWE-200',
        cvss: 3.7,
        description:
          "This Express app never turns off X-Powered-By, so every response says 'Express'. Scanners use it to pick which known exploits to try.",
        severity: 'LOW',
        fix: "Call {{app}}.disable('x-powered-by'), or mount helmet().",
        documentationLink:
          'https://expressjs.com/en/advanced/best-practice-security.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let express: PackageBindings;
    let helmet: PackageBindings;
    let apps: { name: string; node: TSESTree.CallExpression }[];
    let handled: Set<string>;
    let helmetMounted: boolean;

    return {
      before() {
        const program = context.sourceCode.ast;
        express = packageBindings(program, ['express']);
        if (express.modules.size + express.named.size === 0) return false;
        helmet = packageBindings(program, ['helmet']);
        apps = [];
        handled = new Set();
        helmetMounted = false;
        return true;
      },
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (
          node.id.type === AST_NODE_TYPES.Identifier &&
          node.init?.type === AST_NODE_TYPES.CallExpression &&
          isPackageCallee(node.init.callee, express)
        ) {
          apps.push({ name: node.id.name, node: node.init });
        }
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (helmetRemovesHeader(node, helmet)) {
          // app.use(helmet()) covers that app only; helmet() held elsewhere
          // (a variable, a router) is unknown, so it abstains for the file.
          const parent = node.parent;
          if (
            parent?.type === AST_NODE_TYPES.CallExpression &&
            parent.arguments.includes(node) &&
            parent.callee.type === AST_NODE_TYPES.MemberExpression &&
            parent.callee.object.type === AST_NODE_TYPES.Identifier &&
            propertyName(parent.callee) === 'use'
          ) {
            handled.add(parent.callee.object.name);
          } else {
            helmetMounted = true;
          }
          return;
        }
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.object.type !== AST_NODE_TYPES.Identifier
        ) {
          return;
        }
        const method = propertyName(callee);
        const setting = node.arguments[0] && staticString(node.arguments[0]);
        if (setting?.toLowerCase() !== HEADER) return;
        const value = node.arguments[1];
        if (
          method === 'disable' ||
          (method === 'set' &&
            value?.type === AST_NODE_TYPES.Literal &&
            value.value === false)
        ) {
          handled.add(callee.object.name);
        }
      },
      'Program:exit'() {
        if (helmetMounted) return;
        for (const { name, node } of apps) {
          if (handled.has(name)) continue;
          context.report({
            node,
            messageId: 'poweredByHeader',
            data: { app: name },
          });
        }
      },
    };
  },
});
