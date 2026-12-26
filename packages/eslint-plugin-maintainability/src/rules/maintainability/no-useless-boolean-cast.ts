/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-boolean-cast
 * `array.filter(x => !!x.ok)` and `array.some(x => Boolean(x.ok))` coerce a
 * value the method coerces anyway: `every`, `filter`, `find`, `findIndex`,
 * `findLast`, `findLastIndex` and `some` all read the callback's return value
 * as a boolean. Only the cast that is the whole returned value is reported,
 * and only on a provably builtin array. Report-only: removing the cast can
 * change what TypeScript infers, so it is a decision. A callback with a
 * declared return type is left alone: the cast is what satisfies it.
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

type MessageIds = 'uselessCast';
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
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-boolean-cast.md';

/** Array methods that read their callback's return value as a boolean. */
const PREDICATE_METHODS = new Set([
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'some',
]);

type CallbackFunction =
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionExpression
  | TSESTree.FunctionDeclaration;

/** `!!x` or the global `Boolean(x)`, with the value it coerces. */
function castOf(
  node: TSESTree.Node,
  scope: Scope,
): { argument: TSESTree.Node; label: string } | null {
  if (
    node.type === AST_NODE_TYPES.UnaryExpression &&
    node.operator === '!' &&
    node.argument.type === AST_NODE_TYPES.UnaryExpression &&
    node.argument.operator === '!'
  )
    return { argument: node.argument.argument, label: '!!' };
  if (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.Identifier &&
    node.callee.name === 'Boolean' &&
    node.arguments.length === 1 &&
    node.arguments[0].type !== AST_NODE_TYPES.SpreadElement &&
    isGlobalName(scope, 'Boolean')
  )
    return { argument: node.arguments[0], label: 'Boolean()' };
  return null;
}

export const noUselessBooleanCast = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-boolean-cast',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow !! and Boolean() on the value a builtin array predicate callback returns',
    },
    messages: {
      uselessCast: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless boolean cast',
        description:
          '{{label}} is unnecessary: {{method}}() already reads the callback result as a boolean',
        severity: 'LOW',
        fix: 'Return the value without the cast',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** The method name if `fn` is the predicate callback of a builtin array call. */
    const predicateMethod = (fn: CallbackFunction): string | null => {
      const call = fn.parent;
      if (
        fn.async ||
        fn.generator ||
        call.type !== AST_NODE_TYPES.CallExpression ||
        call.optional ||
        call.arguments[0] !== fn ||
        call.arguments.length > 2 ||
        call.callee.type !== AST_NODE_TYPES.MemberExpression ||
        call.callee.optional
      )
        return null;
      const method = propertyName(call.callee) ?? '';
      return PREDICATE_METHODS.has(method) &&
        kindOf(call.callee.object, context.sourceCode) === 'array'
        ? method
        : null;
    };

    /** Reports `returned` if it is a cast and `fn` is a predicate callback. */
    const check = (fn: CallbackFunction, returned: TSESTree.Node): void => {
      // A declared `: boolean` or `x is T` needs the cast to type-check.
      if (fn.returnType) return;
      const cast = castOf(returned, context.sourceCode.getScope(returned));
      if (!cast) return;
      const [param] = fn.params;
      const argument = unwrapTypeSyntax(cast.argument);
      // `x => Boolean(x)` is for prefer-native-coercion-functions to rewrite
      // as `Boolean`; dropping the cast here would clash with it.
      if (
        fn.params.length === 1 &&
        param.type === AST_NODE_TYPES.Identifier &&
        argument.type === AST_NODE_TYPES.Identifier &&
        argument.name === param.name
      )
        return;
      const method = predicateMethod(fn);
      if (!method) return;
      context.report({
        node: returned,
        messageId: 'uselessCast',
        data: { label: cast.label, method },
      });
    };

    return {
      ArrowFunctionExpression(node: TSESTree.ArrowFunctionExpression) {
        if (node.body.type === AST_NODE_TYPES.BlockStatement) return;
        check(node, node.body);
      },
      ReturnStatement(node: TSESTree.ReturnStatement) {
        if (!node.argument) return;
        let fn: TSESTree.Node = node;
        while (
          fn.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
          fn.type !== AST_NODE_TYPES.FunctionExpression &&
          fn.type !== AST_NODE_TYPES.FunctionDeclaration
        )
          fn = fn.parent as TSESTree.Node;
        check(fn, node.argument);
      },
    };
  },
});
