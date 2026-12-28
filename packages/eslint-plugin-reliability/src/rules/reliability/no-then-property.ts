/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-then-property
 * An object, class or module that defines `then`. `await`, `Promise.resolve`
 * and every promise chain treat any value with a `then` method as a promise
 * and call it: `await config` calls `config.then` and waits for a callback
 * that never comes, or resolves to something else. Name it anything else.
 *
 * Reported: an object-literal `then` key, a class `then` member, an exported
 * `then` binding (including `export * as then`), and `Object.defineProperty(x, 'then', ...)`.
 *
 * @vocabulary `then` is the property ECMAScript's promise resolve functions
 * look up — https://tc39.es/ecma262/#sec-promise-resolve-functions
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'thenProperty';
type RuleOptions = [];

// `{ is | not, then, otherwise }` (Joi, yup `when`) and `{ if, then, else }` (JSON
// Schema) are conditions, not thenables: nothing awaits a schema node.
const CONDITION_KEYS = new Set(['is', 'not', 'otherwise', 'if', 'else']);
const isCondition = (object: TSESTree.ObjectExpression) =>
  object.properties.some(
    (p) =>
      p.type === AST_NODE_TYPES.Property &&
      CONDITION_KEYS.has(objectKeyName(p) ?? ''),
  );

export const noThenProperty = createRule<RuleOptions, MessageIds>({
  name: 'no-then-property',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-then-property.md',
      description:
        'Disallow defining a then property, which makes a value look like a promise to await',
    },
    messages: {
      thenProperty: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'then property',
        description:
          'This {{kind}} defines `then`; `await` and promise chains will call it as if it were a promise',
        severity: 'HIGH',
        fix: 'Rename it, for example to `next` or `andThen`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-then-property.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const report = (node: TSESTree.Node, kind: string) =>
      context.report({ node, messageId: 'thenProperty', data: { kind } });

    return {
      Property(node: TSESTree.Property) {
        if (
          node.parent.type === AST_NODE_TYPES.ObjectExpression &&
          objectKeyName(node) === 'then' &&
          !isCondition(node.parent)
        ) {
          report(node.key, 'object');
        }
      },
      'MethodDefinition, PropertyDefinition'(
        node: TSESTree.MethodDefinition | TSESTree.PropertyDefinition,
      ) {
        if (objectKeyName(node) === 'then') report(node.key, 'class');
      },
      ExportNamedDeclaration(node: TSESTree.ExportNamedDeclaration) {
        const decl = node.declaration;
        if (
          (decl?.type === AST_NODE_TYPES.FunctionDeclaration ||
            decl?.type === AST_NODE_TYPES.ClassDeclaration) &&
          decl.id?.name === 'then'
        ) {
          report(decl.id, 'module');
        }
        if (decl?.type === AST_NODE_TYPES.VariableDeclaration) {
          for (const d of decl.declarations) {
            if (
              d.id.type === AST_NODE_TYPES.Identifier &&
              d.id.name === 'then'
            ) {
              report(d.id, 'module');
            }
          }
        }
        for (const spec of node.specifiers) {
          const exported =
            spec.exported.type === AST_NODE_TYPES.Identifier
              ? spec.exported.name
              : spec.exported.value;
          if (exported === 'then') report(spec.exported, 'module');
        }
      },
      ExportAllDeclaration(node: TSESTree.ExportAllDeclaration) {
        // The typings say Identifier, but `export * as 'then'` parses as a Literal.
        const exported = node.exported as
          | TSESTree.Identifier
          | TSESTree.StringLiteral
          | null;
        if (!exported) return;
        const name =
          exported.type === AST_NODE_TYPES.Identifier
            ? exported.name
            : exported.value;
        if (name === 'then') report(exported, 'module');
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'defineProperty' ||
          callee.object.type !== AST_NODE_TYPES.Identifier ||
          (callee.object.name !== 'Object' && callee.object.name !== 'Reflect')
        ) {
          return;
        }
        const key = node.arguments[1];
        if (key && staticString(key) === 'then') report(key, 'object');
      },
    };
  },
});
