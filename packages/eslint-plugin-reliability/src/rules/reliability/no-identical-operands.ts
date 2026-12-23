/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-identical-operands
 * The same operand on both sides of an operator: `a.x === a.x`, `y - y`,
 * `isReady && isReady`, `a || b || a`. The result is a constant, so the
 * comparison or condition decides nothing. Almost always one side was meant
 * to name something else (`a.x === b.x`), a copy-paste slip that AI-written
 * code repeats often.
 *
 * Reported:
 * - a binary `==`, `===`, `!=`, `!==`, `<`, `<=`, `>`, `>=`, `-`, `/`, `%`,
 *   `^`, `instanceof` or `in` with token-identical operands;
 * - an operand of a `&&`, `||` or `??` chain that repeats an earlier operand
 *   of the same chain.
 *
 * Not reported:
 * - `+`, `*`, `**`, `<<`, `>>`, `>>>`: `x + x`, `x * x` and `1 << 1` are
 *   meaningful;
 * - `&` and `|`: `x & x` and `x | x` coerce to int32;
 * - a chain operand that repeats an earlier one when a call, assignment,
 *   `await` or `yield` sits between them (`n && post() && n`): the value
 *   can have changed;
 * - `x !== x`, `x != x`, `x === x` and `x == x` on a plain identifier, the
 *   NaN test (and its negation);
 * - the same four on `+x` with `x` a plain identifier (`+a !== +a`), the NaN
 *   test of the number `x` converts to;
 * - either of those under a type cast (`(a as unknown) !== (a as unknown)`);
 * - `v - v` on a plain identifier when it is compared with `0` (`v - v !== 0`):
 *   the Infinity/NaN test, `v - v` is `NaN` for both. Any other `v - v`,
 *   and a member operand (`a.b - a.b`), is still reported;
 * - the last operand of `x && x.ok && x`, where every operand between reads a
 *   property of `x` and the value is used: the chain evaluates to `x`;
 * - operands containing a call, `new`, `++`/`--`, an assignment, `await` or
 *   `yield`: two evaluations can differ (`Math.random() === Math.random()`).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'identicalOperands' | 'duplicateOperand';
type RuleOptions = [];

const CHECKED = new Set([
  '==',
  '===',
  '!=',
  '!==',
  '<',
  '<=',
  '>',
  '>=',
  '-',
  '/',
  '%',
  '^',
  'instanceof',
  'in',
]);

const EQUALITY = new Set(['==', '===', '!=', '!==']);

const IMPURE = new Set<string>([
  AST_NODE_TYPES.CallExpression,
  AST_NODE_TYPES.NewExpression,
  AST_NODE_TYPES.UpdateExpression,
  AST_NODE_TYPES.AssignmentExpression,
  AST_NODE_TYPES.AwaitExpression,
  AST_NODE_TYPES.YieldExpression,
  AST_NODE_TYPES.TaggedTemplateExpression,
  AST_NODE_TYPES.ImportExpression,
]);

function isPure(node: TSESTree.Node): boolean {
  if (IMPURE.has(node.type)) return false;
  // Functions and classes produce a fresh value each time: `() => 1 === () => 1` is false.
  if (
    node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    node.type === AST_NODE_TYPES.FunctionExpression ||
    node.type === AST_NODE_TYPES.ClassExpression ||
    node.type === AST_NODE_TYPES.ObjectExpression ||
    node.type === AST_NODE_TYPES.ArrayExpression
  ) {
    return false;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent' || key === 'loc' || key === 'range') continue;
    const children = Array.isArray(value) ? value : [value];
    for (const child of children) {
      if (
        child &&
        typeof child === 'object' &&
        typeof child.type === 'string'
      ) {
        if (!isPure(child as TSESTree.Node)) return false;
      }
    }
  }
  return true;
}

/** A plain identifier, or `+` applied to one, under any type cast: a NaN test operand. */
function isNanTestOperand(node: TSESTree.Expression): boolean {
  const bare = unwrapTypeSyntax(node);
  const value =
    bare.type === AST_NODE_TYPES.UnaryExpression && bare.operator === '+'
      ? unwrapTypeSyntax(bare.argument)
      : bare;
  return value.type === AST_NODE_TYPES.Identifier;
}

/**
 * `v - v !== 0` (also `===`, `!=`, `==`, either side): true only when `v` is
 * NaN or +/-Infinity. Neither eslint core's `no-self-compare` (comparisons
 * only) nor sonarjs `no-identical-expressions` (which reports `-` and has no
 * exemption for it) covers this, so the scope is kept to the idiom itself: a
 * plain identifier, subtracted from itself, compared with the literal `0`.
 */
