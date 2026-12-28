/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/** Shared by the `no-invalid-*` rules: what the source proves about a value. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  followConst,
  formatLLMMessage,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  MessageIcons,
  propertyName,
  objectKeyName,
  staticString,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type SourceCode = Readonly<TSESLint.SourceCode>;
export type Primitive = string | number | boolean | null | undefined;

export const RULE_DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules';

export function message(
  rule: string,
  issueName: string,
  description: string,
  fix: string,
): string {
  return formatLLMMessage({
    icon: MessageIcons.WARNING,
    issueName,
    description,
    severity: 'MEDIUM',
    fix,
    documentationLink: `${RULE_DOCS}/${rule}.md`,
  });
}

/** A name that resolves to no declaration in the file. */
export function isGlobalName(
  node: TSESTree.Identifier,
  sc: SourceCode,
): boolean {
  const variable = variableOf(node, sc);
  return !variable || variable.defs.length === 0;
}

/** `name` or `globalThis.name`, unshadowed. */
export function isGlobalNamed(
  node: TSESTree.Node,
  name: string,
  sc: SourceCode,
): boolean {
  const n = unwrapTypeSyntax(node);
  if (n.type === AST_NODE_TYPES.MemberExpression)
    return (
      propertyName(n) === name && isGlobalNamed(n.object, 'globalThis', sc)
    );
  return (
    n.type === AST_NODE_TYPES.Identifier &&
    n.name === name &&
    isGlobalName(n, sc)
  );
}

/** The primitive an expression certainly evaluates to, wrapped so `undefined` is a value. */
/**
 * `followConst`, restricted to what the source proves at this point: a `const`
 * declared before the use. A `let`, a `var` and a forward reference stay unknown.
 */
export function followDeclaredConst(
  node: TSESTree.Node,
  sc: SourceCode,
): TSESTree.Node {
  const current = unwrapTypeSyntax(node);
  if (current.type !== AST_NODE_TYPES.Identifier) return current;
  const [def, second] = variableOf(current, sc)?.defs ?? [];
  if (
    second ||
    def?.type !== 'Variable' ||
    def.parent.kind !== 'const' ||
    def.node.range[1] > current.range[0]
  )
    return current;
  const next = followConst(current, sc, 1);
  return next === current ? current : followDeclaredConst(next, sc);
}
export function primitiveOf(
  node: TSESTree.Node,
  sc: SourceCode,
): { value: Primitive } | undefined {
  const n = unwrapTypeSyntax(followDeclaredConst(unwrapTypeSyntax(node), sc));
  const text = staticString(n);
  if (text !== null) return { value: text };
  if (n.type === AST_NODE_TYPES.Literal) {
    // spelling: non-string primitives; regex and bigint literals are not options
    // `raw`, not `value`: an unsupported regex literal also has a `null` value.
    return n.raw === 'null' ||
      typeof n.value === 'number' ||
      typeof n.value === 'boolean'
      ? { value: n.value as Primitive }
      : undefined;
  }
  if (n.type === AST_NODE_TYPES.Identifier)
    return n.name === 'undefined' && isGlobalName(n, sc)
      ? { value: undefined }
      : undefined;
  if (n.type !== AST_NODE_TYPES.UnaryExpression) return undefined;
  if (n.operator === 'void') return { value: undefined };
  const inner = primitiveOf(n.argument, sc);
  return n.operator === '-' && typeof inner?.value === 'number'
    ? { value: -inner.value }
    : undefined;
}

export interface Options {
  /** Properties whose value nothing later in the literal can replace. */
  props: Map<string, TSESTree.Property>;
  /** No spread, unknown key or prototype: an absent name really is absent. */
  complete: boolean;
}

/** An inline object literal. Objects held in variables can be mutated, so they are not read. */
export function readObject(
  node: TSESTree.Node | undefined,
): Options | undefined {
  if (!node) return undefined;
  const n = unwrapTypeSyntax(node);
  if (n.type !== AST_NODE_TYPES.ObjectExpression) return undefined;
  const props = new Map<string, TSESTree.Property>();
  let complete = true;
  for (const p of n.properties) {
    const name = p.type !== AST_NODE_TYPES.Property ? null : objectKeyName(p);
    if (p.type !== AST_NODE_TYPES.Property || name === null) {
      props.clear();
      complete = false;
    } else if (name === '__proto__' && !p.computed && !p.shorthand) {
      complete = false;
    } else props.set(name, p);
  }
  return { props, complete };
}

/** The declared name of the node's type, when the program has types. */
export function typeName(
  context: TSESLint.RuleContext<string, readonly unknown[]>,
  node: TSESTree.Node,
): string | undefined {
  if (!hasParserServices(context)) return undefined;
  const type = getTypeOfNode(node, getParserServices(context));
  return type.getNonNullableType().getSymbol()?.getName();
}

