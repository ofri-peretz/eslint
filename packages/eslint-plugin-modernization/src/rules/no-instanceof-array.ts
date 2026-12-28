/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-instanceof-array
 * Prefer Array.isArray() over instanceof Array, and typeof over instanceof on
 * the primitive wrappers and Function (also covers unicorn/no-instanceof-builtins).
 */
import type { TSESTree, TSESLint } from '@interlace/eslint-devkit';
import {
  createRule,
  isGlobalReference,
  propertyName,
} from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';

type MessageIds =
  'noInstanceofArray' | 'noInstanceofBuiltin' | 'noInstanceofRealm';

/**
 * Builtins whose `instanceof` is wrong for a reason the language answers
 * better (unicorn/no-instanceof-builtins, loose strategy): the primitive
 * wrappers are never an instance of their own wrapper, and a function from
 * another realm is not an instance of this realm's `Function`.
 * `Object`, `Error`, `Map`... are left alone: `instanceof` is the usual test.
 */
const BUILTIN_REPLACEMENT: Record<string, string> = {
  String: "typeof value === 'string'",
  Number: "typeof value === 'number'",
  Boolean: "typeof value === 'boolean'",
  BigInt: "typeof value === 'bigint'",
  Symbol: "typeof value === 'symbol'",
  Function: "typeof value === 'function'",
};

/**
 * The built-ins `strategy: 'strict'` adds: a value made in another realm
 * (an iframe, a vm context, a worker's structured clone) is not an instance of
 * this realm's constructor, so `instanceof` answers false for a real one.
 */
const STRICT_BUILTINS = new Set([
  'Map',
  'Set',
  'WeakMap',
  'WeakSet',
  'WeakRef',
  'Promise',
  'RegExp',
  'Date',
  'ArrayBuffer',
  'SharedArrayBuffer',
  'DataView',
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'ReferenceError',
  'EvalError',
  'URIError',
  'AggregateError',
  'Int8Array',
  'Uint8Array',
  'Uint8ClampedArray',
  'Int16Array',
  'Uint16Array',
  'Int32Array',
  'Uint32Array',
  'Float32Array',
  'Float64Array',
  'BigInt64Array',
  'BigUint64Array',
]);

export interface Options {
  /** Allow instanceof Array in specific contexts */
  allow?: string[];
  /** `loose` (default): Array and the primitive wrappers. `strict`: also the cross-realm built-ins. */
  strategy?: 'loose' | 'strict';
  /** Further global constructors to report */
  include?: string[];
  /** Global constructors never to report */
  exclude?: string[];
}

type RuleOptions = [Options?];

export const noInstanceofArray = createRule<RuleOptions, MessageIds>({
  name: 'no-instanceof-array',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
      nativeEquivalent: 'unicorn/no-instanceof-array',
    },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/no-instanceof-array.md',
      description:
        'Prefer Array.isArray() over instanceof Array, and typeof over instanceof String/Number/Boolean/BigInt/Symbol/Function',
    },
    hasSuggestions: false,
    messages: {
      noInstanceofArray: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Instanceof Array Check',
        description:
          'instanceof Array fails across realms - use Array.isArray() instead',
        severity: 'MEDIUM',
        fix: 'Replace "value instanceof Array" with "Array.isArray(value)" for cross-realm compatibility',
        documentationLink:
          'https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-instanceof-array.md',
      }),
      noInstanceofRealm: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Instanceof on a built-in',
        description:
          '`instanceof` is false for a value built in another realm (iframe, vm context, worker)',
        severity: 'MEDIUM',
        fix: 'Use a brand check (`Error.isError`, `Object.prototype.toString.call`) or accept the realm limit and exclude the constructor',
        documentationLink:
          'https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-instanceof-builtins.md',
      }),
      noInstanceofBuiltin: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Instanceof on a primitive wrapper or Function',
        description:
          '`instanceof` is false for a primitive (`"a" instanceof String`) and for a function from another realm',
        severity: 'MEDIUM',
        fix: 'Use `typeof value === "string"` (or number, boolean, bigint, symbol, function)',
        documentationLink:
          'https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-instanceof-builtins.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          allow: {
            type: 'array',
            items: { type: 'string' },
            default: [],
          },
          strategy: {
            type: 'string',
            enum: ['loose', 'strict'],
            default: 'loose',
          },
          include: { type: 'array', items: { type: 'string' }, default: [] },
          exclude: { type: 'array', items: { type: 'string' }, default: [] },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ allow: [], strategy: 'loose', include: [], exclude: [] }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let allowedContexts: Set<string>;
    let strict = false;
    let include = new Set<string>();
    let exclude = new Set<string>();

    /**
     * Is this the built-in `Array` constructor? Decided by binding, not by the
     * name: an `Array` the file declares itself (effect's `Array` module, a
     * parameter, a local class) is not the global, and testing against it says
     * nothing about realms. `globalThis.Array` is the same global, spelled out.
     */
    function builtinName(node: TSESTree.Node): string | undefined {
      if (node.type === 'Identifier') {
        return isGlobalReference(node, context.sourceCode)
          ? node.name
          : undefined;
      }
      if (
        node.type === 'MemberExpression' &&
        node.object.type === 'Identifier' &&
        node.object.name === 'globalThis' &&
        isGlobalReference(node.object, context.sourceCode)
      ) {
        return propertyName(node) ?? undefined;
      }
      return undefined;
    }

    function messageFor(
      node: TSESTree.BinaryExpression,
    ): MessageIds | undefined {
      if (node.operator !== 'instanceof') return undefined;
      const name = builtinName(node.right);
      if (!name || exclude.has(name)) return undefined;
      if (name === 'Array') return 'noInstanceofArray';
      if (Object.hasOwn(BUILTIN_REPLACEMENT, name))
        return 'noInstanceofBuiltin';
      if (include.has(name) || (strict && STRICT_BUILTINS.has(name)))
        return 'noInstanceofRealm';
      return undefined;
    }

    function isInAllowedContext(): boolean {
      // Check if we're in an allowed context
      // This is a simple implementation - could be extended for more complex cases
      for (const allowedContext of allowedContexts) {
        // For now, just check if the context string appears anywhere in the source
        const sourceText = context.sourceCode.getText();
        if (sourceText.includes(allowedContext)) {
          return true;
        }
      }
      return false;
    }

    return {
      before() {
        const [options] = context.options;
        const { allow = [], strategy = 'loose' } = options || {};

        allowedContexts = new Set(allow);
        strict = strategy === 'strict';
        include = new Set(options?.include);
        exclude = new Set(options?.exclude);
      },
      BinaryExpression(node: TSESTree.BinaryExpression) {
        const messageId = messageFor(node);
        if (messageId && !isInAllowedContext()) {
          context.report({ node, messageId });
        }
      },
    };
  },
});
