/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-slice-end
 * `x.slice(start, x.length)` and `x.slice(start, Infinity)` slice to the end,
 * which leaving the `end` argument out already does. Only reported when the
 * receiver is provably a builtin array or string: `slice` is also a method
 * name on user classes, Blobs and Buffers with other meanings. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  propertyName,
  unwrapTypeSyntax,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessarySliceEnd';
type RuleOptions = [];

type Kind = 'array' | 'string';
type Scope = TSESLint.Scope.Scope;

/** What a scope definition carries, as far as this rule reads it. */
interface Definition {
  type: string;
  name: TSESTree.Node;
  node: TSESTree.Node;
  parent: TSESTree.Node | null;
}

/** Calls on an unshadowed global that hand back an array. */
const STATIC_RESULTS = new Map<string, Kind>([
  ['Array.from', 'array'],
  ['Array.of', 'array'],
  ['Object.keys', 'array'],
  ['Object.values', 'array'],
  ['Object.entries', 'array'],
]);

/** `String(x)` is a string primitive. */
const GLOBAL_CALL_RESULTS = new Map<string, Kind>([['String', 'string']]);

/** What a method returns when its receiver is a proven array or string. */
const CHAIN_RESULTS = new Map<string, Kind>([
  ['array.map', 'array'],
  ['array.filter', 'array'],
  ['array.slice', 'array'],
  ['array.concat', 'array'],
  ['array.flat', 'array'],
  ['array.flatMap', 'array'],
  ['array.toSorted', 'array'],
  ['array.toReversed', 'array'],
  ['array.join', 'string'],
  ['string.trim', 'string'],
  ['string.trimStart', 'string'],
  ['string.trimEnd', 'string'],
  ['string.slice', 'string'],
  ['string.substring', 'string'],
  ['string.toLowerCase', 'string'],
  ['string.toUpperCase', 'string'],
  ['string.split', 'array'],
]);

/** Builtins sit in the global scope with no definitions. */
function isGlobalName(scope: Scope, name: string): boolean {
  for (let s: Scope | null = scope; s; s = s.upper) {
    const variable = s.set.get(name);
    if (variable && variable.defs.length > 0) return false;
  }
  return true;
}

/** `string` and `T[]` annotations; any other annotation proves nothing. */
function annotationKind(annotation: TSESTree.TypeNode): Kind | null {
  if (annotation.type === AST_NODE_TYPES.TSStringKeyword) return 'string';
  return annotation.type === AST_NODE_TYPES.TSArrayType ? 'array' : null;
}

/** A binding that is annotated, or a `const` that never changes. */
function variableKind(
  id: TSESTree.Identifier,
  sourceCode: Readonly<TSESLint.SourceCode>,
  depth: number,
): Kind | null {
  let variable: TSESLint.Scope.Variable | undefined;
  for (
    let s: Scope | null = sourceCode.getScope(id);
    s && !variable;
    s = s.upper
  )
    variable = s.set.get(id.name);
  if (variable?.defs.length !== 1) return null;
  const def = variable.defs[0] as unknown as Definition;
  const name = def.name as TSESTree.Identifier;
  const annotation = name.typeAnnotation?.typeAnnotation;
  if (annotation) return annotationKind(annotation);
  if (def.type !== 'Variable') return null;
  const declarator = def.node as TSESTree.VariableDeclarator;
  const declaration = def.parent as TSESTree.VariableDeclaration;
  return declaration.kind === 'const' &&
    declarator.id === name &&
    declarator.init
    ? kindOf(declarator.init, sourceCode, depth + 1)
    : null;
}

/**
 * Is this expression provably a builtin array or string? `null` when it
 * cannot be shown: an unknown receiver may be a user class with its own
 * method of the same name, and the rule must not guess.
 */
