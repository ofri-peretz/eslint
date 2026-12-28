/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * What silences `no-ssrf`: a check on the value that reaches the call, or a
 * fixed origin with every untrusted value encoded behind it.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  isModuleBinding,
  objectKeyName,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import {
  bindingInit,
  constLiteralOf,
  findVariable,
} from '../../utils/provenance';

type Carries = (node: TSESTree.Node) => boolean;

// Function names that indicate URL validation
const VALIDATION_FUNCTION_NAMES = new Set([
  'validateUrl',
  'validateURL',
  'isValidUrl',
  'isSafeUrl',
  'isAllowed',
  'isValidURL',
  'checkUrl',
  'checkURL',
  'sanitizeUrl',
  'sanitizeURL',
]);

const CHECK_METHODS = new Set([
  'includes',
  'has',
  'startsWith',
  'test',
  'some',
]);

const HOST_PROPERTIES = new Set(['hostname', 'host', 'origin']);

/** Global converters: calling one in a condition checks nothing. */
const CONVERSIONS = new Set([
  'String',
  'Boolean',
  'Number',
  'parseInt',
  'parseFloat',
  'encodeURI',
  'encodeURIComponent',
  'decodeURIComponent',
]);

/** A scheme and a complete host: nothing appended after this can move them. */
const FIXED_ORIGIN = /^https?:\/\/[^/?#\\]+[/?#]/i;

const FUNCTION_TYPES = new Set<string>([
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
]);

const EXIT_TYPES = new Set<string>([
  AST_NODE_TYPES.ReturnStatement,
  AST_NODE_TYPES.ThrowStatement,
  AST_NODE_TYPES.ContinueStatement,
  AST_NODE_TYPES.BreakStatement,
]);

function childNodes(node: TSESTree.Node): TSESTree.Node[] {
  return Object.entries(node)
    .filter(([key]) => key !== 'parent')
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter(
      (value): value is TSESTree.Node =>
        typeof value?.type === 'string' && value !== null,
    );
}

/** `some(node)`, without entering functions the statement only declares. */
function containsInFlow(
  node: TSESTree.Node,
  found: (node: TSESTree.Node) => boolean,
): boolean {
  if (FUNCTION_TYPES.has(node.type)) return false;
  return (
    found(node) ||
    childNodes(node).some((child) => containsInFlow(child, found))
  );
}

/** The property names a destructuring takes to reach this binding. */
function destructuredPath(name: TSESTree.Node): string[] {
  const path: string[] = [];
  let current: TSESTree.Node | undefined = name.parent;
  while (current && current.type !== AST_NODE_TYPES.VariableDeclarator) {
    if (current.type === AST_NODE_TYPES.Property) {
      // An unreadable key is its own field: never the same as another one.
      path.unshift(objectKeyName(current) ?? `[${current.range[0]}]`);
    }
    current = current.parent;
  }
  return path;
}

/** Is this `new URL(…)` or `URL.parse(…)`, directly or through locals? */
function isParsedUrl(
  sourceCode: TSESLint.SourceCode,
  node: TSESTree.Node,
  depth = 0,
): boolean {
  if (depth > 8) return false;
  const bare = unwrapTypeSyntax(node);
  if (bare.type === AST_NODE_TYPES.Identifier) {
    const init = bindingInit(sourceCode, bare);
    const name = findVariable(sourceCode, bare)?.defs[0]?.name;
    return (
      init !== undefined &&
      name !== undefined &&
      destructuredPath(name).length === 0 &&
      isParsedUrl(sourceCode, init, depth + 1)
    );
  }
  if (bare.type === AST_NODE_TYPES.NewExpression) {
    return (
      bare.callee.type === AST_NODE_TYPES.Identifier &&
      bare.callee.name === 'URL'
    );
  }
  return (
    bare.type === AST_NODE_TYPES.CallExpression &&
    bare.callee.type === AST_NODE_TYPES.MemberExpression &&
    bare.callee.object.type === AST_NODE_TYPES.Identifier &&
    bare.callee.object.name === 'URL' &&
    propertyName(bare.callee) === 'parse'
  );
}

export function makeIsGuarded(
  sourceCode: TSESLint.SourceCode,
  carries: Carries,
): (call: TSESTree.CallExpression, url: TSESTree.Node) => boolean {
  const ids = new Map<TSESLint.Scope.Variable, number>();

  /**
   * The bindings and request paths an expression is made of, followed back
   * through single-definition locals: `parsed.hostname` is also
   * `req.query.u.hostname` when `parsed = new URL(req.query.u)`.
   *
   * `anyCall` follows the arguments of every call. It is on for the URL being
   * requested and off for the value being checked, where only a URL or string
   * conversion keeps the identity: `lookup(u)` is not `u`. The `href` of a
   * parsed URL is the whole URL, so it keeps the identity too.
   */
  const keys = (node: TSESTree.Node, anyCall: boolean, depth = 0): string[] => {
    if (depth > 8) return [];
    const bare = unwrapTypeSyntax(node);
    const next = (child: TSESTree.Node): string[] =>
      keys(child, anyCall, depth + 1);
    // Only the untrusted parts of the requested URL need checking.
    const parts = (children: TSESTree.Node[]): string[] => {
      const untrusted = anyCall ? children.filter(carries) : [];
      return (untrusted.length > 0 ? untrusted : children).flatMap(next);
    };

    switch (bare.type) {
      case AST_NODE_TYPES.Identifier: {
        if (constLiteralOf(sourceCode, bare) !== undefined) return [];
        const variable = findVariable(sourceCode, bare);
        if (!variable) return [bare.name];
        if (!ids.has(variable)) ids.set(variable, ids.size);
        const own = `#${ids.get(variable)}`;
        const init = bindingInit(sourceCode, bare);
        if (init === undefined) return [own];
        const path = destructuredPath(variable.defs[0].name);
        if (path.join('.') === 'href' && isParsedUrl(sourceCode, init)) {
          return [own, ...next(init)];
        }
        return [own, ...next(init).map((key) => [key, ...path].join('.'))];
      }
      case AST_NODE_TYPES.MemberExpression: {
        const name = propertyName(bare);
        const object = next(bare.object);
        const whole =
          name === null ||
          (name === 'href' && isParsedUrl(sourceCode, bare.object));
        return whole ? object : object.map((key) => `${key}.${name}`);
      }
      case AST_NODE_TYPES.CallExpression:
      case AST_NODE_TYPES.NewExpression: {
        const { callee } = bare;
        const method =
          callee.type === AST_NODE_TYPES.MemberExpression
            ? propertyName(callee)
            : null;
        const converts =
          anyCall ||
          method === 'parse' ||
          (callee.type === AST_NODE_TYPES.Identifier &&
            (callee.name === 'URL' || CONVERSIONS.has(callee.name)));
        return [
          ...(converts ? parts(bare.arguments) : []),
          ...(callee.type === AST_NODE_TYPES.MemberExpression
            ? next(callee.object)
            : []),
        ];
      }
      case AST_NODE_TYPES.TemplateLiteral:
        return parts(bare.expressions);
      case AST_NODE_TYPES.BinaryExpression:
        return parts([bare.left as TSESTree.Node, bare.right]);
      default:
        return parts(childNodes(bare));
    }
  };

  /** Is `node` `hostname` / `host` / `origin`, read or held in a local? */
  const readsHost = (node: TSESTree.Node): boolean => {
    const bare = unwrapTypeSyntax(node);
    if (bare.type === AST_NODE_TYPES.MemberExpression) {
      return HOST_PROPERTIES.has(propertyName(bare) ?? '');
    }
    if (bare.type !== AST_NODE_TYPES.Identifier) return false;
    const variable = findVariable(sourceCode, bare);
    const init = bindingInit(sourceCode, bare);
    if (!variable || init === undefined) return false;
    const taken = destructuredPath(variable.defs[0].name).at(-1);
    return taken === undefined ? readsHost(init) : HOST_PROPERTIES.has(taken);
  };

  return (call, url) => {
    const value = new Set(keys(url, true));

    /** Does any part of `node` mention the value being requested? */
    const mentions = (node: TSESTree.Node): boolean => {
      if (
        node.type === AST_NODE_TYPES.Identifier ||
        node.type === AST_NODE_TYPES.MemberExpression
      ) {
        const own = keys(node, false);
        // A key, or any path it is a property of, is one of the value's.
        const isOfValue = (key: string): boolean =>
          key
            .split('.')
            .some((_, i, path) => value.has(path.slice(0, i + 1).join('.')));
        if (own.some(isOfValue)) return true;
      }
      // A non-computed property name is not a read of the binding it spells.
      if (node.type === AST_NODE_TYPES.MemberExpression) {
        return (
          mentions(node.object) || (node.computed && mentions(node.property))
        );
      }
      if (node.type === AST_NODE_TYPES.Property) return mentions(node.value);
      return childNodes(node).some(mentions);
    };

    /**
     * Does this condition check the value? `exits` is true for a guard clause,
     * where `!==` rejects every other host; around the call it only denies one.
     */
    const checks = (
      node: TSESTree.Node,
      exits: boolean,
      depth = 0,
    ): boolean => {
      if (depth > 8) return false;
      if (node.type === AST_NODE_TYPES.Identifier) {
        const init = bindingInit(sourceCode, node);
        return init !== undefined && checks(init, exits, depth + 1);
      }
      if (node.type === AST_NODE_TYPES.CallExpression) {
        const { callee } = node;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) {
          // A predicate of the author's own, called on the value.
          const converts =
            callee.type === AST_NODE_TYPES.Identifier &&
            CONVERSIONS.has(callee.name);
          if (!converts && node.arguments.some(mentions)) return true;
        } else {
          const method = propertyName(callee) ?? '';
          if (
            (VALIDATION_FUNCTION_NAMES.has(method) &&
              node.arguments.some(mentions)) ||
            (CHECK_METHODS.has(method) &&
              (mentions(callee.object) || node.arguments.some(mentions)))
          ) {
            return true;
          }
        }
      }
      if (
        node.type === AST_NODE_TYPES.BinaryExpression &&
        (exits ? ['===', '==', '!==', '!='] : ['===', '==']).includes(
          node.operator,
        ) &&
        [node.left as TSESTree.Node, node.right].some(
          (side) => readsHost(side) && mentions(side),
        )
      ) {
        return true;
      }
      // Only a binding hop spends depth; the expression tree is finite.
      return childNodes(node).some((child) => checks(child, exits, depth));
    };

    const leaves = (branch: TSESTree.Node | null): boolean =>
      branch !== null &&
      containsInFlow(branch, (node) => EXIT_TYPES.has(node.type));

    /** A statement that stops the call from running on an unchecked value. */
    const isGuardStatement = (node: TSESTree.Node): boolean => {
      if (node.type === AST_NODE_TYPES.IfStatement) {
        return (
          (leaves(node.consequent) || leaves(node.alternate)) &&
          checks(node.test, true)
        );
      }
      if (node.type !== AST_NODE_TYPES.CallExpression) return false;
      const { callee } = node;
      if (
        callee.type === AST_NODE_TYPES.Identifier &&
        VALIDATION_FUNCTION_NAMES.has(callee.name)
      ) {
        return node.arguments.some(mentions);
      }
      const receiver =
        callee.type === AST_NODE_TYPES.MemberExpression
          ? callee.object
          : callee;
      return (
        ['assert', 'node:assert'].some((mod) =>
          isModuleBinding(receiver, sourceCode.getScope(node), mod),
        ) && node.arguments.some((argument) => checks(argument, true))
      );
    };

    // The walk starts AT the call, so a call that is itself a ternary branch
    // sees the ternary as its parent. It ends at the enclosing function.
    let current: TSESTree.Node = call;
    while (current.parent && !FUNCTION_TYPES.has(current.type)) {
      const parent: TSESTree.Node = current.parent;

      if (
        parent.type === AST_NODE_TYPES.BlockStatement ||
        parent.type === AST_NODE_TYPES.Program
      ) {
        const body: TSESTree.Node[] = parent.body;
        const index = body.indexOf(current);
        const before = body.slice(Math.max(0, index - 10), index);
        if (before.some((s) => containsInFlow(s, isGuardStatement))) {
          return true;
        }
      }

      // `ALLOWED.has(u) ? fetch(u) : null` guards exactly like the if form.
      // Either side counts: `BLOCKED.has(u) ? null : fetch(u)` guards too, and
      // a name does not say whether a list allows or blocks.
      if (
        parent.type === AST_NODE_TYPES.IfStatement ||
        parent.type === AST_NODE_TYPES.ConditionalExpression
      ) {
        if (checks(parent.test, parent.alternate === current)) return true;
      }

      current = parent;
    }
    return false;
  };
}

