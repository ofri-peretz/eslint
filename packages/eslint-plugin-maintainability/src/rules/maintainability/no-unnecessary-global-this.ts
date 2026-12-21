/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-global-this
 * `globalThis.setTimeout(...)` reads the same global as `setTimeout(...)`.
 * Left alone: existence checks (`if (globalThis.x)`, `globalThis.x ?? y`),
 * which rely on the property read not throwing, writes, optional chains and
 * `eval`. Report-only: the rule never rewrites the code.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryGlobalThis';
type RuleOptions = [];

// Reserved words cannot be read as bare identifiers.
const RESERVED = new Set<string>([
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'function',
  'if',
  'import',
  'in',
  'instanceof',
  'new',
  'null',
  'return',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'typeof',
  'var',
  'void',
  'while',
  'with',
  'yield',
  'let',
  'static',
  'implements',
  'interface',
  'package',
  'private',
  'protected',
  'public',
]);

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const EQUALITY = new Set<string>(['==', '!=', '===', '!==']);
const TEST_PARENTS = new Set<string>([
  AST_NODE_TYPES.IfStatement,
  AST_NODE_TYPES.ConditionalExpression,
  AST_NODE_TYPES.WhileStatement,
  AST_NODE_TYPES.DoWhileStatement,
  AST_NODE_TYPES.ForStatement,
]);

function findVariable(
  scope: TSESLint.Scope.Scope | null,
  name: string,
): TSESLint.Scope.Variable | undefined {
  for (let s = scope; s; s = s.upper) {
    const variable = s.set.get(name);
    if (variable) return variable;
  }
  return undefined;
}

/** A global that is configured or built in, and not declared in the source. */
function isActiveGlobal(variable: TSESLint.Scope.Variable | undefined) {
  return variable?.scope.type === 'global' && variable.defs.length === 0;
}

function staticName(node: TSESTree.MemberExpression): string | undefined {
  if (!node.computed) return (node.property as TSESTree.Identifier).name;
  const { property } = node;
  return property.type === AST_NODE_TYPES.Literal &&
    typeof property.value === 'string'
    ? property.value
    : undefined;
}

/** `globalThis.x` is assigned, updated, deleted or destructured into. */
function isWriteTarget(node: TSESTree.MemberExpression): boolean {
  const { parent } = node;
  switch (parent.type) {
    case AST_NODE_TYPES.AssignmentExpression:
      return parent.left === node;
    case AST_NODE_TYPES.UpdateExpression:
      return true;
    case AST_NODE_TYPES.UnaryExpression:
      return parent.operator === 'delete';
    case AST_NODE_TYPES.ArrayPattern:
      return true;
    case AST_NODE_TYPES.Property:
      return (
        parent.value === node &&
        parent.parent.type === AST_NODE_TYPES.ObjectPattern
      );
    default:
      return false;
  }
}

/** The read must stay: a missing global is `undefined` here, a ReferenceError bare. */
function isExistenceCheck(node: TSESTree.MemberExpression): boolean {
  const { parent } = node;
  if (parent.type === AST_NODE_TYPES.LogicalExpression) return true;
  if (parent.type === AST_NODE_TYPES.UnaryExpression)
    return parent.operator === '!';
  if (parent.type === AST_NODE_TYPES.BinaryExpression)
    return (
      EQUALITY.has(parent.operator) &&
      isNullish(parent.left === node ? parent.right : parent.left)
    );
  return (
    TEST_PARENTS.has(parent.type) &&
    (parent as { test?: TSESTree.Node }).test === node
  );
}

/** `globalThis.x?.y` and `globalThis.x?.()` throw nothing when the global is absent. */
function isOptionalChainParent(parent: TSESTree.Node): boolean {
  return (
    (parent.type === AST_NODE_TYPES.MemberExpression ||
      parent.type === AST_NODE_TYPES.CallExpression) &&
    parent.optional
  );
}

function isCalleeOf(node: TSESTree.MemberExpression): boolean {
  return (
    node.parent.type === AST_NODE_TYPES.CallExpression &&
    node.parent.callee === node
  );
}

function isNullish(node: TSESTree.Node): boolean {
  return (
    (node.type === AST_NODE_TYPES.Literal && node.value === null) ||
    (node.type === AST_NODE_TYPES.Identifier && node.name === 'undefined')
  );
}

export const noUnnecessaryGlobalThis = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-global-this',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-global-this.md',
      description: 'Disallow reading built-in globals through `globalThis`',
    },
    messages: {
      unnecessaryGlobalThis: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary globalThis',
        description: 'Read "{{name}}" directly instead of through globalThis',
        severity: 'LOW',
        fix: 'Use the global name without the globalThis prefix',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-global-this.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      MemberExpression(node: TSESTree.MemberExpression) {
        const { object } = node;
        if (
          object.type !== AST_NODE_TYPES.Identifier ||
          object.name !== 'globalThis'
        )
          return;
        const { sourceCode } = context;
        // `globalThis` is the global object unless a binding shadows it; oxlint keeps no scope entry for it.
        const globalThisVariable = findVariable(
          sourceCode.getScope(node),
          'globalThis',
        );
        if (globalThisVariable && !isActiveGlobal(globalThisVariable)) return;
        if (
          isWriteTarget(node) ||
          isExistenceCheck(node) ||
          node.optional ||
          isOptionalChainParent(node.parent)
        )
          return;

        const name = staticName(node);
        if (
          name === undefined ||
          !IDENTIFIER.test(name) ||
          RESERVED.has(name) ||
          (name === 'eval' && isCalleeOf(node))
        )
          return;
        if (!isActiveGlobal(findVariable(sourceCode.getScope(node), name)))
          return;

        context.report({
          node,
          messageId: 'unnecessaryGlobalThis',
          data: { name },
        });
      },
    };
  },
});
