/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-void-result-use
 * Using the result of a local function that never returns a value always yields
 * `undefined`: `const total = log(items)`, `if (reset())`, `fn(save())`.
 * Reported: a call to a plain (not async, not a generator) function declared in
 * the same file whose body has no `return <value>`, when the call's result is
 * assigned, passed, tested, returned or read from. A call used as a statement
 * is fine.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'voidResultUsed';
type RuleOptions = [];

type Fn =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

export const noVoidResultUse = createRule<RuleOptions, MessageIds>({
  name: 'no-void-result-use',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-void-result-use.md',
      description:
        'Disallow using the result of a local function that returns nothing',
    },
    messages: {
      voidResultUsed: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Result of a void function used',
        description:
          '`{{name}}` never returns a value, so its result is always undefined',
        severity: 'MEDIUM',
        fix: 'Call it as a statement, or make the function return the value that is used',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-void-result-use.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const returnsValue = new WeakMap<TSESTree.Node, boolean>();

    /** Does the body contain `return <expr>` outside nested functions? */
    function hasValueReturn(node: TSESTree.Node): boolean {
      if (node.type === AST_NODE_TYPES.ReturnStatement)
        return node.argument !== null;
      for (const key of Object.keys(node)) {
        if (key === 'parent') continue;
        const child = (node as unknown as Record<string, unknown>)[key];
        const kids = Array.isArray(child) ? child : [child];
        for (const k of kids) {
          if (!k || typeof k !== 'object' || !('type' in k)) continue;
          const kid = k as TSESTree.Node;
          if (
            kid.type === AST_NODE_TYPES.FunctionDeclaration ||
            kid.type === AST_NODE_TYPES.FunctionExpression ||
            kid.type === AST_NODE_TYPES.ArrowFunctionExpression ||
            kid.type === AST_NODE_TYPES.ClassBody
          )
            continue;
          if (hasValueReturn(kid)) return true;
        }
      }
      return false;
    }

    function isVoidFunction(fn: Fn): boolean {
      if (
        fn.async ||
        fn.generator ||
        fn.body.type !== AST_NODE_TYPES.BlockStatement
      )
        return false;
      let cached = returnsValue.get(fn);
      if (cached === undefined) {
        cached = hasValueReturn(fn.body);
        returnsValue.set(fn, cached);
      }
      return !cached;
    }

    function functionOf(callee: TSESTree.Identifier): Fn | undefined {
      const variable = variableOf(callee, context.sourceCode);
      if (variable?.defs.length !== 1) return undefined;
      if (variable.references.some((r) => r.isWrite() && !r.init))
        return undefined;
      const def = variable.defs[0];
      if (def.type === 'FunctionName')
        return def.node.type === AST_NODE_TYPES.FunctionDeclaration
          ? def.node
          : undefined; // `declare function` has no body
      if (def.type !== 'Variable') return undefined;
      const declarator = def.node as TSESTree.VariableDeclarator;
      if (
        declarator.id.type !== AST_NODE_TYPES.Identifier ||
        (def.parent as TSESTree.VariableDeclaration).kind !== 'const' ||
        !declarator.init
      )
        return undefined;
      const init = unwrapTypeSyntax(declarator.init);
      return init.type === AST_NODE_TYPES.ArrowFunctionExpression ||
        init.type === AST_NODE_TYPES.FunctionExpression
        ? init
        : undefined;
    }

    /** Is the call's value consumed by its parent? */
    function isConsumed(call: TSESTree.CallExpression): boolean {
      let child: TSESTree.Node = call;
      let parent = call.parent;
      // `ok && log()` / `ok ? log() : 0` pass their branch value through, so
      // the call is only consumed if the whole expression is.
      while (
        parent &&
        (parent.type === AST_NODE_TYPES.TSNonNullExpression ||
          parent.type === AST_NODE_TYPES.TSAsExpression ||
          parent.type === AST_NODE_TYPES.TSSatisfiesExpression ||
          (parent.type === AST_NODE_TYPES.LogicalExpression &&
            parent.right === child) ||
          (parent.type === AST_NODE_TYPES.ConditionalExpression &&
            parent.test !== child))
      ) {
        child = parent;
        parent = parent.parent;
      }
      switch (parent.type) {
        case AST_NODE_TYPES.VariableDeclarator:
          return parent.init === child;
        case AST_NODE_TYPES.AssignmentExpression:
          return parent.right === child;
        case AST_NODE_TYPES.CallExpression:
        case AST_NODE_TYPES.NewExpression:
          return parent.arguments.includes(
            child as TSESTree.CallExpressionArgument,
          );
        case AST_NODE_TYPES.MemberExpression:
          return parent.object === child;
        case AST_NODE_TYPES.BinaryExpression:
        case AST_NODE_TYPES.LogicalExpression:
          return true;
        case AST_NODE_TYPES.SwitchStatement:
          return parent.discriminant === child;
        case AST_NODE_TYPES.IfStatement:
        case AST_NODE_TYPES.WhileStatement:
        case AST_NODE_TYPES.DoWhileStatement:
        case AST_NODE_TYPES.ForStatement:
        case AST_NODE_TYPES.ConditionalExpression:
          return parent.test === child;
        default: // incl. `return log()`, a common forwarding wrapper
          return false;
      }
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (node.callee.type !== AST_NODE_TYPES.Identifier || node.optional)
          return;
        const fn = functionOf(node.callee);
        if (!fn || !isVoidFunction(fn) || !isConsumed(node)) return;
        context.report({
          node,
          messageId: 'voidResultUsed',
          data: { name: node.callee.name },
        });
      },
    };
  },
});