function kindOf(
  raw: TSESTree.Node,
  sourceCode: Readonly<TSESLint.SourceCode>,
  depth = 0,
): Kind | null {
  if (depth > 4) return null;
  const node = unwrapTypeSyntax(raw);
  if (node.type === AST_NODE_TYPES.ArrayExpression) return 'array';
  if (node.type === AST_NODE_TYPES.TemplateLiteral) return 'string';
  if (node.type === AST_NODE_TYPES.Literal)
    return typeof node.value === 'string' ? 'string' : null;
  if (node.type === AST_NODE_TYPES.Identifier)
    return variableKind(node, sourceCode, depth);
  if (node.type !== AST_NODE_TYPES.CallExpression || node.optional) return null;
  const scope = sourceCode.getScope(node);
  const { callee } = node;
  if (callee.type === AST_NODE_TYPES.Identifier)
    return isGlobalName(scope, callee.name)
      ? (GLOBAL_CALL_RESULTS.get(callee.name) ?? null)
      : null;
  if (callee.type !== AST_NODE_TYPES.MemberExpression || callee.optional)
    return null;
  const method = propertyName(callee);
  if (method === null) return null;
  const object = unwrapTypeSyntax(callee.object);
  const staticKind =
    object.type === AST_NODE_TYPES.Identifier &&
    isGlobalName(scope, object.name)
      ? STATIC_RESULTS.get(`${object.name}.${method}`)
      : undefined;
  if (staticKind) return staticKind;
  const receiver = kindOf(object, sourceCode, depth + 1);
  return receiver ? (CHAIN_RESULTS.get(`${receiver}.${method}`) ?? null) : null;
}

/** A start argument that cannot reassign the receiver before `.length` is read. */
const isPlainStart = (node: TSESTree.Node): boolean =>
  node.type === AST_NODE_TYPES.Literal ||
  node.type === AST_NODE_TYPES.Identifier;

/** What the `end` argument spells when it means "to the end", or `null`. */
function describeEnd(
  end: TSESTree.Node,
  start: TSESTree.Node,
  receiver: TSESTree.Node,
  scope: Scope,
): string | null {
  if (end.type === AST_NODE_TYPES.Identifier)
    return end.name === 'Infinity' && isGlobalName(scope, 'Infinity')
      ? 'Infinity'
      : null;
  if (end.type !== AST_NODE_TYPES.MemberExpression) return null;
  const property = propertyName(end);
  const target = unwrapTypeSyntax(end.object);
  if (property === 'POSITIVE_INFINITY')
    return target.type === AST_NODE_TYPES.Identifier &&
      target.name === 'Number' &&
      isGlobalName(scope, 'Number')
      ? 'Number.POSITIVE_INFINITY'
      : null;
  const object = unwrapTypeSyntax(receiver);
  return property === 'length' &&
    isPlainStart(start) &&
    object.type === AST_NODE_TYPES.Identifier &&
    target.type === AST_NODE_TYPES.Identifier &&
    object.name === target.name
    ? `${object.name}.length`
    : null;
}

export const noUnnecessarySliceEnd = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-slice-end',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-slice-end.md',
      description:
        'Disallow .length or Infinity as the end argument of slice() on a builtin array or string',
    },
    messages: {
      unnecessarySliceEnd: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary slice end',
        description:
          'Passing "{{description}}" as the "end" argument of slice() is unnecessary',
        severity: 'LOW',
        fix: 'Remove the end argument: omitting it already slices to the end',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-slice-end.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          node.optional ||
          node.arguments.length !== 2 ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'slice'
        )
          return;
        const [start, end] = node.arguments;
        if (
          start.type === AST_NODE_TYPES.SpreadElement ||
          end.type === AST_NODE_TYPES.SpreadElement
        )
          return;
        const { sourceCode } = context;
        const description = describeEnd(
          end,
          start,
          callee.object,
          sourceCode.getScope(end),
        );
        if (!description || !kindOf(callee.object, sourceCode)) return;
        context.report({
          node: end,
          messageId: 'unnecessarySliceEnd',
          data: { description },
        });
      },
    };
  },
});
