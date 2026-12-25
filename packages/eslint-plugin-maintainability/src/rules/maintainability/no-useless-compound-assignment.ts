/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-compound-assignment
 * `x += 0`, `x -= 0`, `x *= 1`, `x /= 1` and `x **= 1` leave a number
 * unchanged. They are not no-ops for a string (`'a' += 0` is `'a0'`) or a
 * `null` (`null -= 0` is `0`), so the rule only reports a `let`/`const`
 * variable that is initialised with a number literal and only ever written
 * with numbers. Report-only.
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

type MessageIds = 'uselessAssignment';
type RuleOptions = [];

/** The right-hand side that makes each arithmetic compound assignment a no-op. */
const NO_OPS = new Map<string, number>([
  ['+=', 0],
  ['-=', 0],
  ['*=', 1],
  ['/=', 1],
  ['**=', 1],
]);

/** Compound assignments that may store any type. */
const LOGICAL_ASSIGNMENTS = new Set<string>(['&&=', '||=', '??=']);

// A number has one spelling; a template literal is a string, not a number.
function isNumberLiteral(node: TSESTree.Node | null): boolean {
  if (node === null) return false;
  const inner = unwrapTypeSyntax(node);
  return (
    inner.type === AST_NODE_TYPES.Literal && typeof inner.value === 'number'
  );
}

/** Does this write store a number, given the variable currently holds one? */
function writesNumber(
  identifier: TSESTree.Identifier | TSESTree.JSXIdentifier,
): boolean {
  const { parent } = identifier;
  // The initialiser itself, checked before the references are walked.
  if (parent.type === AST_NODE_TYPES.VariableDeclarator) return true;
  if (parent.type === AST_NODE_TYPES.UpdateExpression) return true;
  if (parent.type !== AST_NODE_TYPES.AssignmentExpression) return false;
  // `=` and `+=` store whatever the right side is; `-=`, `*=`, `<<=` … always
  // produce a number (or throw for a BigInt mix).
  if (parent.operator === '=' || parent.operator === '+=')
    return isNumberLiteral(parent.right);
  return !LOGICAL_ASSIGNMENTS.has(parent.operator);
}

export const noUselessCompoundAssignment = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-compound-assignment',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-compound-assignment.md',
      description:
        'Disallow compound assignments such as `x += 0` that leave a number unchanged',
    },
    messages: {
      uselessAssignment: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless compound assignment',
        description:
          'This compound assignment does not change the number stored in the variable',
        severity: 'LOW',
        fix: 'Remove the assignment, or fix the neutral value if another operator was meant',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-compound-assignment.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        const neutral = NO_OPS.get(node.operator);
        if (neutral === undefined) return;
        const right = unwrapTypeSyntax(node.right);
        if (right.type !== AST_NODE_TYPES.Literal || right.value !== neutral)
          return;

        const { left } = node;
        if (left.type !== AST_NODE_TYPES.Identifier) return;
        const variable = variableOf(left, context.sourceCode);
        if (variable?.defs.length !== 1) return;
        const [definition] = variable.defs;
        if (definition.node.type !== AST_NODE_TYPES.VariableDeclarator) return;
        // `var` is hoisted: the read may run before the initialiser.
        if (
          definition.node.parent.kind === 'var' ||
          !isNumberLiteral(definition.node.init)
        )
          return;

        const onlyNumbers = variable.references
          .filter((reference) => reference.isWrite())
          .every((reference) => writesNumber(reference.identifier));
        if (onlyNumbers)
          context.report({ node, messageId: 'uselessAssignment' });
      },
    };
  },
});
