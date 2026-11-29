/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Which Mongoose middleware a model can actually have, read from the code that
 * defines it.
 *
 * `no-bypass-middleware` asks "is there a hook this call skips?". A service file
 * never registers one: the hook lives in the schema module, which the service
 * only imports. Answering from the service file alone is why the rule fired
 * 58 times on a repository that registers no hook at all and 98 times on one
 * that registers exactly one.
 *
 * Two questions are asked here, both structural:
 *
 *  1. {@link modelOrigin}: where does this receiver's model come from? An
 *     imported binding, the type argument of an injected `Model<X>`, the
 *     argument of `@InjectModel(X.name)`, or a model built in this very file
 *     from a `new Schema(...)` the file also holds. Anything else is unknown,
 *     and unknown means the caller keeps reporting.
 *  2. {@link hooksReachableFrom}: which `pre`/`post` registrations sit in that
 *     module and every project module it imports? Read with the parser ESLint
 *     is using, cached per path and mtime. A file that cannot be resolved,
 *     read or parsed answers `null`, again meaning "unknown".
 *
 * The remaining gap is a hook registered where the graph from the model does
 * not reach: `MongooseModule.forFeatureAsync({ useFactory })` in a Nest module
 * file, or `mongoose.plugin(...)` in bootstrap code. Both import the schema,
 * not the other way round, so a model module cannot see them.
 */
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import type { TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createLRUCache,
  objectKeyName,
  propertyName,
  resolveModule,
} from '@interlace/eslint-devkit';

/** What a hook registration in a set of modules amounts to. */
export interface HookFacts {
  /** Mongoose event names a `pre`/`post` registration names. */
  readonly events: ReadonlySet<string>;
  /**
   * A registration whose event cannot be read (`schema.pre(name, fn)`), or a
   * `schema.plugin(...)`, which installs hooks of its own. Such a model may
   * have any hook.
   */
  readonly opaque: boolean;
}

/** Every event name Mongoose middleware can be registered on. */
const KNOWN_EVENTS: readonly string[] = [
  'save',
  'validate',
  'init',
  'remove',
  'updateOne',
  'updateMany',
  'deleteOne',
  'deleteMany',
  'findOneAndUpdate',
  'findOneAndDelete',
  'findOneAndReplace',
  'replaceOne',
  'insertMany',
  'bulkWrite',
  'find',
  'findOne',
  'count',
  'countDocuments',
  'estimatedDocumentCount',
  'distinct',
  'aggregate',
  'createCollection',
];

const KNOWN_EVENT_SET: ReadonlySet<string> = new Set(KNOWN_EVENTS);

interface ModuleScan {
  readonly events: ReadonlySet<string>;
  readonly opaque: boolean;
  /** Module specifiers: `import`, `export ... from`, `require()`, `import()`. */
  readonly specifiers: readonly string[];
}

interface ParserLike {
  parseForESLint?(code: string, options: object): { ast: TSESTree.Program };
  parse?(code: string, options: object): TSESTree.Program;
}

/**
 * Resolve a module specifier from a file. TypeScript's NodeNext resolution
 * requires the OUTPUT extension (`@/domain/user.model.js` names `user.model.ts`),
 * and the resolver only maps that back for relative specifiers, so an aliased
 * one is retried without its `.js`/`.mjs`/`.cjs` suffix.
 */
export function resolveSpecifier(
  specifier: string,
  fromFile: string,
): string | null {
  const direct = resolveModule(specifier, fromFile);
  if (direct !== null) return direct;
  const stripped = specifier.replace(/\.[cm]?js$/, '');
  return stripped === specifier ? null : resolveModule(stripped, fromFile);
}

/** The most modules one question may read before it gives up (answers `null`). */
export const MAX_MODULES = 250;

/** Parsed-and-scanned modules by absolute path; bounded like every module cache. */
const scans = createLRUCache<
  string,
  { mtimeMs: number; scan: ModuleScan | null }
>(512);

