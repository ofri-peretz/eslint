/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: prefer-native-lodash-alternative
 *
 * Reports a lodash or underscore call that the language already covers. The
 * callee is followed back to the package it was imported or required from, so
 * a method that merely shares the name is never read. Methods that also accept
 * objects are reported only when the collection is provably an array or a
 * string (a literal, or a type when the parser provides one).
 */
import {
  createRule,
  formatLLMMessage,
  getParserServices,
  hasParserServices,
  MessageIcons,
  propertyName,
  resolveModuleBinding,
} from '@interlace/eslint-devkit';
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import type * as ts from 'typescript';

type MessageIds = 'preferNative';
type Shape = 'array' | 'string' | undefined;

interface Alternative {
  /** First ECMAScript year (or edition) that has the native form. */
  since: number;
  native: string;
  /** The lodash form also takes objects: the collection must be proven. */
  needsShape?: boolean;
  /** The second argument may be a lodash shorthand, which natives reject. */
  takesIteratee?: boolean;
}

const array = (name: string, since = 5): Alternative => ({
  since,
  native: `Array.prototype.${name}()`,
});
const collection = (name: string, since = 5): Alternative => ({
  ...array(name, since),
  needsShape: true,
  takesIteratee: true,
});
const includes: Alternative = {
  since: 2016,
  native: 'Array.prototype.includes()',
  needsShape: true,
};

/**
 * @protocol-constant lodash and underscore method names and the ECMAScript
 * member that replaces each: published APIs, not a project vocabulary.
 */
const ALTERNATIVES = new Map<string, Alternative>(
  Object.entries({
    assign: { since: 2015, native: 'Object.assign()' },
    concat: array('concat'),
    contains: includes,
    drop: { since: 5, native: 'array.slice(n)' },
    dropRight: { since: 5, native: 'array.slice(0, -n)' },
    entries: { since: 2017, native: 'Object.entries()' },
    every: collection('every'),
    extendOwn: { since: 2015, native: 'Object.assign()' },
    fill: array('fill', 2015),
    filter: collection('filter'),
    find: collection('find', 2015),
    findIndex: collection('findIndex', 2015),
    flatten: array('flat', 2019),
    includes,
    indexOf: array('indexOf'),
    isArray: { since: 5, native: 'Array.isArray()' },
    isInteger: { since: 2015, native: 'Number.isInteger()' },
    join: array('join'),
    keys: { since: 5, native: 'Object.keys()' },
    lastIndexOf: array('lastIndexOf'),
    map: collection('map'),
    pairs: { since: 2017, native: 'Object.entries()' },
    reduce: collection('reduce'),
    reduceRight: collection('reduceRight'),
    reverse: array('reverse'),
    slice: array('slice'),
    some: collection('some'),
    takeRight: { since: 5, native: 'array.slice(-n)' },
    toPairs: { since: 2017, native: 'Object.entries()' },
    uniq: { since: 2015, native: '[...new Set(values)]' },
    values: { since: 2017, native: 'Object.values()' },
  } satisfies Record<string, Alternative>),
);

/** `require('lodash.isarray')(x)` spells the method in lower case. */
const BY_LOWER_CASE = new Map(
  [...ALTERNATIVES.keys()].map((name) => [name.toLowerCase(), name]),
);

const MODULES: Record<string, string> = {
  lodash: 'lodash',
  'lodash-es': 'lodash-es',
  underscore: 'underscore.js',
};

