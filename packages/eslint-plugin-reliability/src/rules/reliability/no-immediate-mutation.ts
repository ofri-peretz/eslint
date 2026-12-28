/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/** ESLint Rule: no-immediate-mutation. A value changed by the very next statement belongs in its initializer. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  objectKeyName,
  propertyName,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'immediateMutation';
type RuleOptions = [];
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-immediate-mutation.md';

export const noImmediateMutation = createRule<RuleOptions, MessageIds>({
  name: 'no-immediate-mutation',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow mutating a value in the statement right after it is created',
    },
    messages: {
      immediateMutation: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Immediate mutation',
        description:
          '`{{name}}` is changed by the statement right after it is created',
        severity: 'LOW',
        fix: 'Write the value into the initializer of `{{name}}`',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isGlobalName = (node: TSESTree.Node, names: string[]) =>
      node.type === AST_NODE_TYPES.Identifier &&
      names.includes(node.name) &&
      isGlobalReference(node, context.sourceCode);

    /** Would writing `left` in the literal skip an accessor the assignment runs? */
    const hitsAccessor = (
      value: TSESTree.ObjectExpression,
      left: TSESTree.MemberExpression | null,
    ) => {
      const accessors = value.properties.filter(
        (p): p is TSESTree.Property =>
          p.type === AST_NODE_TYPES.Property && p.kind !== 'init',
      );
      if (!accessors.length) return false;
      const written = left && propertyName(left);
      return (
        !written ||
        accessors.some((p) => (objectKeyName(p) ?? written) === written)
      );
    };

    /** Every name `x = y = <value>` gives the same value, and that value. */
    const chain = (
      id: TSESTree.Identifier,
      init: TSESTree.Expression,
    ): [TSESTree.Identifier[], TSESTree.Expression] => {
      const ids = [id];
      let value = init;
      while (
        value.type === AST_NODE_TYPES.AssignmentExpression &&
        value.operator === '=' &&
        value.left.type === AST_NODE_TYPES.Identifier
      ) {
        ids.push(value.left);
        value = value.right;
      }
      return [ids, value];
    };

    /** The `x` and the literal of `const x = <value>` or `x = <value>`. */
    const creation = (
      statement: TSESTree.Node,
    ): [TSESTree.Identifier[], TSESTree.Expression] | null => {
      if (statement.type === AST_NODE_TYPES.VariableDeclaration) {
        const last = statement.declarations.at(-1);
        return last?.id.type === AST_NODE_TYPES.Identifier && last.init
          ? chain(last.id, last.init)
          : null;
      }
      if (statement.type !== AST_NODE_TYPES.ExpressionStatement) return null;
      const { expression } = statement;
      return expression.type === AST_NODE_TYPES.AssignmentExpression &&
        expression.operator === '=' &&
        expression.left.type === AST_NODE_TYPES.Identifier
        ? chain(expression.left, expression.right)
        : null;
    };

    /** The mutation `expression` makes to `name`, and the values it feeds in. */
    const mutationInputs = (
      expression: TSESTree.Expression,
      name: string,
      value: TSESTree.Expression,
    ): TSESTree.Node[] | null => {
      const isTarget = (node: TSESTree.Node) =>
        node.type === AST_NODE_TYPES.Identifier && node.name === name;

      if (value.type === AST_NODE_TYPES.ObjectExpression) {
        if (expression.type === AST_NODE_TYPES.AssignmentExpression) {
          const { left, right, operator } = expression;
          if (
            operator !== '=' ||
            left.type !== AST_NODE_TYPES.MemberExpression ||
            left.optional ||
            !isTarget(left.object)
          )
            return null;
          if (
            left.property.type === AST_NODE_TYPES.PrivateIdentifier ||
            hitsAccessor(value, left)
          )
            return null;
          return left.computed ? [left.property, right] : [right];
        }
      }

      if (
        expression.type !== AST_NODE_TYPES.CallExpression ||
        expression.optional
      )
        return null;
      const { callee, arguments: args } = expression;
      if (callee.type !== AST_NODE_TYPES.MemberExpression || callee.optional)
        return null;
      const method = propertyName(callee);
      const hasSpread = args.some(
        (a) => a.type === AST_NODE_TYPES.SpreadElement,
      );

      if (value.type === AST_NODE_TYPES.ObjectExpression) {
        const [target, source] = args;
        return !hitsAccessor(value, null) &&
          method === 'assign' &&
          isGlobalName(callee.object, ['Object']) &&
          target &&
          isTarget(target) &&
          source &&
          source.type !== AST_NODE_TYPES.SpreadElement
          ? [source]
          : null;
      }
      if (!isTarget(callee.object)) return null;
      if (value.type === AST_NODE_TYPES.ArrayExpression) {
        return (method === 'push' || method === 'unshift') && args.length
          ? args
          : null;
      }
      if (value.type !== AST_NODE_TYPES.NewExpression) return null;
      const [initial] = value.arguments;
      if (initial && initial.type !== AST_NODE_TYPES.ArrayExpression)
        return null;
      if (method === 'add' && args.length === 1 && !hasSpread) {
        return isGlobalName(value.callee, ['Set', 'WeakSet']) ? args : null;
      }
      if (method === 'set' && args.length === 2 && !hasSpread) {
        return isGlobalName(value.callee, ['Map', 'WeakMap']) ? args : null;
      }
      return null;
    };

    const checkList = (statements: TSESTree.Node[]) => {
      for (const [position, statement] of statements.entries()) {
        const next = statements[position + 1];
        if (next?.type !== AST_NODE_TYPES.ExpressionStatement) continue;
        const inner =
          statement.type === AST_NODE_TYPES.ExportNamedDeclaration
            ? statement.declaration
            : statement;
        const created = inner && creation(inner);
        if (!created) continue;
        const [ids, value] = created;
        let id: TSESTree.Identifier | undefined;
        let inputs: TSESTree.Node[] | null = null;
        for (const candidate of ids) {
          inputs = mutationInputs(next.expression, candidate.name, value);
          id = candidate;
          if (inputs) break;
        }
        if (!inputs || !id) continue;
        const references = ids.flatMap(
          (each) => variableOf(each, context.sourceCode)?.references ?? [],
        );
        const readsItself = inputs.some((input) =>
          references.some(
            (r) =>
              r.identifier.range[0] >= input.range[0] &&
              r.identifier.range[1] <= input.range[1],
          ),
        );
        if (!readsItself)
          context.report({
            node: next,
            messageId: 'immediateMutation',
            data: { name: id.name },
          });
      }
    };

    return {
      Program: (node: TSESTree.Program) => checkList(node.body),
      BlockStatement: (node: TSESTree.BlockStatement) => checkList(node.body),
      StaticBlock: (node: TSESTree.StaticBlock) => checkList(node.body),
      SwitchCase: (node: TSESTree.SwitchCase) => checkList(node.consequent),
      TSModuleBlock: (node: TSESTree.TSModuleBlock) => checkList(node.body),
    };
  },
});
