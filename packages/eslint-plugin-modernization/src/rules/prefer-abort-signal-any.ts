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
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferAbortSignalAny';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-abort-signal-any.md';

type Fn = TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression;

function isNewController(node: TSESTree.Node | null | undefined): boolean {
  return (
    !!node &&
    node.type === 'NewExpression' &&
    node.callee.type === 'Identifier' &&
    node.callee.name === 'AbortController' &&
    node.arguments.length === 0
  );
}

/** `name.abort()` or `name.abort(<src>.reason)` as the whole callback. */
function forwardsAbort(
  fn: Fn,
  name: string,
  srcText: string,
  getText: (n: TSESTree.Node) => string,
): boolean {
  if (fn.async || fn.generator || fn.params.length > 0) return false;
  let expr: TSESTree.Node;
  if (fn.body.type === 'BlockStatement') {
    if (fn.body.body.length !== 1) return false;
    const only = fn.body.body[0];
    if (only.type !== 'ExpressionStatement') return false;
    expr = only.expression;
  } else {
    expr = fn.body;
  }
  if (
    expr.type !== 'CallExpression' ||
    expr.optional ||
    expr.callee.type !== 'MemberExpression' ||
    expr.callee.object.type !== 'Identifier' ||
    expr.callee.object.name !== name ||
    propertyName(expr.callee) !== 'abort'
  )
    return false;
  if (expr.arguments.length === 0) return true;
  if (expr.arguments.length !== 1) return false;
  const arg = expr.arguments[0];
  return (
    arg.type === 'MemberExpression' &&
    propertyName(arg) === 'reason' &&
    getText(arg.object) === srcText
  );
}

/** Options absent, or an object literal holding only `once`. */
function plainOptions(args: TSESTree.CallExpressionArgument[]): boolean {
  if (args.length === 2) return true;
  if (args.length !== 3) return false;
  const o = args[2];
  return (
    o.type === 'ObjectExpression' &&
    o.properties.every(
      (p) => p.type === 'Property' && objectKeyName(p) === 'once',
    )
  );
}

export const preferAbortSignalAny = createRule<RuleOptions, MessageIds>({
  name: 'prefer-abort-signal-any',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer `AbortSignal.any([...])` over forwarding several signals into one `AbortController`',
    },
    messages: {
      preferAbortSignalAny: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'signals combined by hand',
        description:
          'An `AbortController` aborted from the `abort` listeners of two or more signals is what `AbortSignal.any([...])` does, without the listener leak',
        severity: 'LOW',
        fix: 'Use `AbortSignal.any([a, b])` instead of the controller and its forwarding listeners',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function check(statements: TSESTree.Node[]) {
      const sc = context.sourceCode;
      const getText = (n: TSESTree.Node) => sc.getText(n);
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

        const handlers: Fn[] = [];
        const sources = new Set<string>();
        for (const s of statements.slice(index + 1)) {
          if (s.type !== 'ExpressionStatement') continue;
          const e = s.expression;
          if (
            e.type !== 'CallExpression' ||
            e.optional ||
            e.callee.type !== 'MemberExpression' ||
            propertyName(e.callee) !== 'addEventListener' ||
            !plainOptions(e.arguments)
          )
            continue;
          const [type, cb] = e.arguments;
          if (type.type !== 'Literal' || type.value !== 'abort') continue;
          if (
            cb.type !== 'ArrowFunctionExpression' &&
            cb.type !== 'FunctionExpression'
          )
            continue;
          const src = getText(e.callee.object);
          if (!forwardsAbort(cb, name, src, getText)) continue;
          handlers.push(cb);
          sources.add(src);
        }
        if (sources.size < 2) return;

        // Anything else done with the controller means it is not just a combiner.
        const variable = sc.getDeclaredVariables(decl)[0];
        for (const ref of variable.references) {
          if (ref.init) continue;
          const id = ref.identifier;
          if (
            handlers.some(
              (h) => id.range[0] >= h.range[0] && id.range[1] <= h.range[1],
            )
          )
            continue;
          const parent = id.parent;
          const isSignal =
            parent.type === 'MemberExpression' &&
            parent.object === id &&
            propertyName(parent) === 'signal';
          if (!isSignal) return;
        }

        context.report({ node: stmt, messageId: 'preferAbortSignalAny' });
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
