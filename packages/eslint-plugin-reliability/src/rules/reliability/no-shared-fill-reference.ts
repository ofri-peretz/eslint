/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-shared-fill-reference
 * `new Array(3).fill({})` puts the same object in every slot, so writing to
 * one slot writes to all of them. Reported: `.fill(x)` where `x` is an object,
 * array or class literal, a `new` expression other than `new RegExp`, or a
 * `const` holding one of those. Receivers typed or built as something other
 * than an array (`Uint8Array`, `new Set()`, a canvas context) are skipped.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'sharedReference';
type RuleOptions = [];

const ARRAY_TYPES = new Set(['Array', 'ReadonlyArray']);

export const noSharedFillReference = createRule<RuleOptions, MessageIds>({
  name: 'no-shared-fill-reference',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-shared-fill-reference.md',
      description:
        'Disallow `Array#fill` with an object, array or instance, which shares one reference across every slot',
    },
    messages: {
      sharedReference: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Shared fill reference',
        description:
          '`fill` puts this same {{kind}} in every slot, so changing one slot changes them all',
        severity: 'HIGH',
        fix: 'Build a fresh value per slot: `Array.from({ length: n }, () => ({}))`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-shared-fill-reference.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let aliases: Map<string, TSESTree.TypeNode> | undefined;
    /** Top-level \`type X = ...\` aliases, read once per file. */
    const aliasOf = (name: string) =>
      (aliases ??= new Map(
        context.sourceCode.ast.body
          .map((n) =>
            n.type === AST_NODE_TYPES.ExportNamedDeclaration
              ? n.declaration
              : n,
          )
          .filter(
            (n): n is TSESTree.TSTypeAliasDeclaration =>
              n?.type === AST_NODE_TYPES.TSTypeAliasDeclaration,
          )
          .map((n) => [n.id.name, n.typeAnnotation]),
      )).get(name);

    /** An array type, or one that may be: \`T[]\`, \`Array<T>\`, \`readonly T[]\`, \`any\`, a union with one. */
    const isArrayType = (t: TSESTree.TypeNode): boolean => {
      if (
        t.type === AST_NODE_TYPES.TSTypeReference &&
        t.typeName.type === AST_NODE_TYPES.Identifier
      ) {
        const alias = ARRAY_TYPES.has(t.typeName.name)
          ? undefined
          : aliasOf(t.typeName.name);
        return alias ? isArrayType(alias) : ARRAY_TYPES.has(t.typeName.name);
      }
      return (
        t.type === AST_NODE_TYPES.TSAnyKeyword ||
        t.type === AST_NODE_TYPES.TSUnknownKeyword ||
        t.type === AST_NODE_TYPES.TSArrayType ||
        t.type === AST_NODE_TYPES.TSTupleType ||
        (t.type === AST_NODE_TYPES.TSUnionType && t.types.some(isArrayType)) ||
        (t.type === AST_NODE_TYPES.TSTypeOperator &&
          !!t.typeAnnotation &&
          isArrayType(t.typeAnnotation))
      );
    };

    /** The kind of reference `node` creates, or undefined for a primitive / unknown. */
    function referenceKind(node: TSESTree.Node): string | undefined {
      const e = unwrapTypeSyntax(node);
      switch (e.type) {
        case AST_NODE_TYPES.ObjectExpression:
          return 'object';
        case AST_NODE_TYPES.ArrayExpression:
          return 'array';
        case AST_NODE_TYPES.ClassExpression:
          return 'class';
        case AST_NODE_TYPES.NewExpression:
          return e.callee.type === AST_NODE_TYPES.Identifier &&
            e.callee.name === 'RegExp' &&
            isGlobalReference(e.callee, context.sourceCode)
            ? undefined
            : 'instance';
        default:
          return undefined;
      }
    }

    /** The declarator of a never-reassigned `const` / `let` binding. */
    function constDeclarator(
      id: TSESTree.Identifier,
    ): TSESTree.VariableDeclarator | undefined {
      const v = variableOf(id, context.sourceCode);
      const def = v?.defs.length === 1 ? v.defs[0] : undefined;
      if (
        def?.type !== 'Variable' ||
        def.parent.kind === 'var' ||
        def.node.id.type !== AST_NODE_TYPES.Identifier ||
        v!.references.some((r) => r.isWrite() && !r.init)
      )
        return undefined;
      return def.node;
    }

    function argumentKind(node: TSESTree.Node): string | undefined {
      const e = unwrapTypeSyntax(node);
      if (e.type !== AST_NODE_TYPES.Identifier) return referenceKind(e);
      const init = constDeclarator(e)?.init;
      return init ? referenceKind(init) : undefined;
    }

    /** Receivers known to be something other than an array. */
    function notArray(receiver: TSESTree.Node): boolean {
      const r = unwrapTypeSyntax(receiver);
      if (r.type === AST_NODE_TYPES.Identifier) {
        const name = variableOf(r, context.sourceCode)?.defs[0]?.name;
        const t =
          name?.type === AST_NODE_TYPES.Identifier
            ? name.typeAnnotation?.typeAnnotation
            : undefined;
        if (t) return !isArrayType(t);
        const init = constDeclarator(r)?.init;
        if (init?.type === AST_NODE_TYPES.CallExpression) return notArray(init);
        return (
          init?.type === AST_NODE_TYPES.NewExpression &&
          !(
            init.callee.type === AST_NODE_TYPES.Identifier &&
            init.callee.name === 'Array'
          )
        );
      }
      if (
        r.type === AST_NODE_TYPES.CallExpression &&
        r.callee.type === AST_NODE_TYPES.Identifier
      ) {
        const v = variableOf(r.callee, context.sourceCode);
        if (
          !v ||
          v.defs.length !== 1 ||
          v.references.some((ref) => ref.isWrite() && !ref.init)
        )
          return false;
        const def = v.defs[0];
        const init =
          def.node.type === AST_NODE_TYPES.VariableDeclarator && def.node.init
            ? unwrapTypeSyntax(def.node.init)
            : undefined;
        const fn =
          def.node.type === AST_NODE_TYPES.VariableDeclarator ? init : def.node;
        const ret =
          fn && 'returnType' in fn ? fn.returnType?.typeAnnotation : undefined;
        return ret !== undefined && !isArrayType(ret);
      }
      return false;
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'fill'
        )
          return;
        const [arg] = node.arguments;
        if (!arg || arg.type === AST_NODE_TYPES.SpreadElement) return;
        const kind = argumentKind(arg);
        if (!kind || notArray(callee.object)) return;
        context.report({
          node: arg,
          messageId: 'sharedReference',
          data: { kind },
        });
      },
    };
  },
});
