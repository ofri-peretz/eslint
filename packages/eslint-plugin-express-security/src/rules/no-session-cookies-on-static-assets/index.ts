/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-session-cookies-on-static-assets
 *
 * Detects a session middleware mounted for the whole app BEFORE the static
 * file middleware, so every image, script and stylesheet response carries a
 * `Set-Cookie` session header.
 *
 * CWE-524: Use of Cache Containing Sensitive Information
 * OWASP A05:2021 – Security Misconfiguration
 *
 * ## Detection method: structural-api
 *
 * Express runs middleware in the order it is mounted. On one app, a global
 * `app.use(<session factory>(...))` that comes earlier in the file than
 * `app.use(<static factory>(...))` runs for static requests too. The session
 * factory is the default export of `express-session` or `cookie-session`; the
 * static factory is `express.static` or the default export of `serve-static`.
 * Both are recognised by their import binding, never by their local name.
 *
 * A session mounted on a path (`app.use('/api', session())`), after the static
 * middleware, or on a different app is not reported.
 *
 * @see https://cwe.mitre.org/data/definitions/524.html
 * @see https://expressjs.com/en/starter/static-files.html
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import {
  isPackageCallee,
  packageBindings,
  type PackageBindings,
} from '../../utils/import-bindings';

type MessageIds = 'sessionBeforeStatic';
type RuleOptions = [];

/**
 * @protocol-constant The two session middlewares the Express docs recommend;
 * both set a `Set-Cookie` header on the response they run for.
 * @see https://expressjs.com/en/resources/middleware.html
 */
const SESSION_PACKAGES = ['express-session', 'cookie-session'] as const;

/** The static file middleware shipped as its own package. */
const STATIC_PACKAGE = 'serve-static';

interface Mount {
  app: string;
  node: TSESTree.CallExpression;
}

export const noSessionCookiesOnStaticAssets = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-session-cookies-on-static-assets',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-express-security/docs/rules/no-session-cookies-on-static-assets.md',
      description:
        'Disallow mounting session middleware before the static file middleware',
      cwe: 'CWE-524',
      cvss: 3.7,
      confidence: 'high',
    },
    messages: {
      sessionBeforeStatic: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Session Cookie Set on Static Assets (CWE-524)',
        cwe: 'CWE-524',
        cvss: 3.7,
        description:
          '{{app}} mounts session middleware before the static file middleware, so every image, script and stylesheet response sets a session cookie. A shared cache or CDN that stores one of those responses stores the cookie too.',
        severity: 'LOW',
        fix: 'Mount the static middleware before the session middleware, or give the session a path: {{app}}.use("/api", session(...)).',
        documentationLink: 'https://cwe.mitre.org/data/definitions/524.html',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let express: PackageBindings;
    let session: PackageBindings;
    let serveStatic: PackageBindings;
    let sessionVars: Set<string>;
    let sessions: Mount[];
    let statics: Mount[];

    const isSessionFactory = (node: TSESTree.Node): boolean =>
      node.type === AST_NODE_TYPES.CallExpression &&
      isPackageCallee(node.callee, session);

    const isStaticFactory = (node: TSESTree.Node): boolean =>
      node.type === AST_NODE_TYPES.CallExpression &&
      (isPackageCallee(node.callee, express, 'static') ||
        isPackageCallee(node.callee, serveStatic));

    return {
      before() {
        const program = context.sourceCode.ast;
        express = packageBindings(program, ['express']);
        session = packageBindings(program, SESSION_PACKAGES);
        serveStatic = packageBindings(program, [STATIC_PACKAGE]);
        const hasSession = session.modules.size > 0;
        const hasStatic =
          express.modules.size + express.named.size + serveStatic.modules.size >
          0;
        if (!hasSession || !hasStatic) return false;
        sessionVars = new Set();
        sessions = [];
        statics = [];
        return true;
      },
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (
          node.id.type === AST_NODE_TYPES.Identifier &&
          node.init &&
          isSessionFactory(node.init)
        ) {
          sessionVars.add(node.id.name);
        }
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.object.type !== AST_NODE_TYPES.Identifier ||
          propertyName(callee) !== 'use'
        ) {
          return;
        }
        const app = callee.object.name;
        // A path as the first argument scopes the session; only a bare
        // `use(middleware)` runs for every request.
        const [first, ...rest] = node.arguments;
        if (first === undefined) return;
        const isStatic = node.arguments.some(isStaticFactory);
        if (isStatic) statics.push({ app, node });
        const isGlobalSession =
          rest.length === 0 &&
          (isSessionFactory(first) ||
            (first.type === AST_NODE_TYPES.Identifier &&
              sessionVars.has(first.name)));
        if (isGlobalSession) sessions.push({ app, node });
      },
      'Program:exit'() {
        for (const mount of sessions) {
          const staticAfter = statics.some(
            (s) => s.app === mount.app && s.node.range[0] > mount.node.range[0],
          );
          if (!staticAfter) continue;
          context.report({
            node: mount.node,
            messageId: 'sessionBeforeStatic',
            data: { app: mount.app },
          });
        }
      },
    };
  },
});
