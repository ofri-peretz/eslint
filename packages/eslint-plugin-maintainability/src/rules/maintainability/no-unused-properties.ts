/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unused-properties
 * `const config = { a: 1, b: 2 }` where the file only ever reads `config.a`
 * leaves `b` as dead data. The rule reports a property of a local `const`
 * object literal that no `config.x` / `config['x']` read in the file names,
 * and says nothing the moment the object may be read some other way: passed
 * on, returned, exported, spread, destructured, iterated, read through a
 * dynamic key, or a file that calls `eval`. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  objectKeyName,
  propertyName,
  unwrapTypeSyntax,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unusedProperty';
type RuleOptions = [];

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unused-properties.md';

const TS_WRAPPERS = new Set<string>([
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSNonNullExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
]);

interface Candidate {
  declarator: TSESTree.VariableDeclarator;
  id: TSESTree.Identifier;
  object: TSESTree.ObjectExpression;
}

/**
 * The property names the variable is read through, or `null` when the
 * object escapes (any use that is not `variable.name`) or is read through a
 * key that is not a static string.
 */
/** The parent of a node that is not the Program. */
function up(node: TSESTree.Node): TSESTree.Node {
  return node.parent as TSESTree.Node;
}

function namesRead(
  variable: TSESLint.Scope.Variable,
  id: TSESTree.Identifier,
): Set<string> | null {
  const names = new Set<string>();
  for (const reference of variable.references) {
    if (reference.identifier === id) continue;
    let node: TSESTree.Node = reference.identifier;
    while (TS_WRAPPERS.has(up(node).type)) node = up(node);
    const member = up(node);
    if (
      member.type !== AST_NODE_TYPES.MemberExpression ||
      member.object !== node
    )
      return null;
    const name = propertyName(member);
    if (name === null) return null;
    names.add(name);
  }
  return names;
}

export const noUnusedProperties = createRule<RuleOptions, MessageIds>({
  name: 'no-unused-properties',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow properties of a local object literal that the file never reads',
    },
    messages: {
      unusedProperty: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unused property',
        description:
          'Property "{{name}}" of "{{variable}}" is never read in this file',
        severity: 'LOW',
        fix: 'Remove the property, or read it',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let candidates: Candidate[] = [];
    let hasEval = false;

    return {
      before() {
        candidates = [];
        hasEval = false;
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type === AST_NODE_TYPES.Identifier &&
          node.callee.name === 'eval'
        )
          hasEval = true;
      },
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        const declaration = node.parent;
        const object = node.init && unwrapTypeSyntax(node.init);
        if (
          node.id.type !== AST_NODE_TYPES.Identifier ||
          declaration.kind !== 'const' ||
          declaration.parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
          object?.type !== AST_NODE_TYPES.ObjectExpression
        )
          return;
        candidates.push({ declarator: node, id: node.id, object });
      },
      'Program:exit'() {
        if (hasEval) return;
        for (const { declarator, id, object } of candidates) {
          const [variable] =
            context.sourceCode.getDeclaredVariables(declarator);
          // Top-level `const` of a script is global: other scripts may read it.
          // A method's `this`, a spread or an accessor can read any property.
          if (
            variable.scope.upper === null ||
            object.properties.some(
              (property) =>
                property.type === AST_NODE_TYPES.SpreadElement ||
                property.kind !== 'init' ||
                property.value.type === AST_NODE_TYPES.FunctionExpression,
            )
          )
            continue;
          const names = namesRead(variable, id);
          // Never read at all is no-unused-vars' finding, not this rule's.
          if (!names || names.size === 0) continue;
          for (const property of object.properties as TSESTree.Property[]) {
            const name = objectKeyName(property);
            if (name === null || name === '__proto__' || names.has(name))
              continue;
            context.report({
              node: property,
              messageId: 'unusedProperty',
              data: { name, variable: id.name },
            });
          }
        }
      },
    };
  },
});