export const preferNativeLodashAlternative = createRule<[], MessageIds>({
  name: 'prefer-native-lodash-alternative',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-import-next/docs/rules/prefer-native-lodash-alternative.md',
      description:
        'Disallow lodash and underscore calls that have a native equivalent',
    },
    messages: {
      preferNative: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Native alternative available',
        description: 'Use {{native}} instead of {{library}} `{{method}}`.',
        severity: 'LOW',
        fix: 'Call the native form and drop the import',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-import-next/docs/rules/prefer-native-lodash-alternative.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    function variableOf(node: TSESTree.Identifier) {
      let scope: TSESLint.Scope.Scope | null =
        context.sourceCode.getScope(node);
      while (scope && !scope.set.has(node.name)) scope = scope.upper;
      return scope?.set.get(node.name);
    }

    /** The import that declares the callee's root name, if one does. */
    function importOf(node: TSESTree.Node) {
      let root = node;
      while (root.type === 'MemberExpression') root = root.object;
      if (root.type !== 'Identifier') return undefined;
      const def = variableOf(root)?.defs[0];
      return def?.type === 'ImportBinding' ? def : undefined;
    }

    /** `import type` is erased: it gives no value to call. */
    function isTypeOnly(node: TSESTree.Node): boolean {
      const def = importOf(node);
      if (!def) return false;
      return (
        ('importKind' in def.parent && def.parent.importKind === 'type') ||
        ('importKind' in def.node && def.node.importKind === 'type')
      );
    }

    /** Follow bindings that are assigned once. */
    function resolveValue(node: TSESTree.Node): TSESTree.Node {
      const seen = new Set<TSESTree.Node>();
      let current = node;
      while (current.type === 'Identifier' && !seen.has(current)) {
        seen.add(current);
        const variable = variableOf(current);
        const def = variable?.defs[0];
        if (
          !variable ||
          variable.defs.length !== 1 ||
          def?.type !== 'Variable' ||
          !def.node.init ||
          def.node.id.type !== 'Identifier' ||
          variable.references.some((ref) => ref.isWrite() && !ref.init)
        ) {
          break;
        }
        current = def.node.init;
      }
      return current;
    }

    function typedShape(node: TSESTree.Node): Shape {
      if (!hasParserServices(context)) return undefined;
      const services = getParserServices(context);
      // `hasParserServices` above guarantees a program.
      const checker = (services.program as ts.Program).getTypeChecker();
      const type = checker.getTypeAtLocation(
        services.esTreeNodeToTSNodeMap.get(node),
      );
      const shapes = new Set<Shape | 'opaque'>();
      for (const part of type.isUnion() ? type.types : [type]) {
        const name = checker.typeToString(
          checker.getBaseTypeOfLiteralType(part),
        );
        if (name === 'any' || name === 'unknown') shapes.add('opaque');
        else if (name === 'string') shapes.add('string');
        else if (checker.isArrayType(part) || checker.isTupleType(part)) {
          shapes.add('array');
        } else shapes.add('opaque');
      }
      const [only] = shapes;
      return shapes.size === 1 && only !== 'opaque' ? only : undefined;
    }

    function shapeOf(node: TSESTree.Node): Shape {
      if (node.type === 'ArrayExpression') return 'array';
      if (node.type === 'TemplateLiteral') return 'string';
      if (node.type === 'Literal' && typeof node.value === 'string') {
        return 'string';
      }
      return typedShape(node);
    }

    function isRegExp(node: TSESTree.Node): boolean {
      const value = resolveValue(node);
      if (value.type === 'Literal') return 'regex' in value;
      return (
        (value.type === 'NewExpression' || value.type === 'CallExpression') &&
        value.callee.type === 'Identifier' &&
        value.callee.name === 'RegExp'
      );
    }

    /** A property name, object or array in iteratee position is a shorthand. */
    function isFunctionLike(node: TSESTree.Node | undefined): boolean {
      if (!node || node.type === 'SpreadElement') return false;
      return ![
        'ArrayExpression',
        'Literal',
        'ObjectExpression',
        'TemplateLiteral',
      ].includes(resolveValue(node).type);
    }

    /** The native form for this call, or `undefined` when it is not equivalent. */
    function nativeFor(
      method: string,
      args: TSESTree.CallExpressionArgument[],
    ): string | undefined {
      const alternative = ALTERNATIVES.get(method)!;
      // ESLint passes the year (6 is already 2015); 5 and below stay as written.
      const year = context.languageOptions?.ecmaVersion as number;
      if (year < alternative.since) return undefined;
      if (!alternative.needsShape) return alternative.native;

      const [first, second] = args;
      if (!first || first.type === 'SpreadElement') return undefined;
      const shape = shapeOf(first);
      if (shape === 'string') {
        return alternative === includes &&
          second?.type !== 'SpreadElement' &&
          !(second && isRegExp(second))
          ? 'String.prototype.includes()'
          : undefined;
      }
      if (shape !== 'array') return undefined;
      if (alternative.takesIteratee && !isFunctionLike(second)) {
        return undefined;
      }
      return alternative.native;
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        const isMember = callee.type === 'MemberExpression';
        if (isMember && propertyName(callee) === null) {
          return;
        }
        const binding = resolveModuleBinding(
          callee,
          context.sourceCode.getScope(node),
        );
        if (!binding) return;
        const parts = [...binding.module.split(/[./]/), ...binding.path];
        // `import { default as _ }` is the default import.
        const specifier = importOf(callee)?.node;
        if (
          specifier?.type === 'ImportSpecifier' &&
          'name' in specifier.imported &&
          specifier.imported.name === 'default'
        ) {
          parts.splice(parts.indexOf('default'), 1);
        }
        const [library, spelled] = parts;
        if (parts.length !== 2 || !Object.hasOwn(MODULES, library!)) return;
        const method = isMember
          ? spelled!
          : BY_LOWER_CASE.get(spelled!.toLowerCase());
        if (!method || !ALTERNATIVES.has(method) || isTypeOnly(callee)) return;
        const native = nativeFor(method, node.arguments);
        if (!native) return;
        context.report({
          node: isMember ? callee.property : callee,
          messageId: 'preferNative',
          data: { native, library: MODULES[library!]!, method },
        });
      },
    };
  },
});
