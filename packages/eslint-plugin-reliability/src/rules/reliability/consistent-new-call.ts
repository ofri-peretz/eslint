/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: consistent-new-call
 * The same function called both as `fn()` and as `new fn()` is a bug in one
 * of the two calls: a constructor called without `new` loses `this`, and a
 * plain function called with `new` returns a fresh object instead of its
 * result. The rule resolves the callee to a binding declared in the file (or
 * imported), and reports the first call that disagrees with an earlier one,
 * once per binding. Globals such as `Date` or `Error`, which the language
 * allows either way, have no declaration and are never reported.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'inconsistentCall';
type RuleOptions = [];

type Variable = TSESLint.Scope.Variable;
type Call = TSESTree.CallExpression | TSESTree.NewExpression;

export const consistentNewCall = createRule<RuleOptions, MessageIds>({
  name: 'consistent-new-call',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/consistent-new-call.md',
      description:
        'Disallow calling the same function both with and without `new`',
    },
    messages: {
      inconsistentCall: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Inconsistent new',
        description:
          'This function is called {{used}} `new` here and {{other}} `new` on line {{line}}',
        severity: 'HIGH',
        fix: 'Call it one way: `new` for a constructor, no `new` for a plain function',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/consistent-new-call.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let withNew = new Map<Variable, Call>();
    let withoutNew = new Map<Variable, Call>();
    let reported = new Set<Variable>();

    const resolve = (call: Call): Variable | undefined => {
      if (call.callee.type !== AST_NODE_TYPES.Identifier) return undefined;
      const { name } = call.callee;
      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(call);
        scope;
        scope = scope.upper
      ) {
        const variable = scope.set.get(name);
        if (variable) return variable.defs.length > 0 ? variable : undefined;
      }
      return undefined;
    };

    const check = (
      call: Call,
      own: Map<Variable, Call>,
      other: Map<Variable, Call>,
    ) => {
      const variable = resolve(call);
      if (!variable) return;
      const earlier = other.get(variable);
      if (earlier && !reported.has(variable)) {
        reported.add(variable);
        const isNew = call.type === AST_NODE_TYPES.NewExpression;
        context.report({
          node: call.callee,
          messageId: 'inconsistentCall',
          data: {
            used: isNew ? 'with' : 'without',
            other: isNew ? 'without' : 'with',
            line: earlier.loc.start.line,
          },
        });
      } else {
        own.set(variable, call);
      }
    };

    return {
      before() {
        withNew = new Map();
        withoutNew = new Map();
        reported = new Set();
      },
      NewExpression(node: TSESTree.NewExpression) {
        check(node, withNew, withoutNew);
      },
      CallExpression(node: TSESTree.CallExpression) {
        check(node, withoutNew, withNew);
      },
    };
  },
});
