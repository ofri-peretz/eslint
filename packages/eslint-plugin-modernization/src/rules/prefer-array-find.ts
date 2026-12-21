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

type MessageIds = 'preferFind';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-find.md';

const SIDE_EFFECT_TYPES = new Set([
  'CallExpression',
  'NewExpression',
  'TaggedTemplateExpression',
  'AssignmentExpression',
  'UpdateExpression',
  'AwaitExpression',
  'YieldExpression',
  'ImportExpression',
]);

/** True when the subtree could do something observable that `.find` (which stops early) would skip. */
function hasSideEffects(node: TSESTree.Node): boolean {
  if (SIDE_EFFECT_TYPES.has(node.type)) return true;
  if (node.type === 'UnaryExpression' && node.operator === 'delete')
    return true;
  for (const key of Object.keys(node)) {
    if (key === 'parent') continue;
    const v = (node as unknown as Record<string, unknown>)[key];
    for (const k of Array.isArray(v) ? v : [v]) {
      const type = (k as { type?: unknown } | null | undefined)?.type;
      if (typeof type === 'string' && hasSideEffects(k as TSESTree.Node))
        return true;
    }
  }
  return false;
}

function isPureInlineCallback(arg: TSESTree.Node): boolean {
  if (
    arg.type !== 'ArrowFunctionExpression' &&
    arg.type !== 'FunctionExpression'
  )
    return false;
  if (arg.async || arg.generator) return false;
  return !hasSideEffects(arg.body);
}

interface FilterCall {
  call: TSESTree.CallExpression;
  member: TSESTree.MemberExpression;
}

/** `x.filter(fn)` with exactly one non-spread argument. */
function asFilterCall(node: TSESTree.Node): FilterCall | null {
  if (
    node.type !== 'CallExpression' ||
    node.optional ||
    node.arguments.length !== 1 ||
    node.arguments[0].type === 'SpreadElement' ||
    node.callee.type !== 'MemberExpression' ||
    node.callee.optional ||
    propertyName(node.callee) !== 'filter'
  )
    return null;
  return { call: node, member: node.callee };
}

export const preferArrayFind = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-find',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `.find(…)` over taking the first element of `.filter(…)`',
    },
    messages: {
      preferFind: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'first element of .filter()',
        description:
          '`.filter(fn)` builds a whole array and runs `fn` on every element only to keep the first match, which `.find(fn)` returns directly and stops at',
        severity: 'LOW',
        fix: 'Use `.find(fn)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `.filter` -> `.find`; a computed `['filter']` keeps its quote style. */
    function renameToFind(fixer: TSESLint.RuleFixer, filter: FilterCall) {
      const prop = filter.member.property;
      const quote = filter.member.computed
        ? context.sourceCode.getText(prop)[0]
        : '';
      return fixer.replaceText(prop, `${quote}find${quote}`);
    }

    function check(
      outer: TSESTree.Node,
      filter: FilterCall,
      fixable: boolean,
      edit: (fixer: TSESLint.RuleFixer) => TSESLint.RuleFix[] | null,
    ) {
      context.report({
        node: outer,
        messageId: 'preferFind',
        fix:
          fixable && isPureInlineCallback(filter.call.arguments[0])
            ? edit
            : null,
      });
    }

    /** `.filter(fn)<tail>` -> `.find(fn)`: rename and delete the tail. */
    function tailFix(outer: TSESTree.Node, filter: FilterCall) {
      return (fixer: TSESLint.RuleFixer): TSESLint.RuleFix[] | null => {
        const tailStart = filter.call.range[1];
        if (
          context.sourceCode
            .getCommentsInside(outer)
            .some((c) => c.range[0] >= tailStart)
        )
          return null;
        return [
          renameToFind(fixer, filter),
          fixer.removeRange([tailStart, outer.range[1]]),
        ];
      };
    }

    return {
      // .filter(fn)[0]
      MemberExpression(node: TSESTree.MemberExpression) {
        if (
          !node.computed ||
          node.optional ||
          node.property.type !== 'Literal' ||
          node.property.value !== 0
        )
          return;
        const filter = asFilterCall(node.object);
        if (!filter) return;
        const p = node.parent;
        // a write target, `delete` operand or update operand is not a read of the element
        if (
          (p.type === 'AssignmentExpression' && p.left === node) ||
          p.type === 'UpdateExpression' ||
          (p.type === 'UnaryExpression' && p.operator === 'delete') ||
          ((p.type === 'ForInStatement' || p.type === 'ForOfStatement') &&
            p.left === node)
        )
          return;
        check(node, filter, true, tailFix(node, filter));
      },

      // .filter(fn).shift()  /  .filter(fn).at(0)
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.optional ||
          node.callee.type !== 'MemberExpression' ||
          node.callee.optional
        )
          return;
        const name = propertyName(node.callee);
        const ok =
          (name === 'shift' && node.arguments.length === 0) ||
          (name === 'at' &&
            node.arguments.length === 1 &&
            node.arguments[0].type === 'Literal' &&
            node.arguments[0].value === 0);
        if (!ok) return;
        const filter = asFilterCall(node.callee.object);
        if (!filter) return;
        check(node, filter, true, tailFix(node, filter));
      },

      // const [x] = arr.filter(fn)
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        const id = node.id;
        if (
          id.type !== 'ArrayPattern' ||
          id.elements.length !== 1 ||
          !node.init
        )
          return;
        const el = id.elements[0];
        if (!el || el.type === 'RestElement') return;
        const filter = asFilterCall(node.init);
        if (!filter) return;
        // a destructuring default has no operator that keeps its semantics
        const fixable = el.type !== 'AssignmentPattern' && !id.typeAnnotation;
        check(node, filter, fixable, (fixer) => {
          if (context.sourceCode.getCommentsInside(id).length > 0) return null;
          return [
            fixer.replaceText(id, context.sourceCode.getText(el)),
            renameToFind(fixer, filter),
          ];
        });
      },
    };
  },
});
