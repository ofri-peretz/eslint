/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-mismatched-loop-counter
 * `for (i = 0; i < n; j++)` tests `i` and steps `j`: `i` never changes, so the
 * loop runs forever (or never ends early), the classic copy-paste slip when two
 * loops share a shape.
 *
 * A `++`/`--` that is the value of an update assignment counts too:
 * `j = i++` (walking a ring of vertices) and `i = ++j` both step two names.
 *
 * Reported: a `for` with a test and an update where the update changes names,
 * none of which the test mentions, and the body does not change a tested name either. A name is the variable (`i`), the object a
 * member chain starts at (`x` in `x.y.z`), or `this.p`. Calls count on both
 * sides by what they touch: `x.update()` changes `x`; a bare `update()` changes
 * nothing known. Not reported: no test, no update, an update that touches at
 * least one tested name, or a test that names nothing.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'mismatchedLoopCounter';
type RuleOptions = [];

/** `x` for `x.a.b`, `this.a` for `this.a.b`; undefined for a call-rooted chain. */
function memberKey(
  node: TSESTree.MemberExpression,
  inner: (n: TSESTree.Node) => void,
): string | undefined {
  let cur: TSESTree.Node = node;
  let first: TSESTree.MemberExpression = node;
  while (cur.type === AST_NODE_TYPES.MemberExpression) {
    if (cur.computed) inner(cur.property);
    first = cur;
    cur = cur.object;
  }
  if (cur.type === AST_NODE_TYPES.Identifier) return cur.name;
  if (cur.type === AST_NODE_TYPES.ThisExpression) {
    const name = propertyName(first);
    return name === null ? 'this' : `this.${name}`;
  }
  inner(cur);
  return undefined;
}

function collectTested(
  node: TSESTree.Node,
  keys: TSESLint.SourceCode['visitorKeys'],
  out: Set<string>,
): void {
  if (node.type === AST_NODE_TYPES.Identifier) {
    out.add(node.name);
    return;
  }
  if (node.type === AST_NODE_TYPES.MemberExpression) {
    const key = memberKey(node, (n) => collectTested(n, keys, out));
    if (key !== undefined) out.add(key);
    return;
  }
  for (const k of keys[node.type] ?? []) {
    const child = (node as unknown as Record<string, unknown>)[k];
    for (const c of Array.isArray(child) ? child : [child])
      if (c && typeof (c as TSESTree.Node).type === 'string')
        collectTested(c as TSESTree.Node, keys, out);
  }
}

function collectTarget(node: TSESTree.Node | null, out: Set<string>): void {
  if (!node) return;
  switch (node.type) {
    case AST_NODE_TYPES.Identifier:
      out.add(node.name);
      break;
    case AST_NODE_TYPES.MemberExpression: {
      const key = memberKey(node, () => undefined);
      if (key !== undefined) out.add(key);
      break;
    }
    case AST_NODE_TYPES.ObjectPattern:
      for (const p of node.properties)
        collectTarget(p.type === AST_NODE_TYPES.Property ? p.value : p, out);
      break;
    case AST_NODE_TYPES.ArrayPattern:
      for (const e of node.elements) collectTarget(e, out);
      break;
    case AST_NODE_TYPES.RestElement:
      collectTarget(node.argument, out);
      break;
    case AST_NODE_TYPES.AssignmentPattern:
      collectTarget(node.left, out);
      break;
  }
}

function collectBodyUpdates(
  node: TSESTree.Node,
  keys: TSESLint.SourceCode['visitorKeys'],
  out: Set<string>,
): void {
  collectUpdated(node, out);
  for (const k of keys[node.type] ?? []) {
    const child = (node as unknown as Record<string, unknown>)[k];
    for (const c of Array.isArray(child) ? child : [child])
      if (c && typeof (c as TSESTree.Node).type === 'string')
        collectBodyUpdates(c as TSESTree.Node, keys, out);
  }
}

function collectUpdated(node: TSESTree.Node, out: Set<string>): void {
  switch (node.type) {
    case AST_NODE_TYPES.SequenceExpression:
      for (const e of node.expressions) collectUpdated(e, out);
      break;
    case AST_NODE_TYPES.UpdateExpression:
      collectTarget(node.argument, out);
      break;
    case AST_NODE_TYPES.AssignmentExpression:
      collectTarget(node.left, out);
      // `j = i++` steps `i` as well as writing `j`.
      if (node.right.type === AST_NODE_TYPES.UpdateExpression)
        collectTarget(node.right.argument, out);
      break;
    case AST_NODE_TYPES.CallExpression:
      if (node.callee.type === AST_NODE_TYPES.MemberExpression)
        collectTarget(node.callee, out);
      break;
  }
}

export const noMismatchedLoopCounter = createRule<RuleOptions, MessageIds>({
  name: 'no-mismatched-loop-counter',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-mismatched-loop-counter.md',
      description:
        'Disallow a `for` loop whose update clause changes a variable its test never checks',
    },
    messages: {
      mismatchedLoopCounter: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Loop counter mismatch',
        description:
          "This loop's test checks `{{tested}}` but its update changes `{{updated}}`",
        severity: 'HIGH',
        fix: 'Update the variable the test checks, or test the one being updated',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-mismatched-loop-counter.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ForStatement(node: TSESTree.ForStatement) {
        if (!node.test || !node.update) return;
        const tested = new Set<string>();
        collectTested(node.test, context.sourceCode.visitorKeys, tested);
        const updated = new Set<string>();
        collectUpdated(node.update, updated);
        if (tested.size === 0 || updated.size === 0) return;
        for (const name of updated) if (tested.has(name)) return;
        // The loop steps its counter in the body instead (`i += 2`).
        const bodyUpdated = new Set<string>();
        collectBodyUpdates(
          node.body,
          context.sourceCode.visitorKeys,
          bodyUpdated,
        );
        for (const name of bodyUpdated) if (tested.has(name)) return;
        context.report({
          node: node.update,
          messageId: 'mismatchedLoopCounter',
          data: {
            tested: [...tested].join(', '),
            updated: [...updated].join(', '),
          },
        });
      },
    };
  },
});
