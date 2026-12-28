/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unused-iterator-helper
 * Iterator helpers `map`, `filter`, `flatMap`, `take` and `drop` are lazy:
 * `iterator.map(f);` as a statement runs nothing, because nothing consumes
 * the result. Only reported when the receiver is provably a builtin iterator:
 * `Iterator.from(...)`, `array.values()/keys()/entries()` on a proven array,
 * or a helper chain on one of those. Report-only.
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

type MessageIds = 'unusedHelper';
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
  if (node.type !== AST_NODE_TYPES.CallExpression) return null;
  // This rule only visits a whole statement, and a statement with an optional
  // link is a ChainExpression, so a call reached here is never optional.
  const scope = sourceCode.getScope(node);
  const { callee } = node;
  if (callee.type === AST_NODE_TYPES.Identifier)
    return isGlobalName(scope, callee.name)
      ? (GLOBAL_CALL_RESULTS.get(callee.name) ?? null)
      : null;
  if (callee.type !== AST_NODE_TYPES.MemberExpression) return null;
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

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unused-iterator-helper.md';

/** Iterator helpers that return another lazy iterator. */
const LAZY_HELPERS = new Set(['map', 'filter', 'flatMap', 'take', 'drop']);

/** Array methods that return an iterator. */
const ARRAY_ITERATORS = new Set(['values', 'keys', 'entries']);

/** Is this expression provably a builtin iterator? */
function isIterator(
  raw: TSESTree.Node,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const node = unwrapTypeSyntax(raw);
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.MemberExpression
  )
    return false;
  const method = propertyName(node.callee) ?? '';
  const object = unwrapTypeSyntax(node.callee.object);
  if (method === 'from')
    return (
      object.type === AST_NODE_TYPES.Identifier &&
      object.name === 'Iterator' &&
      isGlobalName(sourceCode.getScope(node), 'Iterator')
    );
  if (ARRAY_ITERATORS.has(method))
    return (
      node.arguments.length === 0 && kindOf(object, sourceCode) === 'array'
    );
  return (
    LAZY_HELPERS.has(method) &&
    node.arguments.length === 1 &&
    isIterator(object, sourceCode)
  );
}

export const noUnusedIteratorHelper = createRule<RuleOptions, MessageIds>({
  name: 'no-unused-iterator-helper',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow calling a lazy iterator helper and discarding the iterator it returns',
    },
    messages: {
      unusedHelper: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unused iterator helper',
        description:
          'Iterator#{{method}}() is lazy: discarding its result means the callback never runs',
        severity: 'LOW',
        fix: 'Consume the iterator (for...of, toArray(), forEach()) or use Array#forEach() directly',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      ExpressionStatement(node: TSESTree.ExpressionStatement) {
        const call = node.expression;
        if (
          call.type !== AST_NODE_TYPES.CallExpression ||
          call.callee.type !== AST_NODE_TYPES.MemberExpression
        )
          return;
        const method = propertyName(call.callee) ?? '';
        if (!LAZY_HELPERS.has(method) || !isIterator(call, context.sourceCode))
          return;
        context.report({
          node: call.callee.property,
          messageId: 'unusedHelper',
          data: { method },
        });
      },
    };
  },
});