const SOURCE_FILE = /\.(?:[cm]?[jt]sx?)$/;

function fallbackParser(): unknown {
  try {
    return createRequire(path.join(process.cwd(), 'noop.js'))(
      '@typescript-eslint/parser',
    );
  } catch {
    return null;
  }
}

function tryParse(
  candidate: unknown,
  code: string,
  filePath: string,
): TSESTree.Program | null {
  const parser = candidate as ParserLike | null;
  if (!parser) return null;
  const options = {
    ecmaVersion: 'latest',
    sourceType: 'module',
    range: true,
    loc: true,
    filePath,
  };
  try {
    return parser.parseForESLint
      ? parser.parseForESLint(code, options).ast
      : parser.parse
        ? parser.parse(code, options)
        : null;
  } catch {
    return null;
  }
}

/** Visit every node of an AST below `root`, `parent` links excluded. */
function walk(root: TSESTree.Node, visit: (node: TSESTree.Node) => void): void {
  const stack: TSESTree.Node[] = [root];
  while (stack.length > 0) {
    const node = stack.pop() as TSESTree.Node;
    visit(node);
    for (const key of Object.keys(node)) {
      if (key === 'parent') continue;
      const value = (node as unknown as Record<string, unknown>)[key];
      if (Array.isArray(value)) {
        for (const child of value) {
          if (child && typeof (child as TSESTree.Node).type === 'string') {
            stack.push(child as TSESTree.Node);
          }
        }
      } else if (
        value &&
        typeof value === 'object' &&
        typeof (value as TSESTree.Node).type === 'string'
      ) {
        stack.push(value as TSESTree.Node);
      }
    }
  }
}

function isFunctionLike(node: TSESTree.Node | undefined): boolean {
  return (
    node?.type === AST_NODE_TYPES.FunctionExpression ||
    node?.type === AST_NODE_TYPES.ArrowFunctionExpression
  );
}

/**
 * The events one `pre`/`post` first argument names: a string, an array of them,
 * or a regular expression (matched against every event Mongoose has).
 * `null` when the argument cannot be read.
 */
function eventsOf(arg: TSESTree.Node): string[] | null {
  if (arg.type === AST_NODE_TYPES.Literal) {
    if (typeof arg.value === 'string') return [arg.value];
    if (arg.value instanceof RegExp) {
      const pattern = arg.value;
      return KNOWN_EVENTS.filter((event) => new RegExp(pattern).test(event));
    }
    return null;
  }
  if (arg.type === AST_NODE_TYPES.ArrayExpression) {
    const all: string[] = [];
    for (const element of arg.elements) {
      const names = element ? eventsOf(element) : null;
      if (names === null) return null;
      all.push(...names);
    }
    return all;
  }
  return null;
}

/** The module specifier a `require('x')` / `import('x')` names, if literal. */
function dynamicSpecifier(node: TSESTree.Node): string | null {
  if (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.Identifier &&
    node.callee.name === 'require'
  ) {
    const [first] = node.arguments;
    return first?.type === AST_NODE_TYPES.Literal &&
      typeof first.value === 'string'
      ? first.value
      : null;
  }
  if (
    node.type === AST_NODE_TYPES.ImportExpression &&
    node.source.type === AST_NODE_TYPES.Literal &&
    typeof node.source.value === 'string'
  ) {
    return node.source.value;
  }
  return null;
}

/**
 * Hook registrations and import specifiers of one parsed module.
 *
 * `schema.pre('save', fn)` and `@pre('save', fn)` (Typegoose) register a hook.
 * A first argument that is not one of Mongoose's event names is something else
 * (`router.post('/users', handler)`, `got.post(url, { json })`) and registers
 * nothing; a first argument that cannot be read, next to a function, might be
 * a hook and is recorded as opaque.
 */
