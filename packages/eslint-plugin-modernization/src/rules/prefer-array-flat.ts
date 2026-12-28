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
  inlineFunction,
  mayBeArray,
  methodCall,
  returnedExpression,
} from '../utils/array-calls';

type MessageIds = 'preferFlat';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-array-flat.md';

export const preferArrayFlat = createRule<RuleOptions, MessageIds>({
  name: 'prefer-array-flat',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description: 'Prefer `.flat()` over flattening one level by hand.',
    },
    messages: {
      preferFlat: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'manual one-level flatten',
        description:
          '`.flatMap(x => x)`, `.reduce((a, b) => a.concat(b), [])` and `[].concat(...xs)` spell out what `.flat()` does',
        severity: 'LOW',
        fix: 'Use `.flat()`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isIdentity = (node: TSESTree.Node | undefined): boolean => {
      const fn = inlineFunction(node);
      const [param] = fn?.params ?? [];
      if (!fn || param?.type !== 'Identifier') return false;
      const ret = returnedExpression(fn);
      return ret?.type === 'Identifier' && ret.name === param.name;
    };

    /** `(a, b) => a.concat(b)` */
    const isConcatReducer = (node: TSESTree.Node | undefined): boolean => {
      const fn = inlineFunction(node);
      if (
        !fn ||
        fn.params.length !== 2 ||
        fn.params.some((p) => p.type !== 'Identifier')
      )
        return false;
      const [acc, item] = fn.params as TSESTree.Identifier[];
      const concat = methodCall(returnedExpression(fn), ['concat']);
      const [arg] = concat?.args ?? [];
      return (
        concat !== null &&
        concat.object.type === 'Identifier' &&
        concat.object.name === acc.name &&
        concat.args.length === 1 &&
        arg.type === 'Identifier' &&
        arg.name === item.name
      );
    };

    const isInertThisArg = (node: TSESTree.Node | undefined): boolean =>
      node === undefined ||
      node.type === 'Identifier' ||
      node.type === 'ThisExpression' ||
      node.type === 'Literal';

    const isEmptyArray = (node: TSESTree.Node | undefined): boolean =>
      node?.type === 'ArrayExpression' && node.elements.length === 0;

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const m = methodCall(node, ['flatMap', 'reduce', 'concat', 'apply']);
        if (!m) return;
        const fix: TSESLint.ReportFixFunction | null =
          m.member.computed ||
          context.sourceCode.getCommentsInside(node).length > 0
            ? null
            : (fixer) =>
                fixer.replaceTextRange(
                  [m.member.property.range[0], node.range[1]],
                  'flat()',
                );
        const report = (f: TSESLint.ReportFixFunction | null) =>
          context.report({ node, messageId: 'preferFlat', fix: f });

        if (
          m.name === 'flatMap' &&
          m.args.length >= 1 &&
          m.args.length <= 2 &&
          isIdentity(m.args[0]) &&
          mayBeArray(context, m.object)
        )
          // dropping an extra parameter or a `thisArg` must not drop any behaviour
          return report(
            inlineFunction(m.args[0])!.params.every(
              (p) => p.type === 'Identifier',
            ) && isInertThisArg(m.args[1])
              ? fix
              : null,
          );
        if (
          m.name === 'reduce' &&
          m.args.length === 2 &&
          isConcatReducer(m.args[0]) &&
          isEmptyArray(m.args[1]) &&
          mayBeArray(context, m.object)
        )
          return report(fix);
        // [].concat(...xs)
        if (
          m.name === 'concat' &&
          isEmptyArray(m.object) &&
          m.args.length === 1 &&
          m.args[0].type === 'SpreadElement' &&
          mayBeArray(context, m.args[0].argument)
        )
          return report(null);
        // [].concat.apply([], xs)
        if (
          m.name === 'apply' &&
          m.args.length === 2 &&
          isEmptyArray(m.args[0]) &&
          m.object.type === 'MemberExpression' &&
          !m.object.computed &&
          isEmptyArray(m.object.object) &&
          mayBeArray(context, m.args[1])
        ) {
          const target = methodCall(
            { ...node, callee: { ...m.object } } as TSESTree.Node,
            ['concat'],
          );
          if (target) return report(null);
        }
      },
    };
  },
});
