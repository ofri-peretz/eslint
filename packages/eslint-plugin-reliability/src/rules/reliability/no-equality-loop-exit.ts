/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-equality-loop-exit
 * `for (i = 0; i != n; i += 2)` never ends when the counter steps over `n`.
 * Reported: a `for` whose test is `==`, `!=`, `===` or `!==` on a counter its
 * update clause steps with `++`, `--`, `+=` or `-=`. Not reported: a counter
 * stepped by exactly 1 toward a literal bound, from a literal start, and never
 * touched in the body, which cannot skip the bound; and a step of 1 or -1
 * picked by comparing the start with the bound (`stepsTowardBound`).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'equalityExit';
type RuleOptions = [];

const EQUALITY = new Set(['==', '!=', '===', '!==']);

type Step = TSESTree.UpdateExpression | TSESTree.AssignmentExpression;

const isStep = (e: TSESTree.Node): e is Step =>
  e.type === AST_NODE_TYPES.UpdateExpression ||
  (e.type === AST_NODE_TYPES.AssignmentExpression &&
    (e.operator === '+=' || e.operator === '-='));

const steps = (e: TSESTree.Expression): Step[] | null =>
  isStep(e)
    ? [e]
    : e.type === AST_NODE_TYPES.SequenceExpression &&
        e.expressions.every(isStep)
      ? (e.expressions as Step[])
      : null;

const stepTarget = (s: Step): TSESTree.Node =>
  s.type === AST_NODE_TYPES.UpdateExpression ? s.argument : s.left;

// A number has one spelling; staticString() is for strings.
const numberLiteral = (
  n: TSESTree.Node | null | undefined,
): number | undefined =>
  n?.type === AST_NODE_TYPES.Literal && typeof n.value === 'number'
    ? n.value
    : undefined;

const ORDER = new Set(['<', '<=', '>', '>=']);

/** `1` or `-1` as written. */
const unit = (n: TSESTree.Expression): number | undefined =>
  numberLiteral(n) === 1
    ? 1
    : n.type === AST_NODE_TYPES.UnaryExpression &&
        n.operator === '-' &&
        numberLiteral(n.argument) === 1
      ? -1
      : undefined;

export const noEqualityLoopExit = createRule<RuleOptions, MessageIds>({
  name: 'no-equality-loop-exit',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-equality-loop-exit.md',
      description:
        'Disallow `==` / `!=` as the exit test of a `for` loop that steps its counter',
    },
    messages: {
      equalityExit: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Equality loop exit',
        description:
          'This loop ends only when the counter lands exactly on the bound; `{{operator}}` never stops it if a step skips past',
        severity: 'MEDIUM',
        fix: 'Use `<`, `<=`, `>` or `>=`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-equality-loop-exit.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** A by-one step toward a literal bound from a literal start, untouched in the body. */
    function cannotSkip(
      loop: TSESTree.ForStatement,
      test: TSESTree.BinaryExpression,
      bound: TSESTree.Node,
      step: Step,
    ): boolean {
      if (test.operator !== '!=' && test.operator !== '!==') return false;
      const counter = stepTarget(step) as TSESTree.Identifier;
      const byOne =
        step.type === AST_NODE_TYPES.UpdateExpression ||
        numberLiteral(step.right) === 1;
      if (!byOne) return false;
      const [lo, hi] = loop.body.range;
      const touched = variableOf(counter, context.sourceCode)?.references.some(
        (r) => r.identifier.range[0] > lo && r.identifier.range[1] < hi,
      );
      if (touched) return false;
      const init = loop.init;
      const begin =
        init?.type === AST_NODE_TYPES.VariableDeclaration
          ? init.declarations.length === 1
            ? numberLiteral(init.declarations[0].init)
            : undefined
          : init?.type === AST_NODE_TYPES.AssignmentExpression
            ? numberLiteral(init.right)
            : undefined;
      const end = numberLiteral(bound);
      if (begin === undefined || end === undefined) return false;
      const up = step.operator === '++' || step.operator === '+=';
      return Math.sign(end - begin) === (up ? 1 : -1);
    }

    /**
     * `const step = a < b ? 1 : -1; for (i = a; i !== b; i += step)`: the step
     * always points at the bound. The body may not write the counter or either
     * end of the range.
     */
    function stepsTowardBound(
      loop: TSESTree.ForStatement,
      bound: TSESTree.Node,
      step: Step,
    ): boolean {
      if (
        step.type !== AST_NODE_TYPES.AssignmentExpression ||
        step.right.type !== AST_NODE_TYPES.Identifier
      )
        return false;
      const def = variableOf(step.right, context.sourceCode)?.defs[0];
      if (def?.type !== 'Variable' || def.parent.kind !== 'const') return false;
      const pick = def.node.init;
      if (
        pick?.type !== AST_NODE_TYPES.ConditionalExpression ||
        pick.test.type !== AST_NODE_TYPES.BinaryExpression ||
        !ORDER.has(pick.test.operator)
      )
        return false;
      const init = loop.init;
      const start =
        init?.type === AST_NODE_TYPES.VariableDeclaration
          ? init.declarations.length === 1
            ? init.declarations[0].init
            : undefined
          : init?.type === AST_NODE_TYPES.AssignmentExpression
            ? init.right
            : undefined;
      if (!start) return false;
      const text = (n: TSESTree.Node) => context.sourceCode.getText(n);
      const [a, b] = [text(pick.test.left), text(pick.test.right)];
      const forward = a === text(start) && b === text(bound);
      if (!forward && !(a === text(bound) && b === text(start))) return false;
      const up = pick.test.operator.startsWith('<') === forward ? 1 : -1;
      const sign = step.operator === '+=' ? up : -up;
      if (unit(pick.consequent) !== sign || unit(pick.alternate) !== -sign)
        return false;
      const [lo, hi] = loop.body.range;
      return [stepTarget(step), start, bound].every(
        (n) =>
          n.type === AST_NODE_TYPES.Literal ||
          (n.type === AST_NODE_TYPES.Identifier &&
            !variableOf(n, context.sourceCode)?.references.some(
              (r) =>
                r.isWrite() &&
                r.identifier.range[0] >= lo &&
                r.identifier.range[1] <= hi,
            )),
      );
    }

    return {
      ForStatement(node: TSESTree.ForStatement) {
        const { test, update } = node;
        if (
          test?.type !== AST_NODE_TYPES.BinaryExpression ||
          !EQUALITY.has(test.operator) ||
          !update
        )
          return;
        const list = steps(update);
        if (!list) return;
        const stepped = (n: TSESTree.Node) =>
          n.type === AST_NODE_TYPES.Identifier &&
          list.some((s) => {
            const t = stepTarget(s);
            return t.type === AST_NODE_TYPES.Identifier && t.name === n.name;
          });
        // The counter may sit on either side: `i !== n` or `n !== i`.
        const bound = stepped(test.left)
          ? test.right
          : stepped(test.right)
            ? test.left
            : undefined;
        if (!bound) return;
        if (
          list.length === 1 &&
          (cannotSkip(node, test, bound, list[0]) ||
            (test.operator.startsWith('!') &&
              stepsTowardBound(node, bound, list[0])))
        )
          return;
        context.report({
          node: test,
          messageId: 'equalityExit',
          data: { operator: test.operator },
        });
      },
    };
  },
});