export function scanModule(program: TSESTree.Program): ModuleScan {
  const events = new Set<string>();
  const specifiers: string[] = [];
  let opaque = false;

  walk(program, (node) => {
    if (
      (node.type === AST_NODE_TYPES.ImportDeclaration ||
        node.type === AST_NODE_TYPES.ExportAllDeclaration ||
        node.type === AST_NODE_TYPES.ExportNamedDeclaration) &&
      node.source?.type === AST_NODE_TYPES.Literal &&
      typeof node.source.value === 'string'
    ) {
      specifiers.push(node.source.value);
      return;
    }
    const specifier = dynamicSpecifier(node);
    if (specifier !== null) specifiers.push(specifier);

    if (node.type !== AST_NODE_TYPES.CallExpression) return;
    const callee = node.callee;
    const name =
      callee.type === AST_NODE_TYPES.MemberExpression
        ? propertyName(callee)
        : callee.type === AST_NODE_TYPES.Identifier
          ? callee.name
          : null;
    if (name === 'plugin' && callee.type === AST_NODE_TYPES.MemberExpression) {
      opaque = true;
      return;
    }
    if (name !== 'pre' && name !== 'post') return;
    const [first, ...rest] = node.arguments;
    if (
      !first ||
      !rest.some(
        (arg) => isFunctionLike(arg) || arg.type === AST_NODE_TYPES.Identifier,
      )
    ) {
      return;
    }
    const names = eventsOf(first);
    if (names === null) {
      // `x.post(path, async (req, res) => ...)` is a router; only a function
      // next to an unreadable first argument can still be a hook.
      if (rest.some(isFunctionLike)) opaque = true;
      return;
    }
    const known = names.filter((event) => KNOWN_EVENT_SET.has(event));
    for (const event of known) events.add(event);
  });

  return { events, opaque, specifiers };
}

function scanFile(filePath: string, parser: unknown): ModuleScan | null {
  const mtimeMs =
    fs.statSync(filePath, { throwIfNoEntry: false })?.mtimeMs ?? -1;
  const cached = scans.get(filePath);
  if (cached?.mtimeMs === mtimeMs) return cached.scan;
  let scan: ModuleScan | null = null;
  try {
    const code = fs.readFileSync(filePath, 'utf8');
    const program =
      tryParse(parser, code, filePath) ??
      tryParse(fallbackParser(), code, filePath);
    scan = program ? scanModule(program) : null;
  } catch {
    scan = null;
  }
  scans.set(filePath, { mtimeMs, scan });
  return scan;
}

/**
 * Hooks registered in `startFile` and every project module it imports,
 * transitively. `null` when the answer is unknown: the start file or a
 * relative import cannot be resolved or parsed, or the graph is larger than
 * {@link MAX_MODULES}.
 *
 * A bare specifier that resolves into `node_modules`, or does not resolve at
 * all, is a package. It is not followed, which is also why a hook-installing
 * package shows up only as `schema.plugin(...)` in the module that applies it.
 */
export function hooksReachableFrom(
  startFile: string,
  parser: unknown,
  maxModules: number = MAX_MODULES,
): HookFacts | null {
  const events = new Set<string>();
  let opaque = false;
  const seen = new Set<string>([startFile]);
  const queue: string[] = [startFile];
  while (queue.length > 0) {
    const file = queue.shift() as string;
    const scan = scanFile(file, parser);
    if (scan === null) return null;
    for (const event of scan.events) events.add(event);
    opaque = opaque || scan.opaque;
    for (const specifier of scan.specifiers) {
      if (specifier.startsWith('node:')) continue;
      const resolved = resolveSpecifier(specifier, file);
      if (resolved === null) {
        // A relative import that points nowhere hides a module: unknown.
        if (specifier.startsWith('.')) return null;
        continue;
      }
      if (
        resolved.includes(`${path.sep}node_modules${path.sep}`) ||
        !SOURCE_FILE.test(resolved) ||
        resolved.endsWith('.d.ts') ||
        seen.has(resolved)
      ) {
        continue;
      }
      if (seen.size >= maxModules) return null;
      seen.add(resolved);
      queue.push(resolved);
    }
  }
  return { events, opaque };
}

