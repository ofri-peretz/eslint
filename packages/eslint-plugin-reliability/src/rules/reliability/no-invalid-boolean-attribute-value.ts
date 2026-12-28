/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import {
  annotatedTypes,
  annotationOf,
  constantOf,
  isGlobalNamed,
  memberName,
  message,
} from '../../lib/static-values';
import { platformTypeNames } from '../../lib/receiver-types';

type MessageIds = 'invalidValue';
const NAME = 'no-invalid-boolean-attribute-value';

// https://html.spec.whatwg.org/multipage/indices.html#attributes-3
const GLOBAL = new Set(['autofocus', 'headingreset', 'inert', 'itemscope']);
const media = 'audio video';
// @vocabulary HTML boolean attributes and the tags that carry them
const ATTRIBUTES: ReadonlyMap<string, string> = new Map([
  ['allowfullscreen', 'iframe'],
  ['alpha', 'input'],
  ['async', 'script'],
  ['autoplay', media],
  ['checked', 'input'],
  ['controls', `${media} img`],
  ['default', 'track'],
  ['defer', 'script'],
  ['disabled', 'button input optgroup option select textarea fieldset link'],
  ['formnovalidate', 'button input'],
  ['ismap', 'img'],
  ['loop', media],
  ['multiple', 'input select'],
  ['muted', media],
  ['nomodule', 'script'],
  ['novalidate', 'form'],
  ['open', 'details dialog'],
  ['playsinline', 'video'],
  ['readonly', 'input textarea'],
  ['required', 'input select textarea'],
  ['reversed', 'ol'],
  ['selected', 'option'],
  ['shadowrootclonable', 'template'],
  ['shadowrootcustomelementregistry', 'template'],
  ['shadowrootdelegatesfocus', 'template'],
  ['shadowrootserializable', 'template'],
]);
// @vocabulary native element interfaces and their tag
const TAG_OF_TYPE: ReadonlyMap<string, string> = new Map([
  ['HTMLIFrameElement', 'iframe'],
  ['HTMLInputElement', 'input'],
  ['HTMLScriptElement', 'script'],
  ['HTMLAudioElement', 'audio'],
  ['HTMLVideoElement', 'video'],
  ['HTMLImageElement', 'img'],
  ['HTMLTrackElement', 'track'],
  ['HTMLButtonElement', 'button'],
  ['HTMLOptGroupElement', 'optgroup'],
  ['HTMLOptionElement', 'option'],
  ['HTMLSelectElement', 'select'],
  ['HTMLTextAreaElement', 'textarea'],
  ['HTMLFieldSetElement', 'fieldset'],
  ['HTMLLinkElement', 'link'],
  ['HTMLFormElement', 'form'],
  ['HTMLDetailsElement', 'details'],
  ['HTMLDialogElement', 'dialog'],
  ['HTMLOListElement', 'ol'],
  ['HTMLTemplateElement', 'template'],
  ['HTMLDivElement', 'div'],
  ['HTMLSpanElement', 'span'],
]);
// SVG shares these tag names, so a selector naming one does not prove an HTML element.
const AMBIGUOUS_SELECTORS = new Set(['a', 'script', 'style', 'title']);

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';