export type Constant = { value: Primitive | bigint } | undefined;

/** An expression still to evaluate, or how to combine the ones just evaluated. */
type Step =
  | TSESTree.Node
  | {
      count: number;
      combine: (values: Constant[]) => Constant | TSESTree.Node;
    };

const isNode = (step: Step | Constant): step is TSESTree.Node =>
  !!step && 'type' in step;
const GLOBAL_CONSTANTS: ReadonlyMap<string, Primitive> = new Map([
  ['undefined', undefined],
  ['NaN', Number.NaN],
  ['Infinity', Number.POSITIVE_INFINITY],
]);

function joined(values: Constant[]): Constant {
  return values.every(Boolean)
    ? { value: values.map((v) => String(v!.value)).join('') }
    : undefined;
}

function plus([left, right]: Constant[]): Constant {
  if (!left || !right) return undefined;
  if (typeof left.value === 'string' || typeof right.value === 'string')
    return joined([left, right]);
  return typeof left.value === 'number' && typeof right.value === 'number'
    ? { value: left.value + right.value }
    : undefined;
}

function signed(operator: string, inner: Constant): Constant {
  if (!inner) return undefined;
  if (operator === '!') return { value: !inner.value };
  if (operator === '-' && typeof inner.value === 'bigint')
    return { value: -inner.value };
  if ((operator !== '-' && operator !== '+') || typeof inner.value === 'bigint')
    return undefined;
  const number = Number(inner.value);
  return { value: operator === '-' ? -number : number };
}

/** One level of an expression: its value, or the operands it needs. */
function expand(
  node: TSESTree.Node,
  sc: SourceCode,
): { operands: Step[] } | { constant: Constant } {
  switch (node.type) {
    case AST_NODE_TYPES.Literal:
      return {
        constant:
          'regex' in node && node.regex
            ? undefined
            : { value: node.value as Primitive | bigint },
      };
    case AST_NODE_TYPES.Identifier:
      return {
        constant:
          GLOBAL_CONSTANTS.has(node.name) && isGlobalName(node, sc)
            ? { value: GLOBAL_CONSTANTS.get(node.name) }
            : undefined,
      };
    case AST_NODE_TYPES.TemplateLiteral: {
      const combine = (values: Constant[]): Constant =>
        joined(
          node.quasis.flatMap((quasi, i) => [
            { value: quasi.value.cooked },
            ...values.slice(i, i + 1),
          ]),
        );
      return {
        operands: [
          ...node.expressions,
          { count: node.expressions.length, combine },
        ],
      };
    }
    case AST_NODE_TYPES.BinaryExpression:
      return node.operator === '+'
        ? { operands: [node.left, node.right, { count: 2, combine: plus }] }
        : { constant: undefined };
    case AST_NODE_TYPES.UnaryExpression:
      return node.operator === 'void'
        ? { constant: { value: undefined } }
        : {
            operands: [
              node.argument,
              { count: 1, combine: ([v]) => signed(node.operator, v) },
            ],
          };
    case AST_NODE_TYPES.ConditionalExpression:
      return {
        operands: [
          node.test,
          {
            count: 1,
            combine: ([test]) =>
              test
                ? test.value
                  ? node.consequent
                  : node.alternate
                : undefined,
          },
        ],
      };
    case AST_NODE_TYPES.LogicalExpression: {
      const combine = ([left]: Constant[]): Constant | TSESTree.Node => {
        if (!left) return undefined;
        const takesRight =
          node.operator === '??'
            ? left.value == null
            : !left.value === (node.operator === '||');
        return takesRight ? node.right : left;
      };
      return { operands: [node.left, { count: 1, combine }] };
    }
    case AST_NODE_TYPES.CallExpression:
      // `Object.freeze(primitive)` returns its argument.
      return node.arguments[0] &&
        node.callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(node.callee) === 'freeze' &&
        isGlobalNamed(node.callee.object, 'Object', sc)
        ? { operands: [node.arguments[0]] }
        : { constant: undefined };
    default:
      return { constant: undefined };
  }
}

/**
 * The primitive an expression certainly evaluates to, through `const`s, `+`,
 * templates and constant conditions. Iterative, with a budget, so a long chain
 * neither overflows the stack nor doubles forever.
 */
export function constantOf(node: TSESTree.Node, sc: SourceCode): Constant {
  const todo: Step[] = [node];
  const values: Constant[] = [];
  for (let budget = 500; todo.length > 0 && budget > 0; budget--) {
    const step = todo.pop()!;
    if (isNode(step)) {
      const next = expand(unwrapTypeSyntax(followDeclaredConst(step, sc)), sc);
      if ('constant' in next) values.push(next.constant);
      else todo.push(...next.operands.reverse());
    } else {
      const result = step.combine(
        values.splice(values.length - step.count, step.count),
      );
      if (isNode(result)) todo.push(result);
      else values.push(result);
    }
  }
  return todo.length > 0 ? undefined : values[0];
}

