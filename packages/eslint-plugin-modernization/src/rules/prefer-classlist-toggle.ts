/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  propertyName,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferToggle';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-classlist-toggle.md';

export const preferClasslistToggle = createRule<RuleOptions, MessageIds>({
  name: 'prefer-classlist-toggle',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer `classList.toggle(name, force)` over choosing between `classList.add()` and `classList.remove()` with a condition.',
    },
    messages: {
      preferToggle: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'classList add/remove chosen by a condition',
        description:
          '`if (on) el.classList.add(x); else el.classList.remove(x);` is `el.classList.toggle(x, on)`',
        severity: 'LOW',
        fix: 'Use `el.classList.toggle(name, condition)`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    type Node = TSESTree.Node;
    interface ClassCall {
      list: TSESTree.MemberExpression;
      arg: Node;
      add: boolean;
    }

    const unwrap = (n: Node): Node =>
      n.type === 'ChainExpression' ||
      n.type === 'TSAsExpression' ||
      n.type === 'TSSatisfiesExpression' ||
      n.type === 'TSNonNullExpression' ||
      n.type === 'TSTypeAssertion'
        ? unwrap(n.expression)
        : n;

    const staticText = (n: Node): string | null => {
      if (n.type === 'Literal' && typeof n.value === 'string') return n.value;
      return n.type === 'TemplateLiteral' && n.expressions.length === 0
        ? n.quasis[0].value.cooked
        : null;
    };

    const keyOf = (n: TSESTree.MemberExpression): string | null => {
      // a `#private` name has no static property name: its source text keeps the `#`
      if (!n.computed)
        return propertyName(n) ?? context.sourceCode.getText(n.property);
      return n.property.type === 'Literal'
        ? String(n.property.value)
        : staticText(n.property);
    };

    /** The same value both times: identifiers, `this`, literals and member chains. Never calls. */
    const same = (left: Node, right: Node): boolean => {
      const a = unwrap(left);
      const b = unwrap(right);
      const text = staticText(a);
      if (text !== null) return text === staticText(b);
      if (a.type === 'ThisExpression' || a.type === 'Super')
        return a.type === b.type;
      if (a.type === 'Identifier' || a.type === 'PrivateIdentifier')
        return a.type === b.type && a.name === (b as TSESTree.Identifier).name;
      if (a.type === 'Literal') return b.type === 'Literal' && a.raw === b.raw;
      if (a.type !== 'MemberExpression' || b.type !== 'MemberExpression')
        return false;
      if (!same(a.object, b.object)) return false;
      const key = keyOf(a);
      if (key !== null)
        return (
          key === keyOf(b) &&
          (a.property.type === 'PrivateIdentifier') ===
            (b.property.type === 'PrivateIdentifier')
        );
      return a.computed && b.computed && same(a.property, b.property);
    };

    const classList = (n: Node): TSESTree.MemberExpression | null => {
      const list = unwrap(n);
      return list.type === 'MemberExpression' && keyOf(list) === 'classList'
        ? list
        : null;
    };

    const classCall = (branch: Node | null | undefined): ClassCall | null => {
      let node = branch;
      if (node?.type === 'BlockStatement') {
        const real = node.body.filter((s) => s.type !== 'EmptyStatement');
        if (real.length !== 1) return null;
        node = real[0];
      }
      if (node?.type === 'ExpressionStatement') node = node.expression;
      if (node?.type === 'ChainExpression') node = node.expression;
      if (
        node?.type !== 'CallExpression' ||
        node.optional ||
        node.arguments.length !== 1 ||
        node.arguments[0].type === 'SpreadElement' ||
        node.callee.type !== 'MemberExpression' ||
        node.callee.optional
      )
        return null;
      const name = keyOf(node.callee);
      const list = classList(node.callee.object);
      if (!list || (name !== 'add' && name !== 'remove')) return null;
      return { list, arg: node.arguments[0], add: name === 'add' };
    };

    const isBoolean = (n: Node): boolean =>
      (n.type === 'UnaryExpression' && n.operator === '!') ||
      (n.type === 'BinaryExpression' &&
        [
          '==',
          '!=',
          '===',
          '!==',
          '<',
          '>',
          '<=',
          '>=',
          'in',
          'instanceof',
        ].includes(n.operator)) ||
      (n.type === 'LogicalExpression' &&
        isBoolean(n.left) &&
        isBoolean(n.right));

    const wrapped = (n: Node): string => {
      const text = context.sourceCode.getText(n);
      return [
        'Identifier',
        'CallExpression',
        'MemberExpression',
        'ThisExpression',
        'Literal',
        'UnaryExpression',
      ].includes(n.type)
        ? text
        : `(${text})`;
    };

    /** `element.classList.contains(cls)` for the class being toggled. */
    const isContains = (n: Node, list: Node, cls: Node): boolean =>
      n.type === 'CallExpression' &&
      n.arguments.length === 1 &&
      n.callee.type === 'MemberExpression' &&
      keyOf(n.callee) === 'contains' &&
      same(n.callee.object, list) &&
      same(n.arguments[0], cls);

    /**
     * The `force` argument, or null when the condition only repeats `contains`.
     * `toggle(x, undefined)` flips the class, so a non-boolean is coerced.
     */
    const force = (
      cond: TSESTree.Expression,
      negate: boolean,
      list: Node,
      cls: Node,
    ): string | null => {
      const not =
        cond.type === 'UnaryExpression' && cond.operator === '!'
          ? cond.argument
          : null;
      if (
        negate
          ? isContains(cond, list, cls)
          : not !== null && isContains(not, list, cls)
      )
        return null;
      if (negate) {
        if (not && isBoolean(not)) return context.sourceCode.getText(not);
        return not ? `!!${wrapped(not)}` : `!${wrapped(cond)}`;
      }
      const boolean = isBoolean(cond) || isContains(cond, list, cls);
      if (!boolean) return `!!${wrapped(cond)}`;
      return context.sourceCode.getText(cond);
    };

    const report = (node: Node, replacement: string | null) => {
      const before = context.sourceCode.getTokenBefore(node);
      // a replacement starting with `(` could join the previous line
      const hazard =
        replacement !== null &&
        /^[([]/.test(replacement) &&
        before !== null &&
        before.value !== ';' &&
        before.value !== '{';
      context.report({
        node,
        messageId: 'preferToggle',
        fix:
          replacement === null ||
          hazard ||
          context.sourceCode.getCommentsInside(node).length > 0
            ? null
            : (fixer) => fixer.replaceText(node, replacement),
      });
    };

    const check = (
      node: TSESTree.IfStatement | TSESTree.ConditionalExpression,
      consequent: Node,
      alternate: Node | null | undefined,
    ) => {
      const first = classCall(consequent);
      const second = classCall(alternate);
      if (!first || !second || first.add === second.add) return;
      if (
        !same(first.list.object, second.list.object) ||
        !same(first.arg, second.arg)
      )
        return;
      const list = second.list.optional ? second.list : first.list;
      const condition = force(node.test, !first.add, list, first.arg);
      const args =
        context.sourceCode.getText(first.arg) +
        (condition === null ? '' : `, ${condition}`);
      const call = `${context.sourceCode.getText(list)}.toggle(${args})`;
      // `toggle` returns a boolean where `add`/`remove` return undefined: fix only when discarded
      const statement = node.type === 'IfStatement';
      const discarded = statement || node.parent.type === 'ExpressionStatement';
      report(node, discarded ? `${call}${statement ? ';' : ''}` : null);
    };

    return {
      IfStatement(node: TSESTree.IfStatement) {
        check(node, node.consequent, node.alternate);
      },
      ConditionalExpression(node: TSESTree.ConditionalExpression) {
        check(node, node.consequent, node.alternate);
        // `element.classList[cond ? 'add' : 'remove'](name)`
        const member = node.parent;
        if (
          member.type !== 'MemberExpression' ||
          !member.computed ||
          member.property !== node ||
          member.optional
        )
          return;
        const list = classList(member.object);
        const call = member.parent;
        if (
          !list ||
          call.type !== 'CallExpression' ||
          call.callee !== member ||
          call.optional ||
          call.arguments.length !== 1 ||
          call.arguments[0].type === 'SpreadElement'
        )
          return;
        const a = staticText(node.consequent);
        const b = staticText(node.alternate);
        if (!(
          (a === 'add' && b === 'remove') ||
          (a === 'remove' && b === 'add')
        ))
          return;
        const arg = call.arguments[0];
        const condition = force(node.test, a === 'remove', list, arg);
        const open = context.sourceCode.getTokenAfter(
          member.object,
          (t) => t.value === '[',
        )!;
        const close = context.sourceCode.getTokenAfter(
          node,
          (t) => t.value === ']',
        )!;
        const outer =
          call.parent.type === 'ChainExpression'
            ? call.parent.parent
            : call.parent;
        const fixable =
          outer.type === 'ExpressionStatement' &&
          same(arg, arg) &&
          context.sourceCode.getCommentsInside(member).length === 0;
        context.report({
          node,
          messageId: 'preferToggle',
          fix: !fixable
            ? null
            : (fixer) => {
                const fixes = [
                  fixer.replaceTextRange(
                    [open.range[0], close.range[1]],
                    '.toggle',
                  ),
                ];
                if (condition !== null) {
                  const last = context.sourceCode.getTokenBefore(
                    context.sourceCode.getLastToken(call)!,
                  )!;
                  fixes.push(
                    fixer.insertTextAfter(
                      last,
                      `${last.value === ',' ? '' : ','} ${condition}`,
                    ),
                  );
                }
                return fixes;
              },
        });
      },
    };
  },
});
