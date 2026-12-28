/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-declarations-before-early-exit
 * A `const`/`let` used only after a guard runs even when the function leaves
 * early. Silent whenever moving it below the guard could change behaviour.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  isFunctionNode,
  propertyName,
} from '@interlace/eslint-devkit';
import { containsMatch } from '../../lib/receiver-types';
import { isGlobalNamed, message, primitiveOf } from '../../lib/static-values';

type MessageIds = 'declarationBeforeExit';
type RuleOptions = [];

export const noDeclarationsBeforeEarlyExit = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-declarations-before-early-exit',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-declarations-before-early-exit.md',
      description:
        'Disallow declarations before an early exit when only code after it uses them',
    },
    messages: {
      declarationBeforeExit: message(
        'no-declarations-before-early-exit',
        'Declaration before early exit',
        '`{{name}}` is only used after the early exit',
        'Move the declaration below the guard',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** An unlabeled `break` that leaves this switch. */
    function breaksOut(node: TSESTree.SwitchStatement): boolean {
      return node.cases.some((c) =>
        containsMatch(
          c,
          context.sourceCode,
          (n) => n.type === AST_NODE_TYPES.BreakStatement,
          (n) =>
            isFunctionNode(n) ||
            /^(For|ForIn|ForOf|While|DoWhile|Switch)Statement$/.test(n.type),
        ),
      );
    }

    /** `process.exit()` / `process.abort()` of the global `process`. */
    function endsProcess(node: TSESTree.Expression): boolean {
      return (
        node.type === AST_NODE_TYPES.CallExpression &&
        node.callee.type === AST_NODE_TYPES.MemberExpression &&
        (propertyName(node.callee) === 'exit' ||
          propertyName(node.callee) === 'abort') &&
        isGlobalNamed(node.callee.object, 'process', context.sourceCode)
      );
    }

    /**
     * `while (true)`, `for (;;)` with no way out. Any `break` or labelled
     * `continue` inside counts as one, wherever it points.
     */
    function loopsForever(
      loop:
        | TSESTree.WhileStatement
        | TSESTree.DoWhileStatement
        | TSESTree.ForStatement,
    ): boolean {
      const fixed =
        !loop.test || !!primitiveOf(loop.test, context.sourceCode)?.value;
      return (
        fixed &&
        !containsMatch(
          loop.body,
          context.sourceCode,
          (n) =>
            n.type === AST_NODE_TYPES.BreakStatement ||
            (n.type === AST_NODE_TYPES.ContinueStatement && !!n.label),
          isFunctionNode,
        )
      );
    }

    /** Control never continues after this statement. */
    function alwaysExits(node: TSESTree.Statement): boolean {
      switch (node.type) {
        case AST_NODE_TYPES.ReturnStatement:
        case AST_NODE_TYPES.ThrowStatement:
        case AST_NODE_TYPES.BreakStatement:
        case AST_NODE_TYPES.ContinueStatement:
          return true;
        case AST_NODE_TYPES.ExpressionStatement:
          return endsProcess(node.expression);
        case AST_NODE_TYPES.WhileStatement:
        case AST_NODE_TYPES.DoWhileStatement:
        case AST_NODE_TYPES.ForStatement:
          return loopsForever(node);
        case AST_NODE_TYPES.BlockStatement:
          return node.body.some(alwaysExits);
        case AST_NODE_TYPES.IfStatement:
          return (
            !!node.alternate &&
            alwaysExits(node.consequent) &&
            alwaysExits(node.alternate)
          );
        case AST_NODE_TYPES.SwitchStatement:
          return (
            node.cases.some((c) => c.test === null) &&
            !breaksOut(node) &&
            node.cases.at(-1)!.consequent.some(alwaysExits)
          );
        case AST_NODE_TYPES.TryStatement:
          return (
            (!!node.finalizer && alwaysExits(node.finalizer)) ||
            (alwaysExits(node.block) &&
              (!node.handler || alwaysExits(node.handler.body)))
          );
        default:
          return false;
      }
    }

    function has(node: TSESTree.Node, types: RegExp): boolean {
      return containsMatch(
        node,
        context.sourceCode,
        (n) => types.test(n.type),
        isFunctionNode,
      );
    }

    function hasEffect(node: TSESTree.Node): boolean {
      return (
        has(
          node,
          /^(CallExpression|NewExpression|AssignmentExpression|UpdateExpression|TaggedTemplateExpression)$/,
        ) ||
        containsMatch(
          node,
          context.sourceCode,
          (n) =>
            n.type === AST_NODE_TYPES.UnaryExpression &&
            n.operator === 'delete',
        )
      );
    }

    function namesIn(node: TSESTree.Node): Set<string> {
      const names = new Set<string>();
      containsMatch(node, context.sourceCode, (n) => {
        if (n.type === AST_NODE_TYPES.Identifier) names.add(n.name);
        return false;
      });
      return names;
    }

    function isMovable(
      declarator: TSESTree.VariableDeclarator,
      statements: TSESTree.Statement[],
      from: number,
      to: number,
    ): boolean {
      const guard = statements[to] as TSESTree.IfStatement;
      const init = declarator.init;
      if (declarator.id.type !== AST_NODE_TYPES.Identifier) return false;
      const simple =
        !init ||
        init.type === AST_NODE_TYPES.Literal ||
        (init.type === AST_NODE_TYPES.TemplateLiteral &&
          init.expressions.length === 0);
      if (!simple) {
        if (to > from + 1 || has(init, /^(AwaitExpression|YieldExpression)$/))
          return false;
        // moving a React hook below an exit breaks the Rules of Hooks
        const callee =
          init.type === AST_NODE_TYPES.CallExpression
            ? context.sourceCode.getText(init.callee)
            : '';
        if (/^([A-Z]\w*\.)?use([A-Z0-9]\w*)?$/.test(callee)) return false;
        const guardNames = namesIn(guard);
        if (
          [...namesIn(init)].some((name) => guardNames.has(name)) &&
          (hasEffect(init) || hasEffect(guard.test))
        )
          return false;
      }
      const variable = context.sourceCode.getDeclaredVariables(declarator)[0];
      const uses = variable.references.filter(
        (r) =>
          !r.init &&
          r.identifier.parent!.type !== AST_NODE_TYPES.TSTypeQuery &&
          r.isValueReference !== false,
      );
      if (
        uses.length === 0 ||
        uses.some((r) => r.identifier.range[0] < guard.range[1])
      )
        return false;
      // a hoisted function reads the binding from any call made before the exit
      const hoisted = uses.some((r) => {
        for (
          let scope: TSESLint.Scope.Scope | null = r.from;
          scope && scope !== variable.scope;
          scope = scope.upper
        )
          if (scope.block.type === AST_NODE_TYPES.FunctionDeclaration)
            return true;
        return false;
      });
      return !(
        hoisted &&
        statements
          .slice(from + 1, to + 1)
          .some((s) =>
            has(s, /^(CallExpression|NewExpression|TaggedTemplateExpression)$/),
          )
      );
    }

    function check(statements: TSESTree.Statement[]): void {
      let pending: number[] = [];
      let dead = false;
      statements.forEach((statement, to) => {
        if (dead) return;
        if (statement.type !== AST_NODE_TYPES.IfStatement)
          dead = alwaysExits(statement);
        if (
          statement.type === AST_NODE_TYPES.VariableDeclaration &&
          (statement.kind === 'let' || statement.kind === 'const') &&
          !statement.declare
        ) {
          pending.push(to);
          return;
        }
        if (
          statement.type !== AST_NODE_TYPES.IfStatement ||
          alwaysExits(statement.consequent) ===
            (!!statement.alternate && alwaysExits(statement.alternate))
        )
          return;
        for (const from of pending) {
          const declaration = statements[from] as TSESTree.VariableDeclaration;
          for (const declarator of declaration.declarations)
            if (isMovable(declarator, statements, from, to))
              context.report({
                node: declarator.id,
                messageId: 'declarationBeforeExit',
                data: {
                  name: (declarator.id as TSESTree.Identifier).name,
                },
              });
        }
        pending = [];
      });
    }

    return {
      'Program:exit'(node: TSESTree.Program) {
        check(node.body as TSESTree.Statement[]);
      },
      'BlockStatement:exit'(node: TSESTree.BlockStatement) {
        check(node.body);
      },
    };
  },
});
