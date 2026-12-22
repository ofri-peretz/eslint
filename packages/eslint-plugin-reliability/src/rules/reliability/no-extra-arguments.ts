/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-extra-arguments
 * A call that passes more arguments than a local function declares drops the
 * extra ones, usually after the signature changed or the call was pasted from
 * another function. Reported: a call to a function declared in the same file
 * (a function declaration, or a `const` function / arrow) with more arguments
 * than parameters. Not reported: functions that read `arguments`, have a rest
 * parameter, are reassigned, or are empty with no parameters (a stub such as
 * `const DEBUG = () => {}`), and calls that spread arguments.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'extraArguments';
type RuleOptions = [];

type Fn =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

export const noExtraArguments = createRule<RuleOptions, MessageIds>({
  name: 'no-extra-arguments',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-extra-arguments.md',
      description:
        'Disallow passing more arguments to a local function than it declares',
    },
    messages: {
      extraArguments: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Extra arguments',
        description:
          '`{{name}}` declares {{expected}} parameter(s) but is called with {{actual}}; the extra arguments are ignored',
        severity: 'MEDIUM',
        fix: 'Remove the extra arguments, or add the missing parameters to the function',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-extra-arguments.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** Does the function body (not a nested non-arrow function) read `arguments`? */
    function readsArguments(fn: Fn): boolean {
      const scope = context.sourceCode.getScope(fn.body);
      const own = scope.variableScope.set.get('arguments');
      return (
        fn.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
        !!own &&
        own.references.length > 0
      );
    }

    /** `() => {}`: a stub that takes anything, as `sonarjs` also reads it. */
    function isEmptyStub(fn: Fn): boolean {
      return (
        fn.params.length === 0 &&
        fn.body.type === AST_NODE_TYPES.BlockStatement &&
        fn.body.body.length === 0
      );
    }

    /** The function a callee identifier is bound to, once and for good. */
    function functionOf(callee: TSESTree.Identifier): Fn | undefined {
      const variable = variableOf(callee, context.sourceCode);
      if (variable?.defs.length !== 1) return undefined;
      const def = variable.defs[0];
      if (def.type === 'FunctionName')
        return def.node.type === AST_NODE_TYPES.FunctionDeclaration &&
          !variable.references.some((r) => r.isWrite())
          ? def.node
          : undefined; // `declare function` has no body
      if (def.type !== 'Variable') return undefined;
      const declarator = def.node as TSESTree.VariableDeclarator;
      if (
        declarator.id.type !== AST_NODE_TYPES.Identifier ||
        (def.parent as TSESTree.VariableDeclaration).kind !== 'const' ||
        !declarator.init
      )
        return undefined;
      const init = unwrapTypeSyntax(declarator.init);
      return init.type === AST_NODE_TYPES.ArrowFunctionExpression ||
        init.type === AST_NODE_TYPES.FunctionExpression
        ? init
        : undefined;
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.optional ||
          node.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement)
        )
          return;
        const fn = functionOf(node.callee);
        if (
          !fn ||
          fn.params.some((p) => p.type === AST_NODE_TYPES.RestElement) ||
          node.arguments.length <= fn.params.length ||
          isEmptyStub(fn) ||
          readsArguments(fn)
        )
          return;
        context.report({
          node: node.arguments[fn.params.length],
          messageId: 'extraArguments',
          data: {
            name: node.callee.name,
            expected: String(fn.params.length),
            actual: String(node.arguments.length),
          },
        });
      },
    };
  },
});
