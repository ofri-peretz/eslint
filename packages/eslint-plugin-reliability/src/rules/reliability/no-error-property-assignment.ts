/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/** ESLint Rule: no-error-property-assignment. Pass `cause` to the constructor and subclass for a `name`; do not patch a built-in error. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  objectKeyName,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'errorProperty';
type RuleOptions = [];
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-error-property-assignment.md';
const ERRORS = new Set([
  'AggregateError',
  'Error',
  'EvalError',
  'RangeError',
  'ReferenceError',
  'SuppressedError',
  'SyntaxError',
  'TypeError',
  'URIError',
]);
const PROPERTIES = new Set(['cause', 'name', 'stack']);
const STATEMENT_LISTS = new Set<string>([
  AST_NODE_TYPES.Program,
  AST_NODE_TYPES.BlockStatement,
  AST_NODE_TYPES.StaticBlock,
  AST_NODE_TYPES.SwitchCase,
]);

export const noErrorPropertyAssignment = createRule<RuleOptions, MessageIds>({
  name: 'no-error-property-assignment',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow assigning `name`, `stack` or `cause` on a built-in error',
    },
    messages: {
      errorProperty: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Built-in error patched',
        description:
          '`{{property}}` is assigned on a `{{error}}` after it was built',
        severity: 'MEDIUM',
        fix: 'Pass `cause` to the constructor, or subclass the error to give it a name',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The built-in error an expression constructs, or `null`. */
    const constructed = (node: TSESTree.Node): string | null => {
      const expression = unwrapTypeSyntax(node);
      if (
        expression.type !== AST_NODE_TYPES.NewExpression &&
        expression.type !== AST_NODE_TYPES.CallExpression
      )
        return null;
      const { callee } = expression;
      return callee.type === AST_NODE_TYPES.Identifier &&
        ERRORS.has(callee.name) &&
        isGlobalReference(callee, context.sourceCode)
        ? callee.name
        : null;
    };

    /** The statement list that runs `write` whenever it is reached, looking out of plain blocks. */
    const runsIn = (identifier: TSESTree.Node): TSESTree.Node | undefined => {
      const write = unwrapped(identifier).parent as TSESTree.Node;
      let container: TSESTree.Node | undefined;
      if (write.type === AST_NODE_TYPES.VariableDeclarator)
        container = write.parent.parent;
      else if (write.parent?.type === AST_NODE_TYPES.ExpressionStatement)
        container = write.parent.parent;
      // A `for` initializer runs once, before the loop can be skipped.
      else if (
        write.parent?.type === AST_NODE_TYPES.ForStatement &&
        write.parent.init === write
      )
        container = write.parent;
      while (
        container?.type === AST_NODE_TYPES.BlockStatement &&
        STATEMENT_LISTS.has(container.parent.type)
      ) {
        container = container.parent;
      }
      return container;
    };

    /** A write that runs whenever its statement list is reached, and reaches `site`. */
    const dominates = (identifier: TSESTree.Node, site: TSESTree.Node) => {
      const container = runsIn(identifier);
      for (
        let current: TSESTree.Node | undefined = site;
        current;
        current = current.parent
      ) {
        if (current === container) return true;
      }
      return false;
    };

    /** `(x as T)`, `x!` and the like are still the name being written. */
    const unwrapped = (identifier: TSESTree.Node): TSESTree.Node => {
      let node = identifier;
      while (node.parent && unwrapTypeSyntax(node.parent) === identifier)
        node = node.parent;
      return node;
    };

    /** A `for…of`/`for…in` target is written after the right side has been read. */
    const writtenAt = (identifier: TSESTree.Node): number => {
      for (let current = identifier; current.parent; current = current.parent) {
        const { parent } = current;
        if (
          (parent.type === AST_NODE_TYPES.ForOfStatement ||
            parent.type === AST_NODE_TYPES.ForInStatement) &&
          parent.left === current
        ) {
          return parent.right.range[1];
        }
      }
      return identifier.range[0];
    };

    /** The error class `node` is known to hold at this point. */
    const errorClass = (node: TSESTree.Node): string | null => {
      const target = unwrapTypeSyntax(node);
      if (target.type !== AST_NODE_TYPES.Identifier) return constructed(target);
      const variable = variableOf(target, context.sourceCode);
      if (
        !variable?.defs.length ||
        variable.defs.some((d) => d.type !== 'Variable')
      )
        return null;

      const writes = variable.references
        .filter((r) => r.isWrite())
        .map((r) => {
          const { writeExpr } = r;
          const identifier = r.identifier as TSESTree.Node;
          const left = unwrapped(identifier);
          const parent = left.parent as TSESTree.Node;
          const isPlain =
            (parent.type === AST_NODE_TYPES.VariableDeclarator &&
              parent.id === left) ||
            (parent.type === AST_NODE_TYPES.AssignmentExpression &&
              parent.left === left &&
              parent.operator === '=');
          return {
            identifier,
            at: writtenAt(identifier),
            error:
              isPlain && writeExpr
                ? constructed(writeExpr as TSESTree.Node)
                : null,
          };
        })
        .sort((a, b) => a.at - b.at);

      const earlier = writes.filter((w) => w.at < target.range[0]);
      const last = earlier.at(-1);
      if (last && dominates(last.identifier, target)) return last.error;
      // Otherwise it is only known when one write surely ran and every write is an error.
      if (!earlier.some((w) => dominates(w.identifier, target))) return null;
      const classes = writes.map((w) => w.error);
      if (classes.includes(null)) return null;
      // Only a class every write shares is certain; `errors` needs that one.
      return classes.every((c) => c === classes[0]) ? classes[0]! : 'Error';
    };

    const check = (
      object: TSESTree.Node,
      property: string | null,
      node: TSESTree.Node,
    ) => {
      if (
        property === null ||
        (!PROPERTIES.has(property) && property !== 'errors')
      )
        return;
      const error = errorClass(object);
      if (
        error === null ||
        (property === 'errors' && error !== 'AggregateError')
      )
        return;
      context.report({
        node,
        messageId: 'errorProperty',
        data: { property, error },
      });
    };

    const checkTarget = (node: TSESTree.Node) => {
      const target = unwrapTypeSyntax(node);
      if (target.type === AST_NODE_TYPES.MemberExpression)
        check(target.object, propertyName(target), target);
    };

    return {
      AssignmentExpression: (node: TSESTree.AssignmentExpression) =>
        checkTarget(node.left),
      UpdateExpression: (node: TSESTree.UpdateExpression) =>
        checkTarget(node.argument),
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          callee.object.type !== AST_NODE_TYPES.Identifier ||
          callee.object.name !== 'Object' ||
          propertyName(callee) !== 'assign' ||
          !isGlobalReference(callee.object, context.sourceCode)
        ) {
          return;
        }
        const [target, ...sources] = node.arguments;
        for (const source of sources) {
          if (source.type !== AST_NODE_TYPES.ObjectExpression) continue;
          for (const property of source.properties) {
            if (property.type === AST_NODE_TYPES.Property) {
              check(target as TSESTree.Node, objectKeyName(property), property);
            }
          }
        }
      },
    };
  },
});
