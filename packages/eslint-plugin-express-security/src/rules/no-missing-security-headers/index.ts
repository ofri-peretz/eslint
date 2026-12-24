/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-missing-security-headers
 * Detects missing security headers in HTTP responses
 * CWE-693: Protection Mechanism Failure
 *
 * @see https://cwe.mitre.org/data/definitions/693.html
 * @see https://owasp.org/www-project-secure-headers/
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  formatLLMMessage,
  MessageIcons,
  isTestFilePath,
  objectKeyName,
} from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';
import { isNamed } from '../../utils';
import { fileUsesExpress } from '../../utils/express-evidence';

type MessageIds = 'missingSecurityHeader';

export interface Options {
  /** Required security headers. Default: ['Content-Security-Policy', 'X-Frame-Options', 'X-Content-Type-Options'] */
  requiredHeaders?: string[];

  /**
   * Names of the response object, ignoring case. REPLACES the default
   * `['res', 'resp', 'response', 'reply']`.
   */
  responseNames?: string[];

  /** Ignore in test files. Default: true */
  ignoreInTests?: boolean;
}

type RuleOptions = [Options?];

const DEFAULT_REQUIRED_HEADERS = [
  'Content-Security-Policy',
  'X-Frame-Options',
  'X-Content-Type-Options',
];

/** Methods that write a response header. */
const HEADER_METHODS = new Set(['setHeader', 'header', 'set']);

/**
 * Receivers that actually are an HTTP response. `set` and `header` are far too
 * common to match on the method name alone — `url.searchParams.set(…)` and
 * `app.set('view engine', …)` are not header calls. The parameter's name is the
 * project's choice, so `responseNames` replaces this list.
 */
const DEFAULT_RESPONSE_NAMES = ['res', 'resp', 'response', 'reply'];

/**
 * Is this call a response header setter (res.setHeader / res.header / res.set,
 * including `ctx.res.set(…)` and `this.response.header(…)`)?
 */
function isResponseHeaderCall(
  node: TSESTree.CallExpression,
  responseNames: readonly string[],
): boolean {
  const { callee } = node;
  if (
    callee.type !== 'MemberExpression' ||
    callee.property.type !== 'Identifier' ||
    !HEADER_METHODS.has(callee.property.name)
  ) {
    return false;
  }

  const { object } = callee;
  if (object.type === 'Identifier') {
    return isNamed(object.name, responseNames);
  }
  // Dotted access only, on purpose: `ctx['res']` is pinned as untracked.
  if (
    object.type === 'MemberExpression' &&
    object.property.type === 'Identifier'
  ) {
    return isNamed(object.property.name, responseNames);
  }
  // ponytail: anything else (call results, computed access) is not tracked —
  // a rule that guesses at aliases trades this false positive for a worse one.
  return false;
}

/**
 * The header names one setter call writes, lower-cased: HTTP header names are
 * case-insensitive (RFC 9110 §5.1). `res.set('X-Frame-Options', …)` writes
 * one; Express's object form `res.set({ 'X-Frame-Options': …, … })` writes
 * every static key.
 */
function extractHeaderNames(node: TSESTree.CallExpression): string[] {
  const [first] = node.arguments;
  if (first?.type === 'Literal') return [String(first.value).toLowerCase()];
  if (first?.type !== 'ObjectExpression') return [];
  const names: string[] = [];
  for (const prop of first.properties) {
    if (prop.type !== 'Property') continue;
    const name = objectKeyName(prop);
    if (name !== null) names.push(name.toLowerCase());
  }
  return names;
}

/**
 * Check if all security headers are set in the current scope
 */
