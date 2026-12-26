/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-truthiness-check
 * Inside the branch of `if (x)`, `x ? a : b` or `x && a`, a variable that the
 * condition tested already has a known truthiness. Testing it again
 * (`if (x) { if (x) … }`, `if (x) { … !x … }`, `else { x || f() }`) cannot
 * change the outcome: the inner check is dead logic or a copy-paste slip.
 *
 * Reported only when the answer is certain: the variable is not assigned
 * inside the branch or the condition, not assigned from another function, and
 * the repeated test is used as a condition (`!x`, the left of `&&`/`||`, an
 * `if` test, or an operand of those). `y && x` used as a value, as in JSX
 * `{right && children}`, is not a condition and is left alone. A literal
 * `if (true)` / `if (false)` is reported too; loops (`while (true)`) are not.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'redundantCheck' | 'constantCondition';
type RuleOptions = [];
type Node = TSESTree.Node;
type Variable = TSESLint.Scope.Variable;

const FUNCTION_TYPES = new Set<string>([
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
]);

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-redundant-truthiness-check.md';

const within = (inner: Node, outer: Node): boolean =>
  inner.range[0] >= outer.range[0] && inner.range[1] <= outer.range[1];

export const noRedundantTruthinessCheck = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-truthiness-check',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow testing a variable again inside a branch where the earlier condition already decided it',
    },
    messages: {
      redundantCheck: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Redundant condition',
        description:
          'This always evaluates to {{value}}: an enclosing condition already decided it',
        severity: 'MEDIUM',
        fix: 'Remove the repeated check, or fix the condition that was meant',
        documentationLink: DOC,
      }),
      constantCondition: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Constant condition',
        description: 'This condition is always {{value}}',
        severity: 'MEDIUM',
        fix: 'Remove the condition and keep the branch that runs',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const variableOf = (id: TSESTree.Identifier): Variable | undefined => {
      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(id);
        scope;
        scope = scope.upper
      ) {
        const variable = scope.set.get(id.name);
        if (variable) return variable.defs.length > 0 ? variable : undefined;
      }
      return undefined;
    };

    /** What the condition `test` tells about variables when it is `truthy`. */
    const facts = (
      test: Node,
      truthy: boolean,
      out = new Map<Variable, boolean>(),
    ): Map<Variable, boolean> => {
      if (test.type === AST_NODE_TYPES.Identifier) {
        const variable = variableOf(test);
        if (variable) out.set(variable, truthy);
      } else if (
        test.type === AST_NODE_TYPES.UnaryExpression &&
        test.operator === '!'
      ) {
        facts(test.argument, !truthy, out);
      } else if (
        test.type === AST_NODE_TYPES.LogicalExpression &&
        test.operator === (truthy ? '&&' : '||')
      ) {
        facts(test.left, truthy, out);
        facts(test.right, truthy, out);
      }
      return out;
    };

    /** Is the identifier used as a condition, not only as a value? */
    const isCondition = (id: Node): boolean => {
      let child = id;
      // The walk always ends at `Program`, which is not a logical expression, so it never falls out of the loop.
      for (
        let parent = id.parent as Node;
        ;
        child = parent, parent = parent.parent as Node
      ) {
        if (
          parent.type === AST_NODE_TYPES.UnaryExpression &&
          parent.operator === '!'
        )
          return true;
        if (
          (parent.type === AST_NODE_TYPES.IfStatement ||
            parent.type === AST_NODE_TYPES.ConditionalExpression) &&
          parent.test === child
        )
          return true;
        if (
          parent.type !== AST_NODE_TYPES.LogicalExpression ||
          parent.operator === '??'
        )
          return false;
        if (parent.left === child) return true;
      }
    };

    /** Can the variable change between the condition and the repeated test? */
    const mayChange = (
      variable: Variable,
      id: TSESTree.Identifier,
      source: Node,
      region: Node,
    ): boolean => {
      const useFunction = context.sourceCode.getScope(id).variableScope;
      return variable.references.some(
        (ref) =>
          ref.isWrite() &&
          !ref.init &&
          (ref.from.variableScope !== useFunction ||
            within(ref.identifier, source) ||
            within(ref.identifier, region)),
      );
    };

    /** Variables never reassigned after their declaration keep their value everywhere. */
    const isStable = (variable: Variable): boolean =>
      !variable.references.some((ref) => ref.isWrite() && !ref.init);

    const check = (id: TSESTree.Identifier) => {
      if (!isCondition(id)) return;
      const variable = variableOf(id);
      if (!variable) return;
      const stable = isStable(variable);
      let child: Node = id;
      for (
        let parent: Node | undefined = id.parent;
        parent;
        child = parent, parent = (parent as Node).parent
      ) {
        if (!stable && FUNCTION_TYPES.has(parent.type)) return;
        let source: Node | undefined;
        let truthy = true;
        if (
          parent.type === AST_NODE_TYPES.IfStatement ||
          parent.type === AST_NODE_TYPES.ConditionalExpression
        ) {
          if (child === parent.consequent) source = parent.test;
          else if (child === parent.alternate) {
            source = parent.test;
            truthy = false;
          }
        } else if (
          parent.type === AST_NODE_TYPES.LogicalExpression &&
          parent.right === child &&
          parent.operator !== '??'
        ) {
          source = parent.left;
          truthy = parent.operator === '&&';
        }
        if (!source) continue;
        const known = facts(source, truthy).get(variable);
        if (known === undefined) continue;
        if (!stable && mayChange(variable, id, source, child)) return;
        context.report({
          node: id,
          messageId: 'redundantCheck',
          data: { value: known ? 'truthy' : 'falsy' },
        });
        return;
      }
    };

    return {
      Identifier: check,
      IfStatement(node: TSESTree.IfStatement) {
        if (
          node.test.type === AST_NODE_TYPES.Literal &&
          typeof node.test.value === 'boolean'
        )
          context.report({
            node: node.test,
            messageId: 'constantCondition',
            data: { value: node.test.value ? 'true' : 'false' },
          });
      },
    };
  },
});
