/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-canvas-to-image
 * Encoding a canvas to a data URL (or reading its pixels) only to draw it
 * again: `drawImage(canvas)` draws it directly. The canvas is proved by type,
 * construction, annotation or a `getContext()` call, never by its name.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import { typeSymbolNames } from '../../lib/receiver-types';
import {
  message,
  primitiveOf,
  followDeclaredConst,
} from '../../lib/static-values';

type MessageIds = 'canvasRoundTrip';
type RuleOptions = [];

// @vocabulary DOM canvas interface names
const CANVAS_TYPES: ReadonlySet<string> = new Set([
  'HTMLCanvasElement',
  'OffscreenCanvas',
]);

export const noCanvasToImage = createRule<RuleOptions, MessageIds>({
  name: 'no-canvas-to-image',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-canvas-to-image.md',
      description:
        'Disallow converting a canvas to an image only to draw it again',
    },
    messages: {
      canvasRoundTrip: message(
        'no-canvas-to-image',
        'Canvas round trip',
        'The canvas is converted only to be drawn again',
        'Pass the source canvas to `drawImage()`',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `getContext()` is called somewhere on the same spelling. */
    let drawnOn = new Set<string>();
    let pending: { node: TSESTree.Node; receiver: TSESTree.Node }[] = [];

    function awaited(node: TSESTree.Node | null): TSESTree.Node | null {
      let current = node;
      while (current?.type === AST_NODE_TYPES.AwaitExpression)
        current = current.argument;
      return current;
    }

    /** The expression itself, or the init of a const read exactly once. */
    function source(node: TSESTree.Node): TSESTree.Node | null {
      const direct = awaited(node)!;
      if (direct.type !== AST_NODE_TYPES.Identifier) return direct;
      const variable = variableOf(direct, context.sourceCode);
      const def = variable?.defs[0];
      if (
        def?.type !== 'Variable' ||
        def.parent.kind !== 'const' ||
        variable!.references.filter((r) => !r.init).length !== 1 ||
        def.node.range[0] > direct.range[0]
      )
        return null;
      return awaited(def.node.init);
    }

    function methodCall(
      node: TSESTree.Node | null,
      name: string,
    ): TSESTree.Node | undefined {
      return node?.type === AST_NODE_TYPES.CallExpression &&
        !node.optional &&
        node.callee.type === AST_NODE_TYPES.MemberExpression &&
        !node.callee.optional &&
        propertyName(node.callee) === name
        ? node.callee.object
        : undefined;
    }

    function isCanvas(receiver: TSESTree.Node): boolean {
      const names = typeSymbolNames(context, receiver);
      if (names) return names.every((name) => CANVAS_TYPES.has(name));
      if (receiver.type === AST_NODE_TYPES.Identifier) {
        const def = variableOf(receiver, context.sourceCode)?.defs[0];
        const annotation = (def?.name as TSESTree.Identifier | undefined)
          ?.typeAnnotation?.typeAnnotation;
        if (
          annotation?.type === AST_NODE_TYPES.TSTypeReference &&
          annotation.typeName.type === AST_NODE_TYPES.Identifier &&
          CANVAS_TYPES.has(annotation.typeName.name)
        )
          return true;
      }
      const made = followDeclaredConst(
        unwrapTypeSyntax(receiver),
        context.sourceCode,
      );
      if (made.type === AST_NODE_TYPES.NewExpression)
        return (
          made.callee.type === AST_NODE_TYPES.Identifier &&
          made.callee.name === 'OffscreenCanvas'
        );
      if (made.type !== AST_NODE_TYPES.CallExpression) return false;
      if (made.callee.type === AST_NODE_TYPES.Identifier)
        return made.callee.name === 'createCanvas';
      return (
        made.callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(made.callee) === 'createElement' &&
        made.arguments.length > 0 &&
        primitiveOf(made.arguments[0], context.sourceCode)?.value === 'canvas'
      );
    }

    return {
      before() {
        drawnOn = new Set();
        pending = [];
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee);
        if (method === 'getContext')
          drawnOn.add(context.sourceCode.getText(callee.object));
        const [image] = node.arguments;
        if (
          (method !== 'drawImage' && method !== 'putImageData') ||
          node.optional ||
          callee.optional ||
          !image ||
          image.type === AST_NODE_TYPES.SpreadElement
        )
          return;
        const value = source(image);
        if (method === 'putImageData') {
          if (methodCall(value, 'getImageData'))
            context.report({ node: image, messageId: 'canvasRoundTrip' });
          return;
        }
        if (
          value?.type !== AST_NODE_TYPES.CallExpression ||
          value.optional ||
          value.callee.type !== AST_NODE_TYPES.Identifier ||
          value.callee.name !== 'loadImage'
        )
          return;
        const receiver = value.arguments[0]
          ? methodCall(value.arguments[0], 'toDataURL')
          : undefined;
        if (receiver) pending.push({ node: image, receiver });
      },
      'Program:exit'() {
        for (const { node, receiver } of pending)
          if (
            drawnOn.has(context.sourceCode.getText(receiver)) ||
            isCanvas(receiver)
          )
            context.report({ node, messageId: 'canvasRoundTrip' });
      },
    };
  },
});
