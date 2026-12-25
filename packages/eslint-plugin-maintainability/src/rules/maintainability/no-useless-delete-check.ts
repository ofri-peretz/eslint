/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-delete-check
 * `if (map.has(k)) map.delete(k)` and `if (k in obj) delete obj[k]`: deleting
 * a key that is not there does nothing, so the guard only repeats the work.
 *
 * The receiver must be provably a plain `const` object literal or a `const`
 * `new Map/Set/WeakMap/WeakSet(…)`: a Proxy, a user class with its own
 * `has`/`delete`, or a getter-backed key would make the guard meaningful.
 * Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  objectKeyName,
  propertyName,
  staticString,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessDeleteCheck';
type RuleOptions = [];
type Variable = TSESLint.Scope.Variable;

const COLLECTIONS = new Set<string>(['Set', 'Map', 'WeakSet', 'WeakMap']);

/** The initialiser of a variable declared once with `const`. */
function constInitializer(
  variable: Variable | undefined,
): TSESTree.Expression | null | undefined {
  if (variable?.defs.length !== 1) return undefined;
  const [{ node, name }] = variable.defs;
  if (
    node.type !== AST_NODE_TYPES.VariableDeclarator ||
    node.id !== name ||
    node.parent.kind !== 'const'
  )
    return undefined;
  return node.init;
}

/** A `const` bound to `new Map(…)`, `new Set(…)`, … of the global classes. */
function isCollection(
  variable: Variable | undefined,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const init = constInitializer(variable);
  if (!init) return false;
  const value = unwrapTypeSyntax(init);
  return (
    value.type === AST_NODE_TYPES.NewExpression &&
    value.callee.type === AST_NODE_TYPES.Identifier &&
    COLLECTIONS.has(value.callee.name) &&
    isGlobalReference(value.callee, sourceCode)
  );
}

/** A `const` bound to an object literal that cannot swap its prototype in. */
function isPlainObject(variable: Variable | undefined): boolean {
  const init = constInitializer(variable);
  if (!init) return false;
  const value = unwrapTypeSyntax(init);
  return (
    value.type === AST_NODE_TYPES.ObjectExpression &&
    value.properties.every(
      (property) =>
        property.type === AST_NODE_TYPES.SpreadElement ||
        objectKeyName(property) !== '__proto__',
    )
  );
}

/** Declared `string` or `number`: reading it twice cannot run a `toString`. */
function isPrimitiveKey(variable: Variable | undefined): boolean {
  if (variable?.defs.length !== 1) return false;
  const name = variable.defs[0].name as TSESTree.Identifier;
  const type = name.typeAnnotation?.typeAnnotation.type;
  return (
    type === AST_NODE_TYPES.TSStringKeyword ||
    type === AST_NODE_TYPES.TSNumberKeyword
  );
}

/** The only statement of a branch, with or without braces. */
function singleStatement(
  node: TSESTree.Statement,
): TSESTree.Statement | undefined {
  if (node.type !== AST_NODE_TYPES.BlockStatement) return node;
  return node.body.length === 1 ? node.body[0] : undefined;
}

/** `receiver.method(argument)` with one plain argument and no optional chain. */
function oneArgumentCall(
  raw: TSESTree.Node,
  method: string,
): { receiver: TSESTree.Identifier; argument: TSESTree.Node } | undefined {
  const node = unwrapTypeSyntax(raw);
  // An optional chain is wrapped in a ChainExpression, so it is not a call here.
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.arguments.length !== 1
  )
    return undefined;
  const { callee } = node;
  const [argument] = node.arguments;
  if (
    callee.type !== AST_NODE_TYPES.MemberExpression ||
    callee.object.type !== AST_NODE_TYPES.Identifier ||
    propertyName(callee) !== method ||
    argument.type === AST_NODE_TYPES.SpreadElement
  )
    return undefined;
  return { receiver: callee.object, argument: unwrapTypeSyntax(argument) };
}

export const noUselessDeleteCheck = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-delete-check',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-delete-check.md',
      description:
        'Disallow an existence check before deleting the same key from a Map, Set or object literal',
    },
    messages: {
      uselessDeleteCheck: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless delete check',
        description:
          'Deleting a key that is not present does nothing, so the existence check before it is unnecessary',
        severity: 'LOW',
        fix: 'Call delete directly without the `has` / `in` guard',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-delete-check.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** Both calls read the same collection and the same literal or variable key. */
    function isCollectionCheck(
      test: TSESTree.Node,
      expression: TSESTree.Node,
    ): boolean {
      const has = oneArgumentCall(test, 'has');
      const remove = oneArgumentCall(expression, 'delete');
      if (!has || !remove) return false;
      // Same scope, so the same name is the same variable.
      if (has.receiver.name !== remove.receiver.name) return false;
      if (
        !isCollection(
          variableOf(has.receiver, context.sourceCode),
          context.sourceCode,
        )
      )
        return false;
      const [a, b] = [has.argument, remove.argument];
      if (a.type === AST_NODE_TYPES.Identifier)
        return b.type === AST_NODE_TYPES.Identifier && a.name === b.name;
      // A regular expression literal is a fresh object each time it runs.
      return (
        a.type === AST_NODE_TYPES.Literal &&
        b.type === AST_NODE_TYPES.Literal &&
        a.raw === b.raw &&
        !('regex' in a)
      );
    }

    /** `k in obj` guarding `delete obj[k]` / `delete obj.k`. */
    function isObjectCheck(
      test: TSESTree.Node,
      expression: TSESTree.UnaryExpression,
    ): boolean {
      const check = unwrapTypeSyntax(test);
      const target = unwrapTypeSyntax(expression.argument);
      if (
        check.type !== AST_NODE_TYPES.BinaryExpression ||
        check.operator !== 'in' ||
        target.type !== AST_NODE_TYPES.MemberExpression ||
        check.right.type !== AST_NODE_TYPES.Identifier ||
        target.object.type !== AST_NODE_TYPES.Identifier
      )
        return false;
      if (check.right.name !== target.object.name) return false;
      if (!isPlainObject(variableOf(check.right, context.sourceCode)))
        return false;

      const name = propertyName(target);
      if (name !== null) return name === staticString(check.left);
      // `delete obj[k]` with a variable key: it must be a declared string or
      // number, because an object key would be converted twice.
      const key = unwrapTypeSyntax(check.left);
      const deleted = target.property;
      return (
        key.type === AST_NODE_TYPES.Identifier &&
        deleted.type === AST_NODE_TYPES.Identifier &&
        key.name === deleted.name &&
        isPrimitiveKey(variableOf(key, context.sourceCode))
      );
    }

    return {
      IfStatement(node: TSESTree.IfStatement) {
        if (node.alternate) return;
        const { consequent } = node;
        const statement = singleStatement(consequent);
        if (!statement || statement.type !== AST_NODE_TYPES.ExpressionStatement)
          return;

        const expression = unwrapTypeSyntax(statement.expression);
        const useless =
          expression.type === AST_NODE_TYPES.UnaryExpression
            ? expression.operator === 'delete' &&
              isObjectCheck(node.test, expression)
            : isCollectionCheck(node.test, expression);
        if (useless)
          context.report({ node: node.test, messageId: 'uselessDeleteCheck' });
      },
    };
  },
});
