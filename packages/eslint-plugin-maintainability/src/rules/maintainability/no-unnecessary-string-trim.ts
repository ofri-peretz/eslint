/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-string-trim
 * `s.trim().startsWith(x)` only needs the start trimmed, and
 * `s.trim().endsWith(x)` only the end, when `x` is a string with no
 * whitespace on the side that reaches into the trimmed part. Only reported
 * when the receiver is provably a builtin string. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  propertyName,
  staticString,
  unwrapTypeSyntax,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryTrim';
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

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-string-trim.md';

/** The one-sided trim that is enough, and the whitespace that would break it. */
const SIDES = new Map<string, { replacement: string; breaks: RegExp }>([
  ['startsWith', { replacement: 'trimStart', breaks: /\s$/ }],
  ['endsWith', { replacement: 'trimEnd', breaks: /^\s/ }],
]);

export const noUnnecessaryStringTrim = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-string-trim',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow trim() before startsWith() or endsWith() on a builtin string when trimStart() or trimEnd() is enough',
    },
    messages: {
      unnecessaryTrim: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary trim',
        description:
          'trim() before {{method}}() also trims the side that {{method}}() never reads',
        severity: 'LOW',
        fix: 'Use {{replacement}}() instead of trim()',
        documentationLink: DOC,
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
          node.arguments.length !== 1 ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional
        )
          return;
        const method = propertyName(callee) ?? '';
        const side = SIDES.get(method);
        const trimCall = unwrapTypeSyntax(callee.object);
        if (
          !side ||
          trimCall.type !== AST_NODE_TYPES.CallExpression ||
          trimCall.optional ||
          trimCall.arguments.length > 0 ||
          trimCall.callee.type !== AST_NODE_TYPES.MemberExpression ||
          trimCall.callee.optional ||
          propertyName(trimCall.callee) !== 'trim'
        )
          return;
        const search = staticString(node.arguments[0]);
        if (
          search === null ||
          side.breaks.test(search) ||
          kindOf(trimCall.callee.object, context.sourceCode) !== 'string'
        )
          return;
        context.report({
          node: trimCall.callee.property,
          messageId: 'unnecessaryTrim',
          data: { method, replacement: side.replacement },
        });
      },
    };
  },
});
