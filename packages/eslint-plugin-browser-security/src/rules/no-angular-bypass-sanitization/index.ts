/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-angular-bypass-sanitization
 *
 * Disallows `DomSanitizer.bypassSecurityTrust*()` on a value the code does not
 * control. Angular sanitises HTML, styles and URLs bound into a template; a
 * `bypassSecurityTrust` call tells it to stop for that value, so anything an
 * attacker can reach through it is written into the page as is.
 *
 * CWE-79: Improper Neutralization of Input During Web Page Generation
 *
 * ## Detection method: structural-api
 *
 * The receiver must be a `DomSanitizer` from `@angular/platform-browser`:
 * a parameter, constructor parameter property, class field or variable typed
 * `DomSanitizer`, or one initialised with `inject(DomSanitizer)`. The method
 * must be `bypassSecurityTrustHtml`, `Style`, `Script`, `Url` or `ResourceUrl`.
 * A call whose argument is a string literal is not reported, since a constant
 * cannot carry attacker input.
 *
 * @see https://angular.dev/best-practices/security#trusting-safe-values
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  propertyName,
  resolveModuleBinding,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'bypassSanitization';
type RuleOptions = [];

/**
 * @protocol-constant the five bypassSecurityTrust* method names are Angular's fixed DomSanitizer API, not a vocabulary a project can extend.
 */
const BYPASS_METHODS = new Set([
  'bypassSecurityTrustHtml',
  'bypassSecurityTrustStyle',
  'bypassSecurityTrustScript',
  'bypassSecurityTrustUrl',
  'bypassSecurityTrustResourceUrl',
]);

export const noAngularBypassSanitization = createRule<RuleOptions, MessageIds>({
  name: 'no-angular-bypass-sanitization',
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-browser-security/docs/rules/no-angular-bypass-sanitization.md',
      description:
        "Disallow DomSanitizer.bypassSecurityTrust* on a value that is not a constant, which turns off Angular's built-in sanitization",
      cwe: 'CWE-79',
      cvss: 6.1,
      confidence: 'high',
    },
    messages: {
      bypassSanitization: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Angular sanitization bypass (CWE-79)',
        cwe: 'CWE-79',
        cvss: 6.1,
        description:
          '{{method}} marks this value as safe, so Angular stops sanitizing it and any markup or URL an attacker supplies reaches the page.',
        severity: 'HIGH',
        fix: 'Bind the value and let Angular sanitize it. If it must be trusted, sanitize it first (DOMPurify) or build it from an allow-list of constants.',
        documentationLink:
          'https://angular.dev/best-practices/security#trusting-safe-values',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** Names holding a `DomSanitizer`, and the calls that may use one. */
    let sanitizers: Set<string>;
    let calls: {
      node: TSESTree.CallExpression;
      receiver: string;
      method: string;
    }[];

    function isDomSanitizer(
      node: TSESTree.Node,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      const binding = resolveModuleBinding(node, scope);
      return (
        binding?.module === '@angular/platform-browser' &&
        binding.path.length === 1 &&
        binding.path[0] === 'DomSanitizer'
      );
    }

    /** `x: DomSanitizer` */
    function annotatedAsSanitizer(
      annotation: TSESTree.TSTypeAnnotation | undefined,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      const type = annotation?.typeAnnotation;
      return (
        type?.type === AST_NODE_TYPES.TSTypeReference &&
        type.typeName.type === AST_NODE_TYPES.Identifier &&
        isDomSanitizer(type.typeName, scope)
      );
    }

    /** `inject(DomSanitizer)` / `TestBed.inject(DomSanitizer)` */
    function injectsSanitizer(
      node: TSESTree.Node | null | undefined,
      scope: TSESLint.Scope.Scope,
    ): boolean {
      return (
        node?.type === AST_NODE_TYPES.CallExpression &&
        node.arguments.length > 0 &&
        propertyOrName(node.callee) === 'inject' &&
        isDomSanitizer(node.arguments[0] as TSESTree.Node, scope)
      );
    }

    function propertyOrName(callee: TSESTree.Node): string | null {
      if (callee.type === AST_NODE_TYPES.Identifier) return callee.name;
      return callee.type === AST_NODE_TYPES.MemberExpression
        ? propertyName(callee)
        : null;
    }

    /** Strips `private x` and `x = default` wrappers down to the bound identifier. */
    function bareParameter(node: TSESTree.Node): TSESTree.Node {
      let current = node;
      while (
        current.type === AST_NODE_TYPES.TSParameterProperty ||
        current.type === AST_NODE_TYPES.AssignmentPattern
      ) {
        current =
          current.type === AST_NODE_TYPES.TSParameterProperty
            ? current.parameter
            : current.left;
      }
      return current;
    }

    function parameterName(node: TSESTree.Node): string | null {
      const bare = bareParameter(node);
      return bare.type === AST_NODE_TYPES.Identifier ? bare.name : null;
    }

    function annotationOf(
      node: TSESTree.Node,
    ): TSESTree.TSTypeAnnotation | undefined {
      const bare = bareParameter(node);
      return bare.type === AST_NODE_TYPES.Identifier
        ? bare.typeAnnotation
        : undefined;
    }

    const noteParameters = (
      node:
        | TSESTree.FunctionDeclaration
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
    ): void => {
      const scope = context.sourceCode.getScope(node);
      for (const parameter of node.params) {
        const name = parameterName(parameter);
        if (
          name !== null &&
          annotatedAsSanitizer(annotationOf(parameter), scope)
        ) {
          sanitizers.add(name);
        }
      }
    };

    return {
      before() {
        sanitizers = new Set();
        calls = [];
      },

      FunctionDeclaration: noteParameters,
      FunctionExpression: noteParameters,
      ArrowFunctionExpression: noteParameters,

      PropertyDefinition(node: TSESTree.PropertyDefinition) {
        const name = objectKeyName(node);
        if (name === null) return;
        const scope = context.sourceCode.getScope(node);
        if (
          annotatedAsSanitizer(node.typeAnnotation, scope) ||
          injectsSanitizer(node.value, scope)
        ) {
          sanitizers.add(name);
        }
      },

      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (node.id.type !== AST_NODE_TYPES.Identifier) return;
        const scope = context.sourceCode.getScope(node);
        if (
          annotatedAsSanitizer(node.id.typeAnnotation, scope) ||
          injectsSanitizer(node.init, scope)
        ) {
          sanitizers.add(node.id.name);
        }
      },

      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee);
        if (method === null || !BYPASS_METHODS.has(method)) return;
        // A constant cannot carry attacker input.
        if (staticString(node.arguments[0]) !== null) return;
        const target = callee.object;
        const receiver =
          target.type === AST_NODE_TYPES.Identifier
            ? target.name
            : target.type === AST_NODE_TYPES.MemberExpression &&
                target.object.type === AST_NODE_TYPES.ThisExpression
              ? propertyName(target)
              : null;
        if (receiver !== null) calls.push({ node, receiver, method });
      },

      'Program:exit'() {
        for (const { node, receiver, method } of calls) {
          if (sanitizers.has(receiver)) {
            context.report({
              node,
              messageId: 'bypassSanitization',
              data: { method },
            });
          }
        }
      },
    };
  },
});
