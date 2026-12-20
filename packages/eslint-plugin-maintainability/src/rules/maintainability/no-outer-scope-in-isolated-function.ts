/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-outer-scope-in-isolated-function
 * Some functions are serialised and run elsewhere (worker, browser context).
 * A variable captured from the enclosing scope does not exist there.
 * Isolated: marked with an `@isolated` comment, or passed to a configured
 * function such as `makeSynchronous`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'outerScope';
type RuleOptions = [{ functions: string[]; comments: string[] }];
type Fn =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

const WRAPPERS = new Set<string>([
  AST_NODE_TYPES.VariableDeclarator,
  AST_NODE_TYPES.VariableDeclaration,
  AST_NODE_TYPES.ExportNamedDeclaration,
  AST_NODE_TYPES.ExportDefaultDeclaration,
  AST_NODE_TYPES.Property,
  AST_NODE_TYPES.MethodDefinition,
  AST_NODE_TYPES.PropertyDefinition,
]);

export const noOuterScopeInIsolatedFunction = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-outer-scope-in-isolated-function',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-outer-scope-in-isolated-function.md',
      description:
        'Disallow functions that are serialised and run elsewhere from using variables of their enclosing scope',
    },
    messages: {
      outerScope: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Outer-scope variable in isolated function',
        description:
          '"{{name}}" is defined outside this function, which is {{reason}}; it will not exist where the function runs',
        severity: 'HIGH',
        fix: 'Pass the value as an argument, or declare it inside the function',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-outer-scope-in-isolated-function.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          functions: { type: 'array', items: { type: 'string' } },
          comments: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    { functions: ['makeSynchronous', 'workerize'], comments: ['@isolated'] },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>, options) {
    let functions: Set<string>;
    let comments: string[];
    let sourceCode: TSESLint.SourceCode;

    function reasonFor(node: Fn): string | null {
      const parent = node.parent;
      if (
        parent?.type === AST_NODE_TYPES.CallExpression &&
        (parent.arguments as TSESTree.Node[]).includes(node)
      ) {
        const c = parent.callee;
        const name =
          c.type === AST_NODE_TYPES.Identifier
            ? c.name
            : c.type === AST_NODE_TYPES.MemberExpression
              ? propertyName(c)
              : null;
        if (name && functions.has(name)) return `passed to \`${name}()\``;
      }
      let n: TSESTree.Node = node;
      for (;;) {
        for (const comment of sourceCode.getCommentsBefore(n))
          if (comments.some((m) => comment.value.includes(m)))
            return `marked ${comments.find((m) => comment.value.includes(m))}`;
        // A function always has a parent: the chain ends at Program, not a wrapper.
        n = n.parent as TSESTree.Node;
        if (!WRAPPERS.has(n.type)) return null;
      }
    }

    function check(node: Fn) {
      const reason = reasonFor(node);
      if (!reason) return;
      const scope = sourceCode.getScope(node);
      for (const ref of scope.through) {
        const v = ref.resolved;
        if (!v || v.defs.length === 0) continue; // builtin or undeclared global
        // A type position is erased before the function is serialised.
        if (ref.isTypeReference && !ref.isValueReference) continue;
        context.report({
          node: ref.identifier,
          messageId: 'outerScope',
          data: { name: ref.identifier.name, reason },
        });
      }
    }
    return {
      before() {
        const [o] = options();
        functions = new Set(o.functions);
        comments = o.comments;
        sourceCode = context.sourceCode;
      },
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
