/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-else
 * An `else` after a branch that always leaves (`return`, `throw`, `break`,
 * `continue`, `process.exit()`, an endless loop, or a `switch`/`try` whose every
 * path does) only adds nesting.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  MessageIcons,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessElse';
type RuleOptions = [];

export const noUselessElse = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-else',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-else.md',
      description: 'Disallow `else` after a branch that always exits',
    },
    messages: {
      uselessElse: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless else',
        description: 'The `if` branch always exits, so `else` is not needed',
        severity: 'LOW',
        fix: 'Move the `else` body after the `if`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-else.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isProcessExit = (node: TSESTree.CallExpression): boolean =>
      !node.optional &&
      node.callee.type === AST_NODE_TYPES.MemberExpression &&
      !node.callee.optional &&
      !node.callee.computed &&
      node.callee.object.type === AST_NODE_TYPES.Identifier &&
      node.callee.object.name === 'process' &&
      propertyName(node.callee) === 'exit' &&
      isGlobalReference(node.callee.object, context.sourceCode);

    const truth = (node: TSESTree.Expression | null): boolean | undefined =>
      node?.type === AST_NODE_TYPES.Literal ? !!node.value : undefined;

    /** Does evaluating `node` always reach `process.exit()`? */
    function kills(node: TSESTree.Node | null): boolean {
      switch (node?.type) {
        case AST_NODE_TYPES.CallExpression:
          return isProcessExit(node) || node.arguments.some(kills);
        case AST_NODE_TYPES.SpreadElement:
        case AST_NODE_TYPES.UnaryExpression:
        case AST_NODE_TYPES.AwaitExpression:
          return kills(node.argument);
        case AST_NODE_TYPES.ArrayExpression:
          return node.elements.some(kills);
        case AST_NODE_TYPES.SequenceExpression:
          return node.expressions.some(kills);
        case AST_NODE_TYPES.AssignmentExpression:
          return node.operator === '=' && kills(node.right);
        case AST_NODE_TYPES.BinaryExpression:
          return kills(node.left) || kills(node.right);
        case AST_NODE_TYPES.LogicalExpression:
          return (
            kills(node.left) ||
            (truth(node.left) === (node.operator === '&&') &&
              node.operator !== '??' &&
              kills(node.right))
          );
        case AST_NODE_TYPES.ConditionalExpression:
          return (
            kills(node.test) ||
            (kills(node.consequent) && kills(node.alternate))
          );
        default:
          return false;
      }
    }

    /** Nothing in `node` can throw into a `catch`. */
    function isQuiet(node: TSESTree.Node | null): boolean {
      switch (node?.type) {
        case undefined:
        case AST_NODE_TYPES.Literal:
        case AST_NODE_TYPES.Identifier:
          return true;
        case AST_NODE_TYPES.CallExpression:
          return isProcessExit(node) && node.arguments.every(isQuiet);
        case AST_NODE_TYPES.ConditionalExpression:
        case AST_NODE_TYPES.IfStatement:
          return [node.test, node.consequent, node.alternate].every(isQuiet);
        case AST_NODE_TYPES.ExpressionStatement:
          return isQuiet(node.expression);
        case AST_NODE_TYPES.ReturnStatement:
          return isQuiet(node.argument);
        case AST_NODE_TYPES.BlockStatement:
          return node.body.every(isQuiet);
        default:
          return false;
      }
    }

    const NEXT = 'next';
    const union = (...sets: Set<string>[]): Set<string> =>
      new Set(sets.flatMap((set) => [...set]));

    function sequence(statements: TSESTree.Statement[]): Set<string> {
      const found = new Set<string>();
      for (const statement of statements) {
        const own = completions(statement);
        const falls = own.delete(NEXT);
        own.forEach((item) => found.add(item));
        if (!falls) return found;
      }
      return found.add(NEXT);
    }

    /** How control can leave `node`: `next`, `exit`, or a jump and its label. */
    function completions(
      node: TSESTree.Statement,
      labels: string[] = [],
    ): Set<string> {
      switch (node.type) {
        case AST_NODE_TYPES.ReturnStatement:
        case AST_NODE_TYPES.ThrowStatement:
          return new Set(['exit']);
        case AST_NODE_TYPES.BreakStatement:
          return new Set([`break:${node.label?.name ?? ''}`]);
        case AST_NODE_TYPES.ContinueStatement:
          return new Set([`continue:${node.label?.name ?? ''}`]);
        case AST_NODE_TYPES.ExpressionStatement:
          return new Set([kills(node.expression) ? 'exit' : NEXT]);
        case AST_NODE_TYPES.VariableDeclaration:
          return new Set([
            node.declarations.some(({ init }) => kills(init)) ? 'exit' : NEXT,
          ]);
        case AST_NODE_TYPES.BlockStatement:
          return sequence(node.body);
        case AST_NODE_TYPES.IfStatement: {
          if (kills(node.test)) return new Set(['exit']);
          const fixed = truth(node.test);
          const other = (): Set<string> =>
            node.alternate ? completions(node.alternate) : new Set([NEXT]);
          if (fixed === true) return completions(node.consequent);
          if (fixed === false) return other();
          return union(completions(node.consequent), other());
        }
        case AST_NODE_TYPES.LabeledStatement: {
          const { name } = node.label;
          const found = completions(node.body, [...labels, name]);
          if (found.delete(`break:${name}`)) found.add(NEXT);
          return found;
        }
        case AST_NODE_TYPES.WhileStatement:
        case AST_NODE_TYPES.DoWhileStatement:
        case AST_NODE_TYPES.ForStatement:
        case AST_NODE_TYPES.ForInStatement:
        case AST_NODE_TYPES.ForOfStatement:
          return loop(node, labels);
        case AST_NODE_TYPES.SwitchStatement: {
          if (kills(node.discriminant)) return new Set(['exit']);
          const all = node.cases.map((item) => sequence(item.consequent));
          const last = all[all.length - 1];
          const found = union(...all);
          found.delete(NEXT);
          const broke = found.delete('break:');
          if (
            broke ||
            !node.cases.some((item) => item.test === null) ||
            last.has(NEXT)
          )
            found.add(NEXT);
          return found;
        }
        case AST_NODE_TYPES.TryStatement: {
          let found = completions(node.block);
          if (node.handler && !isQuiet(node.block))
            found = union(found, completions(node.handler.body));
          if (!node.finalizer) return found;
          const last = completions(node.finalizer);
          if (!last.delete(NEXT)) return last;
          return union(found, last);
        }
        default:
          return new Set([NEXT]);
      }
    }

    function loop(
      node:
        | TSESTree.WhileStatement
        | TSESTree.DoWhileStatement
        | TSESTree.ForStatement
        | TSESTree.ForInStatement
        | TSESTree.ForOfStatement,
      labels: string[],
    ): Set<string> {
      const found = completions(node.body);
      const mine = ['', ...labels];
      const broke = mine.filter((label) => found.delete(`break:${label}`));
      const again = mine.filter((label) => found.delete(`continue:${label}`));
      const reachesTest = found.delete(NEXT) || again.length > 0;
      let leaves: boolean;
      if (
        node.type === AST_NODE_TYPES.ForInStatement ||
        node.type === AST_NODE_TYPES.ForOfStatement
      )
        leaves = true;
      else if (node.type === AST_NODE_TYPES.DoWhileStatement) {
        if (reachesTest && kills(node.test)) found.add('exit');
        leaves = reachesTest && !kills(node.test) && truth(node.test) !== true;
      } else leaves = node.test !== null && truth(node.test) !== true;
      if (leaves || broke.length > 0) found.add(NEXT);
      return found;
    }

    return {
      IfStatement(node: TSESTree.IfStatement) {
        const { alternate, parent } = node;
        // Only in a statement list; `else if` chains are judged at their head.
        if (
          !alternate ||
          (parent.type !== AST_NODE_TYPES.BlockStatement &&
            parent.type !== AST_NODE_TYPES.Program &&
            parent.type !== AST_NODE_TYPES.StaticBlock &&
            parent.type !== AST_NODE_TYPES.SwitchCase) ||
          completions(node.consequent).has(NEXT)
        )
          return;
        // Dead code after an exit is another rule's finding.
        const list = (
          parent.type === AST_NODE_TYPES.SwitchCase
            ? parent.consequent
            : parent.body
        ) as TSESTree.Statement[];
        if (!sequence(list.slice(0, list.indexOf(node))).has(NEXT)) return;
        context.report({
          node: context.sourceCode.getTokenBefore(alternate)!,
          messageId: 'uselessElse',
        });
      },
    };
  },
});