/**
 * `https://api.example.com/items/${encodeURIComponent(id)}`: the scheme and
 * host are literal, and nothing untrusted after them is left unencoded.
 */
export function isEncodedBehindFixedOrigin(
  sourceCode: TSESLint.SourceCode,
  node: TSESTree.Node,
  carries: Carries,
): boolean {
  const flatten = (part: TSESTree.Node): Array<string | TSESTree.Node> => {
    switch (part.type) {
      case AST_NODE_TYPES.Literal:
        return [String(part.value)];
      case AST_NODE_TYPES.TemplateLiteral:
        return part.quasis.flatMap((quasi, index) => [
          // Null only in a tagged template, which this never is.
          String(quasi.value.cooked),
          ...(index < part.expressions.length
            ? flatten(part.expressions[index])
            : []),
        ]);
      case AST_NODE_TYPES.BinaryExpression:
        return part.operator === '+'
          ? [...flatten(part.left as TSESTree.Node), ...flatten(part.right)]
          : [part];
      case AST_NODE_TYPES.Identifier: {
        const literal = constLiteralOf(sourceCode, part);
        return literal ? flatten(literal) : [part];
      }
      default:
        return [part];
    }
  };

  const isEncoded = (part: TSESTree.Node): boolean => {
    const value =
      part.type === AST_NODE_TYPES.Identifier
        ? (bindingInit(sourceCode, part) ?? part)
        : part;
    return (
      value.type === AST_NODE_TYPES.CallExpression &&
      value.callee.type === AST_NODE_TYPES.Identifier &&
      value.callee.name === 'encodeURIComponent' &&
      !findVariable(sourceCode, value.callee)?.defs.length
    );
  };

  const parts = flatten(node);
  const firstDynamic = parts.findIndex((part) => typeof part !== 'string');
  if (firstDynamic === -1) return false;
  return (
    FIXED_ORIGIN.test(parts.slice(0, firstDynamic).join('')) &&
    parts
      .slice(firstDynamic)
      .every(
        (part) => typeof part === 'string' || isEncoded(part) || !carries(part),
      )
  );
}
