/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferAbortSignalTimeout';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-abort-signal-timeout.md';

type Fn = TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression;

/** `new AbortController()` with no arguments. */
function isNewController(node: TSESTree.Node | null | undefined): boolean {
  return (
    !!node &&
    node.type === 'NewExpression' &&
    node.callee.type === 'Identifier' &&
    node.callee.name === 'AbortController' &&
    node.arguments.length === 0
  );
}

/** The sole statement/expression of a callback, when it is exactly `name.abort()`. */
function isAbortOnlyCallback(fn: Fn, name: string): boolean {
  if (fn.async || fn.generator || fn.params.length > 0) return false;
  let expr: TSESTree.Node | null = null;
  if (fn.body.type === 'BlockStatement') {
    if (fn.body.body.length !== 1) return false;
    const only = fn.body.body[0];
    if (only.type !== 'ExpressionStatement') return false;
    expr = only.expression;
  } else {
    expr = fn.body;
  }
  return (
    expr.type === 'CallExpression' &&
    !expr.optional &&
    expr.arguments.length === 0 &&
    expr.callee.type === 'MemberExpression' &&
    expr.callee.object.type === 'Identifier' &&
    expr.callee.object.name === name &&
    propertyName(expr.callee) === 'abort'
  );
}

export const preferAbortSignalTimeout = createRule<RuleOptions, MessageIds>({
  name: 'prefer-abort-signal-timeout',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer `AbortSignal.timeout(ms)` over an `AbortController` aborted by `setTimeout`',
    },
    messages: {
      preferAbortSignalTimeout: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'AbortController aborted by a timer',
        description:
          'A controller whose only job is to be aborted by `setTimeout` is what `AbortSignal.timeout(ms)` already provides',
        severity: 'LOW',
        fix: 'Replace the controller and the timer with `AbortSignal.timeout(ms)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(statements: TSESTree.Node[]) {
      const sc = context.sourceCode;
      statements.forEach((stmt, index) => {
        if (
          stmt.type !== 'VariableDeclaration' ||
          stmt.declarations.length !== 1
        )
          return;
        const decl = stmt.declarations[0];
        if (decl.id.type !== 'Identifier' || !isNewController(decl.init))
          return;
        const name = decl.id.name;

        const timer = statements.slice(index + 1).find((s) => {
          if (s.type !== 'ExpressionStatement') return false;
          const e = s.expression;
          return (
            e.type === 'CallExpression' &&
            e.callee.type === 'Identifier' &&
            e.callee.name === 'setTimeout' &&
            e.arguments.length === 2 &&
            e.arguments[1].type !== 'SpreadElement' &&
            (e.arguments[0].type === 'ArrowFunctionExpression' ||
              e.arguments[0].type === 'FunctionExpression') &&
            isAbortOnlyCallback(e.arguments[0], name)
          );
        });
        if (!timer) return;
        const call = (timer as TSESTree.ExpressionStatement)
          .expression as TSESTree.CallExpression;
        const cb = call.arguments[0] as Fn;

        // `setTimeout` must be the global one
        const scope = sc.getScope(timer);
        let s: TSESLint.Scope.Scope | null = scope;
        while (s) {
          if (s.set.has('setTimeout')) return;
          s = s.upper;
        }

        // The controller must be used for nothing but its signal and this abort.
        const variable = sc.getDeclaredVariables(decl)[0];
        for (const ref of variable.references) {
          if (ref.init) continue;
          const id = ref.identifier;
          if (id.range[0] >= cb.range[0] && id.range[1] <= cb.range[1])
            continue;
          const parent = id.parent;
          const isSignal =
            parent.type === 'MemberExpression' &&
            parent.object === id &&
            propertyName(parent) === 'signal';
          if (!isSignal) return;
        }

        context.report({ node: timer, messageId: 'preferAbortSignalTimeout' });
      });
    }

    return {
      Program(node: TSESTree.Program) {
        check(node.body);
      },
      BlockStatement(node: TSESTree.BlockStatement) {
        check(node.body);
      },
    };
  },
});
