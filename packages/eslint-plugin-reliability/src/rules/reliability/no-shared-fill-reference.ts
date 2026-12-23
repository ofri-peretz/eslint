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
 * than an array (`Uint8Array`, `Buffer.alloc()`, `new Set()`, a canvas context,
 * a class declared in the file, an object literal) are skipped, a `Path2D` passed
 * to a receiver not built as an array, and so is an array passed to the `fill` of an
 * imported value: `builders.fill(parts)` is the module's own method. An object
 * passed to a value built from an svg.js import is that element's paint setter.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  resolveModuleBinding,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'sharedReference';
type RuleOptions = [];

const ARRAY_TYPES = new Set(['Array', 'ReadonlyArray']);

// @vocabulary ECMAScript typed array constructors, whose `fill` copies values
const TYPED_ARRAYS = new Set([
  'Int8Array',
  'Uint8Array',
  'Uint8ClampedArray',
  'Int16Array',
  'Uint16Array',
  'Int32Array',
  'Uint32Array',
  'Float16Array',
  'Float32Array',
  'Float64Array',
  'BigInt64Array',
  'BigUint64Array',
]);

// @vocabulary the npm names of svg.js, whose elements have `fill({ color })`
const SVG_JS = new Set(['@svgdotjs/svg.js', 'svg.js']);

// @vocabulary Node's `Buffer` factories
const BUFFER_FACTORIES = new Set([
  'alloc',
  'allocUnsafe',
  'allocUnsafeSlow',
  'from',
]);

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

    const isGlobalTypedArray = (node: TSESTree.Node) =>
      node.type === AST_NODE_TYPES.Identifier &&
      TYPED_ARRAYS.has(node.name) &&
      isGlobalReference(node, context.sourceCode);

    /** `Buffer.alloc(n)`, `Uint8Array.from(x)`: bytes, not an array. */
    function buildsBytes(call: TSESTree.CallExpression): boolean {
      const { callee } = call;
      if (callee.type !== AST_NODE_TYPES.MemberExpression) return false;
      const method = propertyName(callee) ?? '';
      if (isGlobalTypedArray(callee.object))
        return method === 'from' || method === 'of';
      return (
        BUFFER_FACTORIES.has(method) &&
        callee.object.type === AST_NODE_TYPES.Identifier &&
        callee.object.name === 'Buffer' &&
        (isGlobalReference(callee.object, context.sourceCode) ||
          resolveModuleBinding(
            callee.object,
            context.sourceCode.getScope(callee),
          )?.module === 'buffer')
      );
    }

    /** What `node` holds: itself, or the initializer of the `const` it names. */
    function valueOf(node: TSESTree.Node): TSESTree.Node {
      const e = unwrapTypeSyntax(node);
      if (e.type !== AST_NODE_TYPES.Identifier) return e;
      const init = constDeclarator(e)?.init;
      return init ? unwrapTypeSyntax(init) : e;
    }

    const isPath2D = (node: TSESTree.Node) => {
      const e = valueOf(node);
      return (
        e.type === AST_NODE_TYPES.NewExpression &&
        e.callee.type === AST_NODE_TYPES.Identifier &&
        e.callee.name === 'Path2D' &&
        isGlobalReference(e.callee, context.sourceCode)
      );
    };

    /** `[]`, `Array(n)`, `new Array(n)`, `Array.from(x)`: an array on sight. */
    function buildsArray(node: TSESTree.Node): boolean {
      const e = valueOf(node);
      if (e.type === AST_NODE_TYPES.ArrayExpression) return true;
      if (
        e.type !== AST_NODE_TYPES.CallExpression &&
        e.type !== AST_NODE_TYPES.NewExpression
      )
        return false;
      const callee =
        e.callee.type === AST_NODE_TYPES.MemberExpression
          ? e.callee.object
          : e.callee;
      return (
        callee.type === AST_NODE_TYPES.Identifier && callee.name === 'Array'
      );
    }

    /** `canvas.getContext('2d')`: a canvas context, whose `fill` paints. */
    const isCanvasContext = (call: TSESTree.CallExpression) =>
      call.callee.type === AST_NODE_TYPES.MemberExpression &&
      propertyName(call.callee) === 'getContext' &&
      call.arguments[0]?.type === AST_NODE_TYPES.Literal &&
      call.arguments[0].value === '2d';

    /** Receivers known to be something other than an array. */
    function notArray(receiver: TSESTree.Node): boolean {
      const r = unwrapTypeSyntax(receiver);
      if (r.type === AST_NODE_TYPES.Identifier) {
        const def = variableOf(r, context.sourceCode)?.defs[0];
        // `Arrays.fill(arr, 0)` on a class declared here is its static method.
        if (def?.type === 'ClassName') return true;
        const name = def?.name;
        const t =
          name?.type === AST_NODE_TYPES.Identifier
            ? name.typeAnnotation?.typeAnnotation
            : undefined;
        if (t) return !isArrayType(t);
        const declared = constDeclarator(r)?.init;
        const init = declared && unwrapTypeSyntax(declared);
        if (init?.type === AST_NODE_TYPES.CallExpression) return notArray(init);
        if (init?.type === AST_NODE_TYPES.ObjectExpression) return true;
        return (
          init?.type === AST_NODE_TYPES.NewExpression &&
          !(
            init.callee.type === AST_NODE_TYPES.Identifier &&
            init.callee.name === 'Array'
          )
        );
      }
      if (r.type === AST_NODE_TYPES.NewExpression)
        return isGlobalTypedArray(r.callee);
      if (
        r.type === AST_NODE_TYPES.CallExpression &&
        (buildsBytes(r) || isCanvasContext(r))
      )
        return true;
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

    /** `SVG().rect(1, 1)`, or a `const` holding it: an svg.js value. */
    function fromSvgJs(node: TSESTree.Node): boolean {
      const e = unwrapTypeSyntax(node);
      if (e.type === AST_NODE_TYPES.CallExpression) return fromSvgJs(e.callee);
      if (e.type === AST_NODE_TYPES.MemberExpression)
        return fromSvgJs(e.object);
      if (e.type !== AST_NODE_TYPES.Identifier) return false;
      const binding = resolveModuleBinding(e, context.sourceCode.getScope(e));
      if (binding && SVG_JS.has(binding.module)) return true;
      const init = constDeclarator(e)?.init;
      return !!init && fromSvgJs(init);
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
        // Filling an imported value with an array is its own `fill` method
        // (prettier's `builders.fill(parts)`), not `Array#fill`.
        if (
          kind === 'array' &&
          resolveModuleBinding(callee.object, context.sourceCode.getScope(node))
        )
          return;
        // `draw.rect(10, 10).fill({ color })` paints an element.
        if (kind === 'object' && fromSvgJs(callee.object)) return;
        // `ctx.fill(path)` paints a canvas path, unless the receiver is an array.
        if (isPath2D(arg) && !buildsArray(callee.object)) return;
        context.report({
          node: arg,
          messageId: 'sharedReference',
          data: { kind },
        });
      },
    };
  },
});
