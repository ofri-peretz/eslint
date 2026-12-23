/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-join-separator
 * `arr.join()` with no argument joins with a comma, not with nothing. Code that
 * meant to concatenate (`chars.join()`) silently produces `"a,b,c"`. Reported:
 * `x.join()` with no arguments, and `Array.prototype.join.call(x)` /
 * `[].join.call(x)` with no separator. A receiver the source proves is not an
 * array (`{}`, a literal, `new Set()`) is skipped. So are two uses where the
 * comma is meant: `s.split(',').map((t) => t.trim()).join()`, and a result that
 * is only the subject of a regex literal with `\b`. The fix writes the default
 * out, `.join(',')`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import { knownNotArray } from '../../lib/array-receiver';

type MessageIds = 'missingSeparator';
type RuleOptions = [];

/** `\b` in a pattern, not an escaped backslash followed by `b`. */
const WORD_BOUNDARY = /(?<!\\)(?:\\\\)*\\b/;

/** `/\bword\b/.test(value)`: the comma separates the words the pattern looks for. */
function isWordBoundarySubject(value: TSESTree.Node): boolean {
  const call = value.parent!;
  if (
    call.type !== AST_NODE_TYPES.CallExpression ||
    call.arguments[0] !== value ||
    call.callee.type !== AST_NODE_TYPES.MemberExpression
  )
    return false;
  const { object } = call.callee;
  return (
    // @vocabulary ECMAScript `RegExp.prototype` methods
    ['test', 'exec'].includes(propertyName(call.callee) ?? '') &&
    object.type === AST_NODE_TYPES.Literal &&
    'regex' in object &&
    WORD_BOUNDARY.test(object.regex.pattern)
  );
}

/** `s.split(',').map((t) => t.trim())`: the default comma goes back where it was. */
function isTrimmedCommaSplit(node: TSESTree.Node): boolean {
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(node.callee) !== 'map' ||
    node.arguments.length !== 1
  )
    return false;
  const split = node.callee.object;
  const trim = node.arguments[0]!;
  if (
    split.type !== AST_NODE_TYPES.CallExpression ||
    split.callee.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(split.callee) !== 'split' ||
    split.arguments.length !== 1 ||
    split.arguments[0]!.type !== AST_NODE_TYPES.Literal ||
    split.arguments[0]!.value !== ',' ||
    trim.type !== AST_NODE_TYPES.ArrowFunctionExpression ||
    trim.body.type !== AST_NODE_TYPES.CallExpression ||
    trim.body.callee.type !== AST_NODE_TYPES.MemberExpression
  )
    return false;
  const { object } = trim.body.callee;
  const param = trim.params[0];
  return (
    propertyName(trim.body.callee) === 'trim' &&
    param?.type === AST_NODE_TYPES.Identifier &&
    object.type === AST_NODE_TYPES.Identifier &&
    object.name === param.name
  );
}

export const requireJoinSeparator = createRule<RuleOptions, MessageIds>({
  name: 'require-join-separator',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-join-separator.md',
      description:
        'Require the separator argument of `Array#join()`, so the default comma is a visible choice',
    },
    messages: {
      missingSeparator: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'join() without separator',
        description:
          '`.join()` with no argument joins with a comma, not with an empty string',
        severity: 'LOW',
        fix: "Pass the separator: `.join(',')` to keep the comma, `.join('')` to concatenate",
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-join-separator.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `Array.prototype.join` or `[].join`. */
    function isArrayJoin(n: TSESTree.Node): boolean {
      if (
        n.type !== AST_NODE_TYPES.MemberExpression ||
        propertyName(n) !== 'join'
      )
        return false;
      const o = n.object;
      if (o.type === AST_NODE_TYPES.ArrayExpression)
        return o.elements.length === 0;
      return (
        o.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(o) === 'prototype' &&
        o.object.type === AST_NODE_TYPES.Identifier &&
        o.object.name === 'Array'
      );
    }

    /** The joined text is only ever matched against a `\b` pattern. */
    function onlyMatchesWords(node: TSESTree.CallExpression): boolean {
      const parent = node.parent;
      if (parent.type !== AST_NODE_TYPES.VariableDeclarator)
        return isWordBoundarySubject(node);
      const reads = context.sourceCode
        .getDeclaredVariables(parent)[0]!
        .references.filter((r) => !r.init);
      return (
        parent.id.type === AST_NODE_TYPES.Identifier &&
        parent.parent.parent.type !== AST_NODE_TYPES.ExportNamedDeclaration &&
        reads.length > 0 &&
        reads.every((r) => isWordBoundarySubject(r.identifier))
      );
    }

    function report(node: TSESTree.CallExpression, at: TSESTree.Node): void {
      const closing = context.sourceCode.getLastToken(node)!;
      const text = node.arguments.length > 0 ? ", ','" : "','";
      context.report({
        node: at,
        messageId: 'missingSeparator',
        fix: (fixer) => fixer.insertTextBefore(closing, text),
      });
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (node.optional || callee.type !== AST_NODE_TYPES.MemberExpression)
          return;
        const method = propertyName(callee);
        if (
          method === 'join' &&
          node.arguments.length === 0 &&
          !knownNotArray(callee.object, context.sourceCode) &&
          !isTrimmedCommaSplit(callee.object) &&
          !onlyMatchesWords(node)
        )
          return report(node, callee.property);
        if (
          method === 'call' &&
          node.arguments.length === 1 &&
          node.arguments[0]!.type !== AST_NODE_TYPES.SpreadElement &&
          isArrayJoin(callee.object)
        )
          report(node, callee);
      },
    };
  },
});
