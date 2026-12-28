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
  getParserServices,
  hasParserServices,
  isAnyType,
  isUnknownType,
  propertyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferAwait';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-await.md';

export const preferAwait = createRule<RuleOptions, MessageIds>({
  name: 'prefer-await',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer `await` over `.then()`, `.catch()` and `.finally()` chains.',
    },
    messages: {
      preferAwait: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Promise chain instead of await',
        description:
          '`.then()`, `.catch()` and `.finally()` chains split control flow across callbacks that `await` with `try`/`catch` keeps in order',
        severity: 'LOW',
        fix: 'Use `await` (and `try`/`catch`/`finally`) in an async function',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const NAMES = new Set(['then', 'catch', 'finally']);

    /** The method a call reaches, also through `x["then"]` or a const holding the name. */
    const nameOf = (member: TSESTree.MemberExpression): string | null => {
      const name = propertyName(member);
      if (
        name !== null ||
        !member.computed ||
        member.property.type !== 'Identifier'
      )
        return name;
      const key = member.property;
      let scope: TSESLint.Scope.Scope | null =
        context.sourceCode.getScope(member);
      while (scope) {
        const variable = scope.set.get(key.name);
        if (variable) {
          const [def] = variable.defs;
          return def?.type === 'Variable' &&
            def.parent?.type === 'VariableDeclaration' &&
            def.parent.kind === 'const' &&
            def.node.init?.type === 'Literal' &&
            typeof def.node.init.value === 'string'
            ? def.node.init.value
            : null;
        }
        scope = scope.upper;
      }
      return null;
    };

    /** A thenable has a `then` that accepts a callback. */
    const provenNotThenable = (node: TSESTree.Node): boolean => {
      if (!hasParserServices(context)) return false;
      const services = getParserServices(context);
      const checker = services.program!.getTypeChecker();
      const tsNode = services.esTreeNodeToTSNodeMap.get(node);
      const type = checker.getTypeAtLocation(tsNode);
      if (isAnyType(type) || isUnknownType(type)) return false;
      return (type.isUnion() ? type.types : [type]).every((part) => {
        const then = checker.getApparentType(part).getProperty('then');
        if (!then) return true;
        const thenType = checker.getTypeOfSymbolAtLocation(then, tsNode);
        if (isAnyType(thenType)) return false;
        return !thenType.getCallSignatures().some((signature) => {
          const [callback] = signature.getParameters();
          if (!callback) return false;
          const parameter = checker.getTypeOfSymbolAtLocation(callback, tsNode);
          if (isAnyType(parameter)) return true;
          const parts = parameter.isUnion() ? parameter.types : [parameter];
          return parts.some((p) => p.getCallSignatures().length > 0);
        });
      });
    };

    /** Is the whole chain this call belongs to discarded with `void`? */
    const voided = (node: TSESTree.Node): boolean => {
      let top = node;
      for (;;) {
        const parent = top.parent!;
        if (
          parent.type === 'ChainExpression' ||
          parent.type === 'TSAsExpression' ||
          parent.type === 'TSSatisfiesExpression' ||
          parent.type === 'TSNonNullExpression'
        )
          top = parent;
        else if (
          parent.type === 'MemberExpression' &&
          parent.object === top &&
          parent.parent.type === 'CallExpression' &&
          parent.parent.callee === parent &&
          NAMES.has(nameOf(parent) ?? '')
        )
          top = parent.parent;
        else
          return (
            parent.type === 'UnaryExpression' && parent.operator === 'void'
          );
      }
    };

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const member = node.callee;
        if (
          member.type !== 'MemberExpression' ||
          !NAMES.has(nameOf(member) ?? '')
        )
          return;
        if (voided(node) || provenNotThenable(member.object)) return;
        context.report({ node: member.property, messageId: 'preferAwait' });
      },
    };
  },
});