/** `a as B`, `a!`, `a?.b` reduced to `a`. */
function unwrap(node: TSESTree.Node): TSESTree.Node {
  let current = node;
  for (;;) {
    if (
      current.type === AST_NODE_TYPES.TSAsExpression ||
      current.type === AST_NODE_TYPES.TSNonNullExpression ||
      current.type === AST_NODE_TYPES.TSSatisfiesExpression ||
      current.type === AST_NODE_TYPES.ChainExpression
    ) {
      current = current.expression;
      continue;
    }
    return current;
  }
}

/** The module an identifier was imported or `require`d from, if either. */
function importSource(program: TSESTree.Program, name: string): string | null {
  for (const statement of program.body) {
    if (
      statement.type === AST_NODE_TYPES.ImportDeclaration &&
      statement.importKind !== 'type' &&
      statement.specifiers.some((s) => s.local.name === name)
    ) {
      return statement.source.value;
    }
    if (statement.type !== AST_NODE_TYPES.VariableDeclaration) continue;
    for (const declarator of statement.declarations) {
      const init = declarator.init ? unwrap(declarator.init) : null;
      const specifier = init ? dynamicSpecifier(unwrapAwait(init)) : null;
      if (specifier === null) continue;
      if (declarator.id.type === AST_NODE_TYPES.Identifier) {
        if (declarator.id.name === name) return specifier;
      } else if (declarator.id.type === AST_NODE_TYPES.ObjectPattern) {
        for (const property of declarator.id.properties) {
          if (
            property.type === AST_NODE_TYPES.Property &&
            property.value.type === AST_NODE_TYPES.Identifier &&
            property.value.name === name
          ) {
            return specifier;
          }
        }
      }
    }
  }
  return null;
}

function unwrapAwait(node: TSESTree.Node): TSESTree.Node {
  return node.type === AST_NODE_TYPES.AwaitExpression
    ? unwrap(node.argument)
    : node;
}

/** `X` out of `X`, `X.name` (the `@InjectModel(X.name)` spelling). */
function modelClassName(arg: TSESTree.Node | undefined): string | null {
  if (!arg) return null;
  if (arg.type === AST_NODE_TYPES.Identifier) return arg.name;
  if (
    arg.type === AST_NODE_TYPES.MemberExpression &&
    arg.object.type === AST_NODE_TYPES.Identifier &&
    propertyName(arg) === 'name'
  ) {
    return arg.object.name;
  }
  return null;
}

/** `X` out of the annotation `Model<X>` (or `Model<X, ...>`, `mongoose.Model<X>`). */
function annotatedModelName(
  annotation: TSESTree.TSTypeAnnotation | undefined,
): string | null {
  const type = annotation?.typeAnnotation;
  if (type?.type !== AST_NODE_TYPES.TSTypeReference) return null;
  const first = type.typeArguments?.params[0];
  return first?.type === AST_NODE_TYPES.TSTypeReference &&
    first.typeName.type === AST_NODE_TYPES.Identifier
    ? first.typeName.name
    : null;
}

/** The class member or constructor parameter property named `member`. */
function classMemberModel(
  classBody: TSESTree.ClassBody,
  member: string,
): string | null {
  const fromDecorators = (
    decorators: readonly TSESTree.Decorator[],
  ): string | null => {
    for (const decorator of decorators) {
      const expression = decorator.expression;
      if (
        expression.type === AST_NODE_TYPES.CallExpression &&
        expression.callee.type === AST_NODE_TYPES.Identifier &&
        expression.callee.name === 'InjectModel'
      ) {
        const named = modelClassName(expression.arguments[0]);
        if (named !== null) return named;
      }
    }
    return null;
  };

  for (const element of classBody.body) {
    if (
      element.type === AST_NODE_TYPES.PropertyDefinition &&
      objectKeyName(element) === member
    ) {
      return (
        fromDecorators(element.decorators) ??
        annotatedModelName(element.typeAnnotation)
      );
    }
    if (
      element.type === AST_NODE_TYPES.MethodDefinition &&
      element.kind === 'constructor'
    ) {
      for (const param of element.value.params) {
        if (
          param.type === AST_NODE_TYPES.TSParameterProperty &&
          param.parameter.type === AST_NODE_TYPES.Identifier &&
          param.parameter.name === member
        ) {
          return (
            fromDecorators(param.decorators) ??
            annotatedModelName(param.parameter.typeAnnotation)
          );
        }
      }
    }
  }
  return null;
}

