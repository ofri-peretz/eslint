/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-splice
 * `splice()` calls a simpler method replaces: `splice(0, 1)` is `shift()`,
 * `splice(0, 0, x)` is `unshift(x)`, `splice(-1, 1)` is `pop()`,
 * `splice(a.length, 0, x)` is `push(x)`, `splice(0)` empties the array, and
 * `splice()` or `splice(i, 0)` does nothing. Only reported when the receiver
 * is provably a builtin array and, except for the no-op, when the removed
 * elements are not used. Report-only.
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

type MessageIds = 'noOp' | 'shift' | 'unshift' | 'pop' | 'push' | 'empty';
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
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-splice.md';

/** The number a literal or a negated literal spells, or `null`. */
function numberOf(node: TSESTree.Node | undefined): number | null {
  if (!node) return null;
  if (node.type === AST_NODE_TYPES.Literal)
    return typeof node.value === 'number' ? node.value : null;
  return node.type === AST_NODE_TYPES.UnaryExpression &&
    node.operator === '-' &&
    node.argument.type === AST_NODE_TYPES.Literal &&
    typeof node.argument.value === 'number'
    ? -node.argument.value
    : null;
}

// A BigInt has one spelling; a template literal cannot hold one.
const isBigInt = (node: TSESTree.Node): boolean =>
  node.type === AST_NODE_TYPES.Literal && typeof node.value === 'bigint';

/** `receiver.length`, with the receiver spelled as the same variable. */
function isLengthOf(node: TSESTree.Node, receiver: TSESTree.Node): boolean {
  const member = unwrapTypeSyntax(node);
  const object = unwrapTypeSyntax(receiver);
  if (member.type !== AST_NODE_TYPES.MemberExpression) return false;
  const target = unwrapTypeSyntax(member.object);
  return (
    propertyName(member) === 'length' &&
    object.type === AST_NODE_TYPES.Identifier &&
    target.type === AST_NODE_TYPES.Identifier &&
    object.name === target.name
  );
}

/** `receiver.length - 1`. */
function isLengthMinusOne(
  node: TSESTree.Node,
  receiver: TSESTree.Node,
): boolean {
  return (
    node.type === AST_NODE_TYPES.BinaryExpression &&
    node.operator === '-' &&
    numberOf(node.right) === 1 &&
    isLengthOf(node.left, receiver)
  );
}

/** An item that reads no state, so dropping the early `.length` read is safe. */
const isPlainItem = (node: TSESTree.Node): boolean =>
  node.type === AST_NODE_TYPES.Literal ||
  node.type === AST_NODE_TYPES.Identifier;

/** Which simpler call, if any, these `splice` arguments spell. */
function classify(
  args: TSESTree.CallExpressionArgument[],
  receiver: TSESTree.Node,
): MessageIds | null {
  const [first, second] = args;
  const start = numberOf(first);
  const count = numberOf(second);
  const dropsNothing = count !== null && count <= 0;
  if (args.length === 0) return 'noOp';
  if (args.length === 1) return start === 0 ? 'empty' : null;
  if (args.length === 2) {
    if (start === 0 && isLengthOf(second, receiver)) return 'empty';
    if (dropsNothing) return isBigInt(first) ? null : 'noOp';
    if (start === 0 && count === 1) return 'shift';
    return (start === -1 || isLengthMinusOne(first, receiver)) && count === 1
      ? 'pop'
      : null;
  }
  if (start === 0 && dropsNothing) return 'unshift';
  return isLengthOf(first, receiver) &&
    dropsNothing &&
    args.slice(2).every(isPlainItem)
    ? 'push'
    : null;
}

const message = (issueName: string, description: string, fix: string) =>
  formatLLMMessage({
    icon: MessageIcons.WARNING,
    issueName,
    description,
    severity: 'LOW',
    fix,
    documentationLink: DOC,
  });

export const noUnnecessarySplice = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-splice',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow Array#splice() when shift, unshift, pop, push or nothing at all does the same',
    },
    messages: {
      noOp: message(
        'No-op splice',
        'This splice() call does not change the array',
        'Remove the call',
      ),
      shift: message(
        'Unnecessary splice',
        'splice(0, 1) is shift() when the removed element is not used',
        'Use shift()',
      ),
      unshift: message(
        'Unnecessary splice',
        'splice(0, 0, …items) is unshift(…items)',
        'Use unshift()',
      ),
      pop: message(
        'Unnecessary splice',
        'splice(-1, 1) is pop() when the removed element is not used',
        'Use pop()',
      ),
      push: message(
        'Unnecessary splice',
        'splice(array.length, 0, …items) is push(…items)',
        'Use push()',
      ),
      empty: message(
        'Unnecessary splice',
        'splice(0) empties the array when the removed elements are not used',
        'Set array.length = 0',
      ),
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
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'splice' ||
          node.arguments
            .slice(0, 2)
            .some((a) => a.type === AST_NODE_TYPES.SpreadElement)
        )
          return;
        const messageId = classify(node.arguments, callee.object);
        if (
          !messageId ||
          (messageId !== 'noOp' &&
            node.parent.type !== AST_NODE_TYPES.ExpressionStatement) ||
          kindOf(callee.object, context.sourceCode) !== 'array'
        )
          return;
        context.report({ node: callee.property, messageId });
      },
    };
  },
});
