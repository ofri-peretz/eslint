/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-loop-counter-reassignment
 * A `for` loop's update clause owns its counter. Assigning the counter with `=`
 * inside the body (or stepping an outer counter from a nested loop's update)
 * makes the loop's progress hard to follow. Step-ahead writes in the body
 * (`i++`, `i += n`) stay allowed, and so does `i = …` right after a
 * `.splice()` call, which compensates for the removed element. Assigning a
 * variable the body itself declared (`const end = scan(s, i); i = end;`) is a
 * skip-ahead to a scan result and stays allowed too.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'counterReassigned';
type RuleOptions = [];

/** The identifiers a `for` update clause writes, as nodes. */
function counterWrites(
  update: TSESTree.Expression | null,
): TSESTree.Identifier[] {
  if (!update) return [];
  if (update.type === AST_NODE_TYPES.SequenceExpression)
    return update.expressions.flatMap(counterWrites);
  const target =
    update.type === AST_NODE_TYPES.UpdateExpression
      ? update.argument
      : update.type === AST_NODE_TYPES.AssignmentExpression
        ? update.left
        : null;
  return target?.type === AST_NODE_TYPES.Identifier ? [target] : [];
}

const isFunction = (n: TSESTree.Node): boolean =>
  n.type === AST_NODE_TYPES.FunctionDeclaration ||
  n.type === AST_NODE_TYPES.FunctionExpression ||
  n.type === AST_NODE_TYPES.ArrowFunctionExpression;

/** The `for` loops whose body holds `node`, innermost first, within the function. */
function enclosingLoops(node: TSESTree.Node): TSESTree.ForStatement[] {
  const loops: TSESTree.ForStatement[] = [];
  for (
    let child = node, p = node.parent;
    p && !isFunction(p);
    child = p, p = p.parent
  )
    if (p.type === AST_NODE_TYPES.ForStatement && p.body === child)
      loops.push(p);
  return loops;
}

/** `i = …;` whose previous statement in the block is `x.splice(…);`. */
/** \`x.splice(name, ...)\`. */
const isSplice = (e: TSESTree.Node | null | undefined, name: string): boolean =>
  e?.type === AST_NODE_TYPES.CallExpression &&
  e.callee.type === AST_NODE_TYPES.MemberExpression &&
  propertyName(e.callee) === 'splice' &&
  e.arguments[0]?.type === AST_NODE_TYPES.Identifier &&
  e.arguments[0].name === name;

/**
 * The nearest block holds, as a direct statement, \`arr.splice(name, …)\`
 * (bare, assigned, or a declarator init): the assignment re-checks the
 * shifted index.
 */
function compensatesSplice(node: TSESTree.Node, name: string): boolean {
  let block: TSESTree.Node | undefined = node.parent;
  while (block && block.type !== AST_NODE_TYPES.BlockStatement)
    block = block.parent;
  return (
    block?.type === AST_NODE_TYPES.BlockStatement &&
    block.body.some((stmt) =>
      stmt.type === AST_NODE_TYPES.ExpressionStatement
        ? isSplice(stmt.expression, name) ||
          (stmt.expression.type === AST_NODE_TYPES.AssignmentExpression &&
            isSplice(stmt.expression.right, name))
        : stmt.type === AST_NODE_TYPES.VariableDeclaration &&
          stmt.declarations.some((d) => isSplice(d.init, name)),
    )
  );
}

/** `value` is a variable declared directly in `loop`'s body block (`const end = …`). */
function declaredInBody(
  scope: TSESLint.Scope.Scope | null,
  value: TSESTree.Node,
  loop: TSESTree.ForStatement,
): boolean {
  if (value.type !== AST_NODE_TYPES.Identifier) return false;
  for (let s = scope; s; s = s.upper) {
    const variable = s.set.get(value.name);
    if (!variable) continue;
    return variable.defs.some(
      (d) =>
        d.node.type === AST_NODE_TYPES.VariableDeclarator &&
        d.node.parent.parent?.type === AST_NODE_TYPES.BlockStatement &&
        d.node.parent.parent === loop.body,
    );
  }
  return false;
}

const inUpdateClause = (node: TSESTree.Node): boolean => {
  const p =
    node.parent?.type === AST_NODE_TYPES.SequenceExpression
      ? node.parent
      : node;
  return (
    p.parent?.type === AST_NODE_TYPES.ForStatement && p.parent.update === p
  );
};

export const noLoopCounterReassignment = createRule<RuleOptions, MessageIds>({
  name: 'no-loop-counter-reassignment',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-loop-counter-reassignment.md',
      description:
        "Disallow assigning a `for` loop's counter inside the loop body",
    },
    messages: {
      counterReassigned: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Loop counter reassigned',
        description:
          '`{{name}}` is the counter of an enclosing `for` loop, and this write overrides its update clause',
        severity: 'MEDIUM',
        fix: 'Use a separate variable, or end the loop with `break`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-loop-counter-reassignment.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const report = (
      node: TSESTree.Node,
      id: TSESTree.Identifier,
      at: TSESTree.Node,
      value?: TSESTree.Node,
    ) => {
      const { name } = id;
      const variable = variableOf(id, context.sourceCode);
      const scope = value ? context.sourceCode.getScope(at) : null;
      for (const loop of enclosingLoops(at))
        if (
          // Same variable, not just same name: an inner `let i` shadows.
          counterWrites(loop.update).some(
            (c) =>
              c.name === name && variableOf(c, context.sourceCode) === variable,
          ) &&
          !(value && declaredInBody(scope, value, loop))
        )
          context.report({
            node,
            messageId: 'counterReassigned',
            data: { name },
          });
    };
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (
          node.operator === '=' &&
          node.left.type === AST_NODE_TYPES.Identifier &&
          !inUpdateClause(node) && // ForStatement below reports those
          !compensatesSplice(node, node.left.name)
        )
          report(node, node.left, node, node.right);
      },
      ForStatement(node: TSESTree.ForStatement) {
        // A nested loop's update clause that steps an outer counter.
        for (const id of counterWrites(node.update)) report(id, id, node);
      },
    };
  },
});
