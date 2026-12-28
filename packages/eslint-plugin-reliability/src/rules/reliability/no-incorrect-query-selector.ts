/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/** ESLint Rule: no-incorrect-query-selector. `querySelector` returns `null` or an element; `querySelectorAll` always returns a list. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  staticString,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import { followDeclaredConst } from '../../lib/static-values';

type MessageIds =
  | 'firstMatch'
  | 'idSelector'
  | 'lengthCheck'
  | 'allNullish'
  | 'oneUndefined';
type RuleOptions = [];
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-incorrect-query-selector.md';
const ID_SELECTOR = /^#[-A-Z_a-z][\w-]*$/;
const NOT_A_NODE = new Set<string>([
  AST_NODE_TYPES.ArrayExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
  AST_NODE_TYPES.ClassExpression,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.Literal,
  AST_NODE_TYPES.ObjectExpression,
  AST_NODE_TYPES.TemplateLiteral,
]);

const message = (issueName: string, description: string, fix: string) =>
  formatLLMMessage({
    icon: MessageIcons.WARNING,
    issueName,
    description,
    severity: 'MEDIUM',
    fix,
    documentationLink: DOC,
  });

export const noIncorrectQuerySelector = createRule<RuleOptions, MessageIds>({
  name: 'no-incorrect-query-selector',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow misreading what `querySelector` and `querySelectorAll` return',
    },
    messages: {
      firstMatch: message(
        'First match of a list',
        '`querySelectorAll` collects every match to keep the first',
        'Use `querySelector`',
      ),
      idSelector: message(
        'All elements for one id',
        'An id names one element',
        'Use `querySelector`',
      ),
      lengthCheck: message(
        'A NodeList is always truthy',
        'This condition is true even with no matches',
        'Test `.length > 0`',
      ),
      allNullish: message(
        'A NodeList is never nullish',
        '`querySelectorAll` returns a list, empty when nothing matches',
        'Test `.length`',
      ),
      oneUndefined: message(
        '`querySelector` returns null',
        'A missing element is `null`, never `undefined`',
        'Compare with `null`',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The query method a node calls, or `null`. */
    const query = (
      node: TSESTree.Node,
    ): 'querySelector' | 'querySelectorAll' | null => {
      if (
        node.type !== AST_NODE_TYPES.CallExpression ||
        node.optional ||
        node.arguments.length !== 1
      )
        return null;
      const { callee } = node;
      if (callee.type !== AST_NODE_TYPES.MemberExpression || callee.optional)
        return null;
      if (node.arguments[0]?.type === AST_NODE_TYPES.SpreadElement) return null;
      if (NOT_A_NODE.has(callee.object.type)) return null;
      if (
        callee.object.type === AST_NODE_TYPES.Identifier &&
        callee.object.name === 'undefined'
      )
        return null;
      const method = propertyName(callee);
      return method === 'querySelector' || method === 'querySelectorAll'
        ? method
        : null;
    };

    const isUndefined = (node: TSESTree.Node) =>
      node.type === AST_NODE_TYPES.Identifier &&
      node.name === 'undefined' &&
      isGlobalReference(node, context.sourceCode);

    const isWritten = (node: TSESTree.Node) => {
      const parent = node.parent as TSESTree.Node;
      return (
        (parent.type === AST_NODE_TYPES.AssignmentExpression &&
          parent.left === node) ||
        parent.type === AST_NODE_TYPES.UpdateExpression ||
        (parent.type === AST_NODE_TYPES.UnaryExpression &&
          parent.operator === 'delete') ||
        ((parent.type === AST_NODE_TYPES.ForInStatement ||
          parent.type === AST_NODE_TYPES.ForOfStatement) &&
          parent.left === node) ||
        parent.type === AST_NODE_TYPES.ArrayPattern ||
        parent.type === AST_NODE_TYPES.RestElement ||
        (parent.type === AST_NODE_TYPES.AssignmentPattern &&
          parent.left === node) ||
        (parent.type === AST_NODE_TYPES.Property &&
          parent.parent.type === AST_NODE_TYPES.ObjectPattern)
      );
    };

    /** `list[0]`, `list.at(0)`, `list.item(0)` */
    const readsFirst = (node: TSESTree.Node) => {
      const member = node.parent as TSESTree.Node;
      if (
        member.type !== AST_NODE_TYPES.MemberExpression ||
        member.object !== node ||
        member.optional
      )
        return false;
      const zero = (n: TSESTree.Node | undefined) =>
        n?.type === AST_NODE_TYPES.Literal && n.value === 0;
      if (member.computed && zero(member.property)) return !isWritten(member);
      const method = propertyName(member);
      const call = member.parent;
      return (
        (method === 'at' || method === 'item') &&
        call.type === AST_NODE_TYPES.CallExpression &&
        call.callee === member &&
        !call.optional &&
        call.arguments.length === 1 &&
        zero(call.arguments[0])
      );
    };

    const isTested = (node: TSESTree.Node): boolean => {
      const parent = node.parent as TSESTree.Node;
      switch (parent.type) {
        case AST_NODE_TYPES.UnaryExpression:
          return parent.operator === '!';
        case AST_NODE_TYPES.LogicalExpression:
          return parent.operator !== '??' && isTested(parent);
        case AST_NODE_TYPES.CallExpression:
          return (
            parent.callee.type === AST_NODE_TYPES.Identifier &&
            parent.callee.name === 'Boolean' &&
            parent.arguments[0] === node &&
            isGlobalReference(parent.callee, context.sourceCode)
          );
        case AST_NODE_TYPES.IfStatement:
        case AST_NODE_TYPES.WhileStatement:
        case AST_NODE_TYPES.DoWhileStatement:
        case AST_NODE_TYPES.ForStatement:
        case AST_NODE_TYPES.ConditionalExpression:
          return parent.test === node;
        default:
          return false;
      }
    };

    /** A query used as a value: its truthiness and its nullish comparisons. */
    const checkValue = (
      node: TSESTree.Node,
      method: 'querySelector' | 'querySelectorAll',
    ) => {
      if (method === 'querySelectorAll' && isTested(node)) {
        context.report({ node, messageId: 'lengthCheck' });
        return;
      }
      const parent = node.parent as TSESTree.Node;
      if (parent.type !== AST_NODE_TYPES.BinaryExpression) return;
      const other = parent.left === node ? parent.right : parent.left;
      const strict = parent.operator === '===' || parent.operator === '!==';
      if (method === 'querySelector') {
        if (strict && isUndefined(other))
          context.report({ node: parent, messageId: 'oneUndefined' });
      } else if (
        (strict || parent.operator === '==' || parent.operator === '!=') &&
        (isUndefined(other) ||
          (other.type === AST_NODE_TYPES.Literal && other.raw === 'null'))
      ) {
        context.report({ node: parent, messageId: 'allNullish' });
      }
    };

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const method = query(node);
        if (method === null) return;
        if (method === 'querySelectorAll') {
          // `delete list.at(0)` discards the read, so there is no first match to fetch.
          const read = node.parent.parent as TSESTree.Node;
          const deleted =
            read.parent?.type === AST_NODE_TYPES.UnaryExpression &&
            read.parent.operator === 'delete';
          if (readsFirst(node) && !deleted) {
            context.report({ node, messageId: 'firstMatch' });
            return;
          }
          const selector = staticString(node.arguments[0] as TSESTree.Node);
          if (
            selector !== null &&
            selector !== undefined &&
            ID_SELECTOR.test(selector)
          ) {
            context.report({ node, messageId: 'idSelector' });
          }
        }
        checkValue(node, method);
      },
      Identifier(node: TSESTree.Identifier) {
        const parent = node.parent as TSESTree.Node;
        if (
          parent.type === AST_NODE_TYPES.VariableDeclarator &&
          parent.id === node
        )
          return;
        const value = followDeclaredConst(node, context.sourceCode);
        // One step only: `const alias = list` is read as a new name, not as the query.
        const definition = variableOf(node, context.sourceCode)?.defs[0]?.node;
        const direct =
          definition?.type === AST_NODE_TYPES.VariableDeclarator &&
          definition.init &&
          unwrapTypeSyntax(definition.init) === value;
        const method = direct ? query(value) : null;
        if (method !== null) checkValue(node, method);
      },
    };
  },
});