function isNonFiniteTest(node: TSESTree.BinaryExpression): boolean {
  if (node.operator !== '-' || node.left.type !== AST_NODE_TYPES.Identifier) {
    return false;
  }
  const parent = node.parent;
  if (
    parent?.type !== AST_NODE_TYPES.BinaryExpression ||
    !EQUALITY.has(parent.operator)
  ) {
    return false;
  }
  const other = parent.left === node ? parent.right : parent.left;
  return other.type === AST_NODE_TYPES.Literal && other.value === 0;
}

/** `n` reads a property of the operand spelled `name`: `it.Math === Math` reads `it`. */
function readsFrom(
  n: TSESTree.Node,
  name: string,
  key: (n: TSESTree.Node) => string,
): boolean {
  if (n.type === AST_NODE_TYPES.MemberExpression) {
    return key(n.object) === name || readsFrom(n.object, name, key);
  }
  return (
    n.type === AST_NODE_TYPES.BinaryExpression &&
    (readsFrom(n.left, name, key) || readsFrom(n.right, name, key))
  );
}

/** Whether only the truthiness of `node` is read: an `if` test, `!x` and the like. */
function isTest(node: TSESTree.Node): boolean {
  const parent = node.parent!;
  if (parent.type === AST_NODE_TYPES.LogicalExpression) return isTest(parent);
  if (parent.type === AST_NODE_TYPES.UnaryExpression) {
    return parent.operator === '!';
  }
  return 'test' in parent && parent.test === node;
}

export const noIdenticalOperands = createRule<RuleOptions, MessageIds>({
  name: 'no-identical-operands',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-identical-operands.md',
      description:
        'Disallow the same operand on both sides of an operator, or twice in a logical chain',
    },
    messages: {
      identicalOperands: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Identical operands',
        description:
          'Both sides of `{{op}}` are `{{text}}`; the result is a constant',
        severity: 'HIGH',
        fix: 'Change one side to the value you meant to compare against',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-identical-operands.md',
      }),
      duplicateOperand: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Duplicate logical operand',
        description:
          '`{{text}}` appears twice in this `{{op}}` chain; the second one adds nothing',
        severity: 'MEDIUM',
        fix: 'Remove the repeat, or change it to the condition you meant',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-identical-operands.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const key = (node: TSESTree.Node) =>
      context.sourceCode
        .getTokens(node)
        // A private name's token value drops the `#`: `this.#q` is not `this.q`.
        .map((t) => (t.type === 'PrivateIdentifier' ? `#${t.value}` : t.value))
        .join(' ');

    function flatten(
      node: TSESTree.Expression,
      operator: string,
      out: TSESTree.Expression[],
    ) {
      if (
        node.type === AST_NODE_TYPES.LogicalExpression &&
        node.operator === operator
      ) {
        flatten(node.left, operator, out);
        flatten(node.right, operator, out);
      } else {
        out.push(node);
      }
    }

    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (!CHECKED.has(node.operator)) return;
        if (node.left.type === AST_NODE_TYPES.PrivateIdentifier) return;
        if (EQUALITY.has(node.operator) && isNanTestOperand(node.left)) {
          return; // `x !== x` / `+x === +x`: the NaN idiom
        }
        if (isNonFiniteTest(node)) return;
        const text = key(node.left);
        if (text !== key(node.right) || !isPure(node.left)) return;
        context.report({
          node,
          messageId: 'identicalOperands',
          data: { op: node.operator, text },
        });
      },
      LogicalExpression(node: TSESTree.LogicalExpression) {
        const parent = node.parent;
        if (
          parent.type === AST_NODE_TYPES.LogicalExpression &&
          parent.operator === node.operator
        ) {
          return; // handled from the top of the chain
        }
        const operands: TSESTree.Expression[] = [];
        flatten(node, node.operator, operands);
        // `it && it.Math === Math && it` evaluates to `it`, not to a boolean: the
        // last operand is the result of a guard, when the value is read.
        const first = key(operands[0]!);
        const guarded =
          node.operator === '&&' &&
          operands.length > 2 &&
          operands.slice(1, -1).every((o) => readsFrom(o, first, key)) &&
          !isTest(node)
            ? operands[operands.length - 1]
            : undefined;
        const seen = new Set<string>();
        for (const operand of operands) {
          if (!isPure(operand)) {
            // Evaluating it can change what the earlier operands read.
            seen.clear();
            continue;
          }
          const text = key(operand);
          if (seen.has(text) && !(operand === guarded && text === first)) {
            context.report({
              node: operand,
              messageId: 'duplicateOperand',
              data: { op: node.operator, text },
            });
          }
          seen.add(text);
        }
      },
    };
  },
});
