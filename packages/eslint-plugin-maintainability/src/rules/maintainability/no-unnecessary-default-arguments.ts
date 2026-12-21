/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-default-arguments
 * `f(1, 'x')` where `function f(a = 1, b = 'x')` passes the defaults again.
 * Only trailing arguments are reported, only for function declarations in the
 * same file, and only when both the default and the argument are literals.
 * Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryArgument';
type RuleOptions = [];

function isSameLiteral(
  argument: TSESTree.Node,
  defaultValue: TSESTree.Node,
): boolean {
  return (
    argument.type === AST_NODE_TYPES.Literal &&
    defaultValue.type === AST_NODE_TYPES.Literal &&
    argument.value === defaultValue.value
  );
}

/** Index of the first argument of the trailing run that repeats its default. */
function firstRedundantIndex(
  args: TSESTree.CallExpressionArgument[],
  params: TSESTree.Parameter[],
): number {
  let first = args.length;
  while (first > 0) {
    const param = params[first - 1];
    if (
      param?.type !== AST_NODE_TYPES.AssignmentPattern ||
      !isSameLiteral(args[first - 1], param.right)
    )
      break;
    first--;
  }
  return first;
}

export const noUnnecessaryDefaultArguments = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-unnecessary-default-arguments',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-default-arguments.md',
      description:
        'Disallow passing trailing arguments that equal the default parameter values',
    },
    messages: {
      unnecessaryArgument: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary default argument',
        description: 'Trailing argument repeats the parameter default',
        severity: 'LOW',
        fix: 'Omit the trailing arguments that match their parameter defaults',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-default-arguments.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (node.callee.type !== AST_NODE_TYPES.Identifier) return;
        if (node.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement))
          return;

        let variable: TSESLint.Scope.Variable | undefined;
        for (
          let scope: TSESLint.Scope.Scope | null =
            context.sourceCode.getScope(node);
          scope && !variable;
          scope = scope.upper
        )
          variable = scope.set.get(node.callee.name);

        if (!variable || variable.defs.length !== 1) return;
        const def = variable.defs[0];
        if (
          def.type !== 'FunctionName' ||
          def.node.type !== AST_NODE_TYPES.FunctionDeclaration ||
          variable.references.some((r) => r.isWrite())
        )
          return;

        const first = firstRedundantIndex(node.arguments, def.node.params);
        if (first < node.arguments.length)
          context.report({
            node: node.arguments[first],
            messageId: 'unnecessaryArgument',
          });
      },
    };
  },
});
