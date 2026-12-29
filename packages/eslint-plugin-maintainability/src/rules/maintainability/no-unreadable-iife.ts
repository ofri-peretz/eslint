/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unreadable-iife
 * Prevent unreadable Immediately Invoked Function Expressions (unicorn-inspired)
 */
import type { TSESTree, TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  isGlobalReference,
  propertyName,
} from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';

type MessageIds =
  | 'unreadableIIFE'
  | 'suggestNamedFunction'
  | 'suggestBlockScope'
  | 'complexIIFE';

export interface Options {
  /** Maximum number of statements allowed in IIFE */
  maxStatements?: number;
  /** Maximum depth of nesting allowed in IIFE */
  maxDepth?: number;
  /** Allow IIFEs that return values */
  allowReturningIIFE?: boolean;
}

type RuleOptions = [Options?];

export const noUnreadableIife = createRule<RuleOptions, MessageIds>({
  name: 'no-unreadable-iife',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
      nativeEquivalent: 'unicorn/no-unreadable-iife',
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unreadable-iife.md',
      description:
        'Prevent unreadable Immediately Invoked Function Expressions that harm code clarity',
    },
    hasSuggestions: true,
    messages: {
      unreadableIIFE: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unreadable IIFE',
        description: 'Complex IIFE reduces code readability',
        severity: 'MEDIUM',
        fix: 'Extract to named function or simplify the IIFE structure',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Glossary/IIFE',
      }),
      suggestNamedFunction: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Extract Function',
        description: 'Extract complex logic to named function',
        severity: 'LOW',
        fix: 'function processData() { /* logic */ } processData();',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions',
      }),
      suggestBlockScope: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Block Scope',
        description: 'Use block scope instead of IIFE',
        severity: 'LOW',
        fix: '{ const isolated = value; /* logic */ }',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/block',
      }),
      complexIIFE: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Simplify IIFE',
        description: 'Complex IIFE detected',
        severity: 'LOW',
        fix: 'Simplify or extract to separate function',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Glossary/IIFE',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          maxStatements: {
            type: 'number',
            minimum: 1,
            default: 3,
          },
          maxDepth: {
            type: 'number',
            minimum: 1,
            default: 2,
          },
          allowReturningIIFE: {
            type: 'boolean',
            default: true,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ maxStatements: 3, maxDepth: 2, allowReturningIIFE: true }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let maxStatements: number;
    let maxDepth: number;
    let allowReturningIIFE: boolean;

    // oxlint-disable-next-line consistent-function-scoping
    function isCallOrApply(member: TSESTree.MemberExpression): boolean {
      const { property } = member;
      const name =
        property.type === 'Identifier' && !member.computed
          ? property.name
          : property.type === 'Literal'
            ? property.value
            : null;
      return name === 'call' || name === 'apply';
    }

    // oxlint-disable-next-line consistent-function-scoping
    function getIifeFunctionNode(
      node: TSESTree.CallExpression,
    ): TSESTree.FunctionExpression | TSESTree.ArrowFunctionExpression | null {
      // Check if this is a call expression with a function expression or arrow function
      // Note: In typescript-eslint AST, parentheses don't create a separate node type,
      // so (function(){})() will have callee.type === 'FunctionExpression' directly
      if (
        node.callee.type === 'FunctionExpression' ||
        node.callee.type === 'ArrowFunctionExpression'
      ) {
        return node.callee;
      }

      // `(function () { ... }).call(this)` / `.apply(this, args)`: the same
      // IIFE, invoked through Function.prototype with an explicit receiver.
      if (
        node.callee.type === 'MemberExpression' &&
        (node.callee.object.type === 'FunctionExpression' ||
          node.callee.object.type === 'ArrowFunctionExpression') &&
        isCallOrApply(node.callee)
      ) {
        return node.callee.object;
      }

      // Check for unary operator IIFEs like (!function(){})(), (+function(){})(), (void function(){})()
      if (
        node.callee.type === 'UnaryExpression' &&
        (node.callee.argument.type === 'FunctionExpression' ||
          node.callee.argument.type === 'ArrowFunctionExpression')
      ) {
        return node.callee.argument;
      }

      return null;
    }

    // oxlint-disable-next-line consistent-function-scoping
    function countStatements(
      body: TSESTree.BlockStatement | TSESTree.Expression,
    ): number {
      if (body.type === 'BlockStatement') {
        return body.body.length;
      }
      return 1; // Single expression
    }

    function calculateDepth(node: TSESTree.Node): number {
      // AST-based nesting depth calculation — no regex needed
      const CONTROL_FLOW_TYPES = new Set([
        'IfStatement',
        'ForStatement',
        'ForInStatement',
        'ForOfStatement',
        'WhileStatement',
        'DoWhileStatement',
        'SwitchStatement',
        'TryStatement',
      ]);

      // Non-AST keys that should never be traversed
      const SKIP_KEYS = new Set([
        'parent',
        'loc',
        'range',
        'tokens',
        'comments',
        'leadingComments',
        'trailingComments',
      ]);

      // oxlint-disable-next-line consistent-function-scoping
      function isASTNode(value: unknown): value is TSESTree.Node {
        return (
          !!value &&
          typeof value === 'object' &&
          'type' in value &&
          'loc' in value
        );
      }

      let maxNestingDepth = 0;

      function walk(current: TSESTree.Node, depth: number) {
        const isControlFlow = CONTROL_FLOW_TYPES.has(current.type);
        const newDepth = isControlFlow ? depth + 1 : depth;
        maxNestingDepth = Math.max(maxNestingDepth, newDepth);

        Object.entries(current).forEach(([key, value]) => {
          if (SKIP_KEYS.has(key)) return;
          if (Array.isArray(value)) {
            value.forEach((item) => {
              if (isASTNode(item)) walk(item, newDepth);
            });
          } else if (isASTNode(value)) {
            walk(value, newDepth);
          }
        });
      }

      walk(node, 0);
      return maxNestingDepth;
    }

    /**
     * `(function () { ...; module.exports = x; }());` as the whole of a file's
     * top-level statement. Two things must hold: the IIFE is itself a top-level
     * statement (not a call buried in an expression), and its own body assigns
     * `module.exports` or `exports.x`, which is what makes it a module and not an
     * arbitrary block of work.
     */
    function isModuleWrapper(
      call: TSESTree.CallExpression,
      functionNode:
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
    ): boolean {
      const statement = call.parent;
      if (
        statement?.type !== 'ExpressionStatement' ||
        statement.parent?.type !== 'Program' ||
        functionNode.body.type !== 'BlockStatement'
      ) {
        return false;
      }
      return functionNode.body.body.some((inner) => {
        if (
          inner.type !== 'ExpressionStatement' ||
          inner.expression.type !== 'AssignmentExpression' ||
          inner.expression.left.type !== 'MemberExpression'
        ) {
          return false;
        }
        const target = inner.expression.left;
        // `module` and `exports` must be the CommonJS globals: a local object
        // that happens to be called `exports` exports nothing.
        const isCjsName = (n: TSESTree.Node, name: string): boolean =>
          n.type === 'Identifier' &&
          n.name === name &&
          isGlobalReference(n, context.sourceCode);
        const isModuleExports = (n: TSESTree.Node): boolean =>
          n.type === 'MemberExpression' &&
          isCjsName(n.object, 'module') &&
          propertyName(n) === 'exports';
        return (
          isModuleExports(target) ||
          isModuleExports(target.object) ||
          isCjsName(target.object, 'exports')
        );
      });
    }

    function analyzeIIFE(
      node: TSESTree.CallExpression,
      functionNode:
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
    ) {
      // The classic Node module wrapper is the one IIFE everyone reads: the
      // whole file wrapped in `(function () { 'use strict'; ... module.exports =
      // x; }());` so its helpers stay out of the global scope. cors, body-parser's
      // ancestors and most pre-ESM packages are written this way, and its length
      // is the length of the module.
      if (isModuleWrapper(node, functionNode)) return;

      const body = functionNode.body;
      const statementCount = countStatements(body);
      const nestingDepth = calculateDepth(body);
      // Only a `return` that hands back a value makes the IIFE an initializer.
      const returnsValue =
        body.type === 'BlockStatement' &&
        body.body.some(
          (stmt: TSESTree.Statement) =>
            stmt.type === 'ReturnStatement' && stmt.argument !== null,
        );
      const tooDeep = nestingDepth > maxDepth;

      // The documented limits, and only those. A single `if` or `try`, a
      // helper declared inside, or a third parameter is not on its own an
      // unreadable IIFE: `(async () => { try { await main(); } catch (e) {
      // ... } })()` is the standard entry point. A value-returning IIFE (with
      // `allowReturningIIFE`) is a scoped initializer, so its statement count
      // is not held against it; its nesting still is.
      const issues = [];

      if (
        statementCount > maxStatements &&
        !(allowReturningIIFE && returnsValue)
      ) {
        issues.push(
          `too many statements (${statementCount} > ${maxStatements})`,
        );
      }

      if (tooDeep) {
        issues.push(`too deeply nested (${nestingDepth} > ${maxDepth})`);
      }

      if (issues.length > 0) {
        context.report({
          node,
          messageId: 'unreadableIIFE',
          data: {
            issues: issues.join(', '),
            statementCount,
            nestingDepth,
            suggestion: tooDeep
              ? 'extract to named function'
              : 'simplify or use block scope',
          },
          suggest: [
            {
              messageId: 'suggestNamedFunction',
              fix(fixer: TSESLint.RuleFixer) {
                // Complex fix - would need to generate a function name and hoist it
                return fixer.insertTextBefore(
                  node,
                  '// TODO: Extract complex IIFE to named function\n',
                );
              },
            },
            {
              messageId: 'suggestBlockScope',
              fix(fixer: TSESLint.RuleFixer) {
                return fixer.insertTextBefore(
                  node,
                  '// TODO: Consider using block scope { const x = ...; }\n',
                );
              },
            },
          ],
        });
      }
    }

    return {
      before() {
        const [options] = context.options;
        ({
          maxStatements = 3,
          maxDepth = 2,
          allowReturningIIFE = true,
        } = options || {});
      },
      CallExpression(node: TSESTree.CallExpression) {
        const functionNode = getIifeFunctionNode(node);
        if (functionNode) {
          analyzeIIFE(node, functionNode);
        }
      },
    };
  },
});
