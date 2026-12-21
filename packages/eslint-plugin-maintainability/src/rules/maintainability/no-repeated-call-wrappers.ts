/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-repeated-call-wrappers
 * A local function whose every call is wrapped in the same conversion, such as
 * `String(f())`, `Number(f())` or `new Box(f())`. The wrapper belongs in the
 * function's return value.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'repeatedCallWrapper';
type RuleOptions = [];

const CONVERSIONS = new Set(['String', 'Number', 'Boolean', 'BigInt']);

type Wrap = { kind: 'new' | 'call'; name: string };

/** The `String(…)`, `Number(…)` or `new X(…)` that is the only argument of `call`. */
function wrapOf(call: TSESTree.CallExpression): Wrap | undefined {
  const wrapper = call.parent;
  if (
    wrapper.type === AST_NODE_TYPES.NewExpression &&
    wrapper.callee.type === AST_NODE_TYPES.Identifier &&
    wrapper.arguments.length === 1
  )
    return { kind: 'new', name: wrapper.callee.name };
  if (
    wrapper.type === AST_NODE_TYPES.CallExpression &&
    !wrapper.optional &&
    wrapper.callee.type === AST_NODE_TYPES.Identifier &&
    CONVERSIONS.has(wrapper.callee.name) &&
    wrapper.arguments.length === 1
  )
    return { kind: 'call', name: wrapper.callee.name };
  return undefined;
}

/**
 * True when no scope between `scope` and the top declares `name` in source.
 * Builtins such as `String` sit in the global scope with no definitions.
 */
function isGlobalName(scope: TSESLint.Scope.Scope, name: string): boolean {
  for (let s: TSESLint.Scope.Scope | null = scope; s; s = s.upper) {
    const variable = s.set.get(name);
    if (variable && variable.defs.length > 0) return false;
  }
  return true;
}

export const noRepeatedCallWrappers = createRule<RuleOptions, MessageIds>({
  name: 'no-repeated-call-wrappers',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-repeated-call-wrappers.md',
      description:
        'Disallow wrapping every call of a local function in the same conversion',
    },
    messages: {
      repeatedCallWrapper: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Repeated call wrapper',
        description:
          'Every call wraps the result of this function in "{{wrapper}}"',
        severity: 'LOW',
        fix: 'Return the wrapped value from the function and drop the wrappers at the call sites',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-repeated-call-wrappers.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      FunctionDeclaration(node: TSESTree.FunctionDeclaration) {
        if (!node.id || node.async || node.generator) return;
        const { sourceCode } = context;
        // The first declared variable of a function declaration is its name.
        const [variable] = sourceCode.getDeclaredVariables(node);
        const calls = variable.references
          .map((ref) => ref.identifier)
          .filter(
            (id) =>
              id.parent.type === AST_NODE_TYPES.CallExpression &&
              id.parent.callee === id,
          )
          .map((id) => id.parent as TSESTree.CallExpression);
        if (calls.length < 2) return;
        // A call inside the function itself (recursion) is not a plain call site.
        if (
          calls.some(
            (c) => c.range[0] >= node.range[0] && c.range[1] <= node.range[1],
          )
        )
          return;
        const wraps = calls.map(wrapOf);
        const [first] = wraps;
        if (
          !first ||
          wraps.some((w) => w?.kind !== first.kind || w.name !== first.name) ||
          !calls.every((c) => isGlobalName(sourceCode.getScope(c), first.name))
        )
          return;
        context.report({
          node: node.id,
          messageId: 'repeatedCallWrapper',
          data: {
            wrapper: `${first.kind === 'new' ? 'new ' : ''}${first.name}()`,
          },
        });
      },
    };
  },
});