function checkFunctionForSecurityHeaders(
  node: TSESTree.CallExpression,
  requiredHeaders: string[],
  responseNames: readonly string[],
  context: TSESLint.RuleContext<MessageIds, RuleOptions>,
): string[] {
  const setHeaders = new Set<string>();

  // Find the function that contains this setHeader call
  let current: TSESTree.Node | null = node;
  let scopeNode: TSESTree.Node | null = null;

  while (current) {
    if (
      current.type === 'FunctionDeclaration' ||
      current.type === 'FunctionExpression' ||
      current.type === 'ArrowFunctionExpression'
    ) {
      scopeNode = current;
      break;
    }
    current =
      (current as TSESTree.Node & { parent?: TSESTree.Node }).parent ?? null;
  }

  // If no function found, use the program scope (for test cases)
  if (!scopeNode) {
    scopeNode = context.sourceCode.ast;
  }

  // Collect all setHeader calls in this scope
  function collectHeaders(astNode: TSESTree.Node): void {
    if (
      astNode.type === 'CallExpression' &&
      isResponseHeaderCall(astNode, responseNames)
    ) {
      for (const name of extractHeaderNames(astNode)) setHeaders.add(name);
    }

    // Recursively check children - only traverse standard AST properties
    if (astNode.type === 'Program' && astNode.body) {
      astNode.body.forEach(collectHeaders);
    } else if (
      (astNode.type === 'FunctionDeclaration' ||
        astNode.type === 'FunctionExpression' ||
        astNode.type === 'ArrowFunctionExpression') &&
      astNode.body
    ) {
      collectHeaders(astNode.body);
    } else if (astNode.type === 'BlockStatement' && astNode.body) {
      astNode.body.forEach(collectHeaders);
    } else if (astNode.type === 'ExpressionStatement' && astNode.expression) {
      collectHeaders(astNode.expression);
    }
  }

  // scopeNode is always set at this point (function scope or program fallback)
  collectHeaders(scopeNode);

  // Return missing headers
  return requiredHeaders.filter(
    (header) => !setHeaders.has(header.toLowerCase()),
  );
}

export const noMissingSecurityHeaders = createRule<RuleOptions, MessageIds>({
  name: 'no-missing-security-headers',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    deprecated: true,
    replacedBy: ['@see eslint-plugin-express-security/require-helmet'],
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/no-missing-security-headers.md',
      description: 'Detects missing security headers in HTTP responses',
      cwe: 'CWE-693',
      cvss: 7.5,
    },
    messages: {
      missingSecurityHeader: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Missing security headers',
        cwe: 'CWE-693',
        description: 'Missing security headers: {{headers}}',
        severity: 'HIGH',
        fix: 'Set security headers: Content-Security-Policy, X-Frame-Options, X-Content-Type-Options',
        documentationLink: 'https://owasp.org/www-project-secure-headers/',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          requiredHeaders: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_REQUIRED_HEADERS,
          },
          responseNames: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_RESPONSE_NAMES,
            description:
              'Names of the response object, ignoring case. Replaces the default.',
          },
          ignoreInTests: {
            type: 'boolean',
            default: true,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      requiredHeaders: DEFAULT_REQUIRED_HEADERS,
      ignoreInTests: true,
    },
  ],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let requiredHeaders: string[];
    let responseNames: string[];
    let ignoreInTests: boolean;
    let reportedScopes: Set<string>;

    /**
     * Get a unique key for the current scope
     */
    function getScopeKey(node: TSESTree.CallExpression): string {
      // Find the function that contains this call
      let current: TSESTree.Node | null = node;
      while (current) {
        if (
          current.type === 'FunctionDeclaration' ||
          current.type === 'FunctionExpression' ||
          current.type === 'ArrowFunctionExpression'
        ) {
          return `${current.range?.[0]}-${current.range?.[1]}`;
        }
        current =
          (current as TSESTree.Node & { parent?: TSESTree.Node }).parent ??
          null;
      }
      // If no function found, use program scope
      return 'program';
    }

    /**
     * Check for response header setting
     */
    function checkCallExpression(node: TSESTree.CallExpression) {
      // Check for res.setHeader, res.header, res.set
      if (!isResponseHeaderCall(node, responseNames)) {
        return;
      }

      const scopeKey = getScopeKey(node);

      // Only check once per scope
      if (reportedScopes.has(scopeKey)) {
        return;
      }

      const missing = checkFunctionForSecurityHeaders(
        node,
        requiredHeaders,
        responseNames,
        context,
      );

      // Mark as checked either way
      reportedScopes.add(scopeKey);

      if (missing.length > 0) {
        context.report({
          node,
          messageId: 'missingSecurityHeader',
          data: {
            headers: missing.join(', '),
          },
        });
      }
    }

    return {
      before() {
        const [options] = currentOptions();
        // Every rule here is Express-specific, and none of them knew it: over
        // 107,382 files, 75% of this plugin's findings were in files with no
        // Express import. Registering no visitors is both the gate and the cheap
        // path — a file with no Express in it does no work.
        if (!fileUsesExpress(context.sourceCode.ast)) return false;

        ({
          requiredHeaders = DEFAULT_REQUIRED_HEADERS,
          responseNames = DEFAULT_RESPONSE_NAMES,
          ignoreInTests = true,
        } = options as Options);

        const filename = context.filename;
        const isTestFile = ignoreInTests && isTestFilePath(filename);

        if (isTestFile) {
          return false;
        }

        reportedScopes = new Set<string>();
        return true;
      },
      CallExpression: checkCallExpression,
    };
  },
});