/** `a.b`, `a['b']`, `a['b' + '']` and `a[constant]`. */
export function memberName(
  node: TSESTree.MemberExpression,
  sc: SourceCode,
): string | undefined {
  if (!node.computed) return propertyName(node) ?? undefined;
  const value = constantOf(node.property, sc)?.value;
  return typeof value === 'string' ? value : undefined;
}

/**
 * `readObject` with computed keys resolved: `[key]`, `[0]`, `[Symbol.iterator]`.
 * A `__proto__() {}` method is an own property, not the prototype.
 */
export function readResolvedObject(
  node: TSESTree.Node,
  sc: SourceCode,
): Options | undefined {
  const n = unwrapTypeSyntax(node);
  if (n.type !== AST_NODE_TYPES.ObjectExpression) return undefined;
  const props = new Map<string, TSESTree.Property>();
  let complete = true;
  for (const p of n.properties) {
    let name: string | null = null;
    if (p.type === AST_NODE_TYPES.Property) {
      if (!p.computed) name = objectKeyName(p);
      else if (
        p.key.type === AST_NODE_TYPES.MemberExpression &&
        isGlobalNamed(p.key.object, 'Symbol', sc)
      )
        name = `Symbol.${propertyName(p.key)}`;
      else {
        const key = constantOf(p.key, sc);
        if (key) name = String(key.value);
      }
    }
    if (p.type !== AST_NODE_TYPES.Property || name === null) {
      props.clear();
      complete = false;
    } else if (
      name === '__proto__' &&
      !p.computed &&
      !p.shorthand &&
      !p.method
    ) {
      // Only a `null` prototype adds no fields.
      if (!(p.value.type === AST_NODE_TYPES.Literal && p.value.value === null))
        complete = false;
    } else props.set(name, p);
  }
  return { props, complete };
}

const URL_MODULES = new Set(['url', 'node:url']);

/** Is this binding `URL` imported from Node's `url` module? */
export function isImportedUrl(node: TSESTree.Node, sc: SourceCode): boolean {
  if (node.type !== AST_NODE_TYPES.Identifier) return false;
  const def = variableOf(node, sc)?.defs[0];
  return (
    def?.type === 'ImportBinding' &&
    def.node.type === AST_NODE_TYPES.ImportSpecifier &&
    (def.node.imported as TSESTree.Identifier).name === 'URL' &&
    URL_MODULES.has((def.parent as TSESTree.ImportDeclaration).source.value)
  );
}

/**
 * The global type names an annotation can be, through local aliases and
 * `| null | undefined`. `undefined` when any member is something else.
 */
export function annotatedTypes(
  annotation: TSESTree.TypeNode,
  sc: SourceCode,
): string[] | undefined {
  const todo: TSESTree.TypeNode[] = [annotation];
  const seen = new Set<TSESTree.TypeNode>();
  const names: string[] = [];
  while (todo.length > 0) {
    const type = todo.pop()!;
    if (
      seen.has(type) ||
      type.type === AST_NODE_TYPES.TSNullKeyword ||
      type.type === AST_NODE_TYPES.TSUndefinedKeyword
    )
      continue;
    seen.add(type);
    if (type.type === AST_NODE_TYPES.TSUnionType) todo.push(...type.types);
    else if (type.type === AST_NODE_TYPES.TSImportType) {
      const source = (type as unknown as { source?: TSESTree.Literal }).source
        ?.value;
      const qualifier = type.qualifier as TSESTree.Identifier | null;
      if (!URL_MODULES.has(String(source)) || qualifier?.name !== 'URL')
        return undefined;
      names.push('URL');
    } else if (
      type.type === AST_NODE_TYPES.TSTypeReference &&
      type.typeName.type === AST_NODE_TYPES.Identifier
    ) {
      const def = variableOf(type.typeName, sc)?.defs[0];
      if (!def) names.push(type.typeName.name);
      else if (def.node.type === AST_NODE_TYPES.TSTypeAliasDeclaration)
        todo.push(def.node.typeAnnotation);
      else if (isImportedUrl(type.typeName, sc)) names.push('URL');
      else return undefined;
    } else return undefined;
  }
  return names.length > 0 ? names : undefined;
}

/** The type written on the declaration of an identifier. */
export function annotationOf(
  node: TSESTree.Node,
  sc: SourceCode,
): TSESTree.TypeNode | undefined {
  if (node.type !== AST_NODE_TYPES.Identifier) return undefined;
  const name = variableOf(node, sc)?.defs[0]?.name as
    | TSESTree.Identifier
    | undefined;
  return name?.typeAnnotation?.typeAnnotation;
}
