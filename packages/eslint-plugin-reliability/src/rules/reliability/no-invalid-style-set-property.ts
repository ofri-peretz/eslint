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
} from '@interlace/eslint-devkit';
import {
  annotatedTypes,
  annotationOf,
  constantOf,
  followDeclaredConst,
  isGlobalName,
  memberName,
  message,
} from '../../lib/static-values';
import { platformTypeNames } from '../../lib/receiver-types';
import { isCssProperty } from '../../lib/css-properties';

type MessageIds = 'property' | 'important' | 'priority';
const NAME = 'no-invalid-style-set-property';

// @vocabulary CSSOM declaration interfaces
const STYLE_TYPES = new Set(['CSSStyleDeclaration', 'CSSStyleProperties']);

const unescapeCss = (text: string): string =>
  text.replace(
    /\\(?:([\da-f]{1,6})\s?|(.))/gi,
    (_, hex: string | undefined, char: string) =>
      hex
        ? String.fromCodePoint(Math.min(Number.parseInt(hex, 16), 0x10_ffff))
        : char,
  );

/** A `!important` outside strings, comments, brackets and escapes. */
function hasImportance(value: string): boolean {
  const bare = value.replace(
    /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
    ' ',
  );
  let depth = 0;
  for (let index = 0; index < bare.length; index++) {
    const char = bare[index]!;
    if (char === '\\') index++;
    else if ('([{'.includes(char)) depth++;
    else if (')]}'.includes(char)) depth--;
    else if (
      char === '!' &&
      depth <= 0 &&
      /^!\s*important(?![-\w(])/i.test(unescapeCss(bare.slice(index)))
    )
      return true;
  }
  return false;
}

export const noInvalidStyleSetProperty = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      description:
        'Disallow `style.setProperty()` arguments the browser ignores',
    },
    messages: {
      property: message(
        NAME,
        'camelCase CSS property',
        '`setProperty()` ignores `{{property}}`',
        'Use `{{replacement}}`',
      ),
      important: message(
        NAME,
        '!important in value',
        'A value containing `!important` is ignored',
        "Pass 'important' as the third argument",
      ),
      priority: message(
        NAME,
        'Invalid priority',
        "The priority must be '' or 'important'; anything else is ignored",
        "Pass 'important' or ''",
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    function isStyleAnnotation(annotation: TSESTree.TypeNode): boolean {
      return (
        annotatedTypes(annotation, context.sourceCode)?.every((name) =>
          STYLE_TYPES.has(name),
        ) ?? false
      );
    }

    /** `any` and `unknown` say nothing about the value, so the name decides. */
    function saysNothing(type: TSESTree.TypeNode): boolean {
      return (
        type.type === AST_NODE_TYPES.TSAnyKeyword ||
        type.type === AST_NODE_TYPES.TSUnknownKeyword
      );
    }

    function isStyle(node: TSESTree.Node): boolean {
      const sc = context.sourceCode;
      let n: TSESTree.Node =
        node.type === AST_NODE_TYPES.ChainExpression ? node.expression : node;
      // What the code asserts or declares wins over the name.
      if (
        n.type === AST_NODE_TYPES.TSAsExpression &&
        !saysNothing(n.typeAnnotation)
      )
        return isStyleAnnotation(n.typeAnnotation);
      n = unwrapTypeSyntax(n);
      if (n.type === AST_NODE_TYPES.ChainExpression) n = n.expression;
      const declared = platformTypeNames(context, n);
      if (declared) return declared.every((name) => STYLE_TYPES.has(name));
      if (n.type === AST_NODE_TYPES.MemberExpression)
        return memberName(n, sc) === 'style';
      if (n.type !== AST_NODE_TYPES.Identifier) return false;
      const annotation = annotationOf(n, sc);
      if (annotation && !saysNothing(annotation))
        return isStyleAnnotation(annotation);
      const value = followDeclaredConst(n, sc);
      // spelling: a `const` bound to a value of the program's own
      const local =
        /^(Literal|ObjectExpression|ArrayExpression)$/.test(value.type) ||
        (value !== n &&
          value.type === AST_NODE_TYPES.Identifier &&
          value.name === 'undefined' &&
          isGlobalName(value, sc));
      return n.name === 'style' && !local;
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          memberName(callee, context.sourceCode) !== 'setProperty' ||
          node.arguments.length < 2 ||
          node.arguments
            .slice(0, 3)
            .some((a) => a.type === AST_NODE_TYPES.SpreadElement) ||
          !isStyle(callee.object)
        )
          return;
        const [property, value, priority] =
          node.arguments as TSESTree.Expression[];
        const sc = context.sourceCode;
        const name = constantOf(property!, sc)?.value;
        if (typeof name === 'string' && isCssProperty(name)) {
          const replacement =
            name === 'cssFloat'
              ? 'float'
              : name
                  .replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
                  .replace(/^(-?)(webkit|moz|ms|o)-/i, '-$2-');
          context.report({
            node: property!,
            messageId: 'property',
            data: { property: name, replacement },
          });
        }
        const text = constantOf(value!, sc);
        if (typeof text?.value === 'string' && hasImportance(text.value))
          context.report({ node: value!, messageId: 'important' });
        // An empty or null value removes the property, whatever the priority says.
        if (!priority || !text || text.value === '' || text.value === null)
          return;
        const known = constantOf(priority, sc);
        if (!known || known.value == null || known.value === '') return;
        if (
          typeof known.value !== 'string' ||
          known.value.toLowerCase() !== 'important'
        )
          context.report({ node: priority, messageId: 'priority' });
      },
    };
  },
});
