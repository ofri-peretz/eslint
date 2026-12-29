/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unused-function-argument
 * A parameter the function never reads, in any position. `_name` marks it
 * intentional; setters, `this`, TS parameter properties and functions that
 * read `arguments` are exempt.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unusedArgument';
type RuleOptions = [];
type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

function isParameterProperty(name: TSESTree.Node): boolean {
  const parent = name.parent as TSESTree.Node;
  return (
    parent.type === AST_NODE_TYPES.TSParameterProperty ||
    (parent.type === AST_NODE_TYPES.AssignmentPattern &&
      parent.parent.type === AST_NODE_TYPES.TSParameterProperty)
  );
}

export const noUnusedFunctionArgument = createRule<RuleOptions, MessageIds>({
  name: 'no-unused-function-argument',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unused-function-argument.md',
      description: 'Disallow function parameters that are never read',
    },
    messages: {
      unusedArgument: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unused parameter',
        description: 'The parameter `{{name}}` is never read',
        severity: 'LOW',
        fix: 'Remove it, or rename it to `_{{name}}` to keep the signature',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unused-function-argument.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(node: FunctionNode): void {
      const { parent } = node;
      if (parent.type === AST_NODE_TYPES.Property && parent.kind === 'set')
        return;
      if (
        parent.type === AST_NODE_TYPES.MethodDefinition &&
        parent.kind === 'set'
      )
        return;
      const scope = context.sourceCode.getScope(node);
      const args = scope.set.get('arguments');
      if (args && args.identifiers.length === 0 && args.references.length > 0)
        return;

      for (const variable of context.sourceCode.getDeclaredVariables(node)) {
        const [def] = variable.defs;
        if (def.type !== 'Parameter') continue;
        const name = def.name as TSESTree.Identifier;
        if (
          variable.name.startsWith('_') ||
          variable.name === 'this' ||
          isParameterProperty(name)
        )
          continue;
        // A default value is a write, not a read. `eslintUsed` covers JSX.
        const used =
          variable.references.some((reference) => reference.isRead()) ||
          (variable as { eslintUsed?: boolean }).eslintUsed;
        if (!used)
          context.report({
            node: name,
            messageId: 'unusedArgument',
            data: { name: variable.name },
          });
      }
    }

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
