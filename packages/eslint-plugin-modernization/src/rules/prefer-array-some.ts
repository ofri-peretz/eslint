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
} from '@interlace/eslint-devkit';
import {
  isPureInlineCallback,
  mayBeArray,
  methodCall,
} from '../utils/array-calls';

type MessageIds = 'preferSome';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-some.md';
import { propertyName } from '@interlace/eslint-devkit';

export const preferArraySome = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-some',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `.some()` over `.filter().length`, `.findIndex() !== -1` and `.find() !== undefined` when checking that an element exists.',
    },
    messages: {
      preferSome: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'existence check done with find, filter or findIndex',
        description:
          'Checking `.filter(fn).length`, `.findIndex(fn) !== -1` or `.find(fn) !== undefined` computes more than a yes/no answer needs',
        severity: 'LOW',
        fix: 'Use `.some(fn)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const num = (n: TSESTree.Node): number | null => {
      if (n.type === 'Literal' && typeof n.value === 'number') return n.value;
      if (
        n.type === 'UnaryExpression' &&
        n.operator === '-' &&
        n.argument.type === 'Literal' &&
        typeof n.argument.value === 'number'
      )
        return -n.argument.value;
      return null;
    };
    const isUndef = (n: TSESTree.Node) =>
      (n.type === 'Identifier' && n.name === 'undefined') ||
      (n.type === 'UnaryExpression' && n.operator === 'void');

    /** 'some' when the comparison means "an element matched", 'none' when it means "no element matched". */
    const verdict = (
      op: string,
      constant: number,
      kind: 'length' | 'index' | 'value',
      constantOnRight: boolean,
    ): 'some' | 'none' | null => {
      let o = op;
      if (!constantOnRight)
        o =
          (
            { '<': '>', '>': '<', '<=': '>=', '>=': '<=' } as Record<
              string,
              string
            >
          )[op] ?? op;
      if (kind === 'length') {
        if (constant === 0 && ['>', '!==', '!='].includes(o)) return 'some';
        if (constant === 0 && ['===', '=='].includes(o)) return 'none';
        if (constant === 1 && o === '>=') return 'some';
        if (constant === 1 && o === '<') return 'none';
      } else {
        if (constant === -1 && ['!==', '!=', '>'].includes(o)) return 'some';
        if (constant === -1 && ['===', '=='].includes(o)) return 'none';
        if (constant === 0 && o === '>=') return 'some';
        if (constant === 0 && o === '<') return 'none';
      }
      return null;
    };

    const callOf = (n: TSESTree.Node) => {
      const filterLen =
        n.type === 'MemberExpression' &&
        !n.computed &&
        !n.optional &&
        propertyName(n) === 'length'
          ? methodCall(n.object, ['filter'])
          : null;
      if (filterLen) return { m: filterLen, kind: 'length' as const, wrap: n };
      const idx = methodCall(n, ['findIndex', 'findLastIndex']);
      if (idx) return { m: idx, kind: 'index' as const, wrap: n };
      const val = methodCall(n, ['find', 'findLast']);
      if (val) return { m: val, kind: 'value' as const, wrap: n };
      return null;
    };

    const check = (
      reportNode: TSESTree.Node,
      found: NonNullable<ReturnType<typeof callOf>>,
      result: 'some' | 'none',
    ) => {
      const { m } = found;
      if (m.args.length !== 1 || !mayBeArray(context, m.object)) return;
      // `find` returns the element, which may itself be `undefined`: report, never fix
      const fixable =
        found.kind !== 'value' &&
        isPureInlineCallback(m.args[0]) &&
        !m.member.computed &&
        context.sourceCode.getCommentsInside(reportNode).length === 0;
      context.report({
        node: reportNode,
        messageId: 'preferSome',
        data: { negated: result === 'none' ? '!' : '' },
        fix: fixable
          ? (fixer) =>
              fixer.replaceText(
                reportNode,
                `${result === 'none' ? '!' : ''}${context.sourceCode.getText(m.object)}.some(${context.sourceCode.getText(m.args[0])})`,
              )
          : null,
      });
    };

    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        const sides: [TSESTree.Node, TSESTree.Node, boolean][] = [
          [node.left, node.right, true],
          [node.right, node.left, false],
        ];
        for (const [callSide, other, constantOnRight] of sides) {
          const found = callOf(callSide);
          if (!found) continue;
          if (found.kind === 'value') {
            if (!isUndef(other)) continue;
            if (['!==', '!='].includes(node.operator))
              return check(node, found, 'some');
            if (['===', '=='].includes(node.operator))
              return check(node, found, 'none');
            continue;
          }
          const c = num(other);
          if (c === null) continue;
          const v = verdict(node.operator, c, found.kind, constantOnRight);
          if (v) return check(node, found, v);
        }
      },
      // if (xs.filter(f).length) / !xs.filter(f).length / xs.filter(f).length ? a : b
      MemberExpression(node: TSESTree.MemberExpression) {
        const found = callOf(node);
        if (found?.kind !== 'length') return;
        const p = node.parent;
        if (
          ((p.type === 'IfStatement' ||
            p.type === 'WhileStatement' ||
            p.type === 'ConditionalExpression' ||
            p.type === 'DoWhileStatement') &&
            p.test === node) ||
          (p.type === 'ForStatement' && p.test === node)
        )
          return check(node, found, 'some');
        if (p.type === 'UnaryExpression' && p.operator === '!') {
          const g = p.parent;
          if (g.type === 'UnaryExpression' && g.operator === '!') return;
          return check(p, found, 'none');
        }
      },
    };
  },
});
