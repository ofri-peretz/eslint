/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/**
 * ESLint Rule: no-global-object-property-assignment.
 * `globalThis.x = …` creates state every module shares. Test files are exempt:
 * stubbing a global is what a test setup does.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  isTestFilePath,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'globalAssignment';
type RuleOptions = [];
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-global-object-property-assignment.md';
const GLOBAL_OBJECTS = new Set(['global', 'globalThis', 'self', 'window']);

export const noGlobalObjectPropertyAssignment = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-global-object-property-assignment',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description: 'Disallow assigning a property of the global object',
    },
    messages: {
      globalAssignment: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Global object mutation',
        description:
          '`{{object}}.{{property}}` writes state that every module in the process shares',
        severity: 'MEDIUM',
        fix: 'Export the value from a module and import it where it is needed',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node): void => {
      const target = unwrapTypeSyntax(node);
      switch (target.type) {
        case AST_NODE_TYPES.ObjectPattern:
          for (const property of target.properties) {
            check(
              property.type === AST_NODE_TYPES.RestElement
                ? property.argument
                : property.value,
            );
          }
          return;
        case AST_NODE_TYPES.ArrayPattern:
          for (const element of target.elements) if (element) check(element);
          return;
        case AST_NODE_TYPES.RestElement:
          check(target.argument);
          return;
        case AST_NODE_TYPES.AssignmentPattern:
          check(target.left);
          return;
        case AST_NODE_TYPES.MemberExpression: {
          const object = unwrapTypeSyntax(target.object);
          const property = propertyName(target);
          if (
            property !== null &&
            object.type === AST_NODE_TYPES.Identifier &&
            GLOBAL_OBJECTS.has(object.name) &&
            isGlobalReference(object, context.sourceCode) &&
            !isTestFilePath(context.filename)
          ) {
            context.report({
              node: target,
              messageId: 'globalAssignment',
              data: { object: object.name, property },
            });
          }
        }
      }
    };
    return {
      AssignmentExpression: (node: TSESTree.AssignmentExpression) =>
        check(node.left),
      UpdateExpression: (node: TSESTree.UpdateExpression) =>
        check(node.argument),
      ForInStatement: (node: TSESTree.ForInStatement) => check(node.left),
      ForOfStatement: (node: TSESTree.ForOfStatement) => check(node.left),
    };
  },
});