function enclosingClassBody(node: TSESTree.Node): TSESTree.ClassBody | null {
  let current: TSESTree.Node | undefined = node.parent;
  while (current) {
    if (current.type === AST_NODE_TYPES.ClassBody) return current;
    current = current.parent;
  }
  return null;
}

/** Where a call's model comes from, as far as this file says. */
export type ModelOrigin =
  /** An imported binding: read the module at `specifier`. */
  | { readonly kind: 'module'; readonly specifier: string }
  /** `mongoose.model(name, schema)` in this file, `schema` a `new Schema` here. */
  | { readonly kind: 'file' }
  | null;

/** Whether `name` is bound in this file to a `new Schema(...)` construction. */
function isInFileSchema(program: TSESTree.Program, name: string): boolean {
  let found = false;
  walk(program, (node) => {
    if (
      node.type === AST_NODE_TYPES.VariableDeclarator &&
      node.id.type === AST_NODE_TYPES.Identifier &&
      node.id.name === name &&
      node.init?.type === AST_NODE_TYPES.NewExpression
    ) {
      const callee = node.init.callee;
      const constructed =
        callee.type === AST_NODE_TYPES.Identifier
          ? callee.name
          : callee.type === AST_NODE_TYPES.MemberExpression
            ? propertyName(callee)
            : null;
      if (constructed === 'Schema') found = true;
    }
  });
  return found;
}

/** `const X = mongoose.model('X', schema)` with a `new Schema` bound in this file. */
function isInFileModel(program: TSESTree.Program, name: string): boolean {
  let found = false;
  walk(program, (node) => {
    if (
      node.type === AST_NODE_TYPES.VariableDeclarator &&
      node.id.type === AST_NODE_TYPES.Identifier &&
      node.id.name === name &&
      node.init?.type === AST_NODE_TYPES.CallExpression &&
      node.init.callee.type === AST_NODE_TYPES.MemberExpression &&
      propertyName(node.init.callee) === 'model'
    ) {
      const schema = node.init.arguments[1];
      if (
        schema?.type === AST_NODE_TYPES.Identifier &&
        isInFileSchema(program, schema.name)
      ) {
        found = true;
      }
    }
  });
  return found;
}

/**
 * Where the model behind `receiver` (the object of a `receiver.updateOne(...)`
 * call) is defined: the import its identifier came from, the `X` of an injected
 * `Model<X>` / `@InjectModel(X.name)` member, or this file.
 */
export function modelOrigin(
  receiverNode: TSESTree.Node,
  program: TSESTree.Program,
): ModelOrigin {
  const receiver = unwrap(receiverNode);
  let name: string | null = null;
  if (receiver.type === AST_NODE_TYPES.Identifier) {
    name = receiver.name;
    if (isInFileModel(program, name)) return { kind: 'file' };
  } else if (
    receiver.type === AST_NODE_TYPES.MemberExpression &&
    receiver.object.type === AST_NODE_TYPES.ThisExpression
  ) {
    const member = propertyName(receiver);
    const body = enclosingClassBody(receiver);
    name = body && member ? classMemberModel(body, member) : null;
  }
  if (name === null) return null;
  const specifier = importSource(program, name);
  return specifier === null ? null : { kind: 'module', specifier };
}

/** Hooks registered in this file alone (for a model built in this file). */
export function hooksInFile(program: TSESTree.Program): HookFacts {
  const { events, opaque } = scanModule(program);
  return { events, opaque };
}