/** A selector naming one tag, plus classes and ids at most; CSS escapes decoded. */
function selectorTag(selector: string): string | undefined {
  const decoded = selector.replace(/\\([\da-f]{1,6})\s?/gi, (_, hex: string) =>
    String.fromCodePoint(Math.min(Number.parseInt(hex, 16), 0x10_ffff)),
  );
  const tag = /^\s*([a-z][a-z\d]*)(?:[.#][\w-]+)*\s*$/i
    .exec(decoded)?.[1]
    ?.toLowerCase();
  return tag && !AMBIGUOUS_SELECTORS.has(tag) ? tag : undefined;
}

export const noInvalidBooleanAttributeValue = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      description: 'Disallow values such as "false" on HTML boolean attributes',
    },
    messages: {
      invalidValue: message(
        NAME,
        'Boolean attribute value',
        'Any value turns `{{attribute}}` on',
        "Use '' to set it, or `removeAttribute` to unset it",
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** The expression a `const`, or a `let`/`var` never written again, was declared with. */
    function isReassignable(node: TSESTree.Node): boolean {
      const def =
        node.type === AST_NODE_TYPES.Identifier
          ? variableOf(node, context.sourceCode)?.defs[0]
          : undefined;
      return def?.type === 'Variable' && def.parent.kind !== 'const';
    }

    function originOf(node: TSESTree.Node): TSESTree.Node {
      let n = unwrapTypeSyntax(node);
      while (n.type === AST_NODE_TYPES.Identifier) {
        const variable = variableOf(n, context.sourceCode);
        const def = variable?.defs.length === 1 ? variable.defs[0]! : undefined;
        if (
          def?.type !== 'Variable' ||
          def.node.id !== def.name ||
          !def.node.init ||
          def.node.range[1] > n.range[0]
        )
          break;
        if (
          variable!.references.some(
            (r) => r.isWrite() && r.identifier !== def.name,
          )
        )
          break;
        n = unwrapTypeSyntax(def.node.init);
      }
      return n;
    }

    function isDocument(node: TSESTree.Node): boolean {
      const n = originOf(node);
      return (
        isGlobalNamed(n, 'document', context.sourceCode) ||
        (n.type === AST_NODE_TYPES.MemberExpression &&
          memberName(n, context.sourceCode) === 'document' &&
          isGlobalNamed(n.object, 'window', context.sourceCode))
      );
    }

    /** The tag a `createElement`/`querySelector` call names; `null` for any other expression. */
    function tagOfCall(
      node: TSESTree.Node,
    ): { tag: string | undefined; query: boolean } | null {
      const sc = context.sourceCode;
      if (
        node.type !== AST_NODE_TYPES.CallExpression ||
        node.callee.type !== AST_NODE_TYPES.MemberExpression
      )
        return null;
      const method = memberName(node.callee, sc);
      const [first, second] = node.arguments.map(
        (a) => constantOf(a, sc)?.value,
      );
      const onDocument = isDocument(node.callee.object);
      if (method === 'querySelector')
        return {
          tag:
            onDocument && typeof first === 'string'
              ? selectorTag(first)
              : undefined,
          query: true,
        };
      // A second argument can name a custom element (`is`).
      let name: unknown;
      if (method === 'createElement')
        name = node.arguments.length === 1 ? first : undefined;
      else if (method === 'createElementNS')
        name =
          node.arguments.length === 2 && first === HTML_NAMESPACE
            ? second
            : undefined;
      else return null;
      // `createElement` lowercases the name; `createElementNS` does not.
      const tag =
        method === 'createElement' && typeof name === 'string'
          ? name.toLowerCase()
          : name;
      return {
        tag:
          onDocument && typeof tag === 'string' && tag === tag.toLowerCase()
            ? tag
            : undefined,
        query: false,
      };
    }

    /** The HTML tags the receiver is proven to be one of. */
    function tagsOf(receiver: TSESTree.Node): (string | undefined)[] {
      let call = tagOfCall(originOf(receiver));
      // A `let` can be given another element later: only its type can tell.
      if (
        call?.tag !== undefined &&
        !call.query &&
        isReassignable(unwrapTypeSyntax(receiver))
      )
        call = null;
      // `querySelector('x') as T` states a type; a creation call already says what it made.
      if (
        call &&
        (call.tag !== undefined ||
          !call.query ||
          receiver.type !== AST_NODE_TYPES.TSAsExpression)
      )
        return [call.tag];
      let names = platformTypeNames(context, receiver);
      if (!names) {
        const annotation = annotationOf(
          unwrapTypeSyntax(receiver),
          context.sourceCode,
        );
        names = annotation && annotatedTypes(annotation, context.sourceCode);
      }
      return names?.map((name) => TAG_OF_TYPE.get(name)) ?? [undefined];
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          memberName(callee, context.sourceCode) !== 'setAttribute' ||
          node.arguments.length !== 2 ||
          node.arguments.some((a) => a.type === AST_NODE_TYPES.SpreadElement)
        )
          return;
        const [name, value] = node.arguments as TSESTree.Expression[];
        const sc = context.sourceCode;
        const attribute = constantOf(name!, sc)?.value;
        // Only the lowercase spelling is judged.
        if (
          typeof attribute !== 'string' ||
          attribute !== attribute.toLowerCase()
        )
          return;
        const tags = ATTRIBUTES.get(attribute);
        if (!tags && !GLOBAL.has(attribute)) return;
        const inner = unwrapTypeSyntax(value!);
        // `(sideEffect(), x)` and `void sideEffect()` are deliberate.
        if (inner.type === AST_NODE_TYPES.SequenceExpression) return;
        if (
          inner.type === AST_NODE_TYPES.UnaryExpression &&
          inner.operator === 'void' &&
          inner.argument.type !== AST_NODE_TYPES.Literal
        )
          return;
        const known = constantOf(inner, sc);
        if (known) {
          if (
            typeof known.value === 'string' &&
            (known.value === '' || known.value.toLowerCase() === attribute)
          )
            return;
        } else {
          const comparison =
            (inner.type === AST_NODE_TYPES.BinaryExpression &&
              /^[!=<>]=?=?$|^in(stanceof)?$/.test(inner.operator)) ||
            (inner.type === AST_NODE_TYPES.UnaryExpression &&
              inner.operator === '!');
          if (!comparison) return;
        }
        const receivers = tagsOf(callee.object);
        if (
          !receivers.every(
            (tag) =>
              tag !== undefined &&
              !tag.includes('-') &&
              (!tags || tags.split(' ').includes(tag)),
          )
        )
          return;
        context.report({
          node: value!,
          messageId: 'invalidValue',
          data: { attribute },
        });
      },
    };
  },
});
