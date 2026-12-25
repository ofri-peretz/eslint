/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unnecessary-polyfills
 * Importing a polyfill for a feature that every target engine already ships is
 * dead weight. Unicorn reads browserslist and core-js-compat for this; this
 * rule carries a small table of well-known polyfill packages instead, and the
 * targets come from the `targets` option. With no targets it reports nothing.
 * Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  staticString,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'unnecessaryPolyfill';
type RuleOptions = [{ targets?: Record<string, string | number> }?];
type Scope = TSESLint.Scope.Scope;

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-unnecessary-polyfills.md';

interface Polyfill {
  /** The feature the package adds. */
  feature: string;
  /** First version of each engine that ships the feature natively. */
  since: Record<string, string>;
}

/**
 * Small, deliberately incomplete. Versions are the first release with the
 * feature enabled by default, from MDN's browser-compat data, and are rounded
 * up where a partial implementation shipped earlier. An engine missing from an
 * entry means "no data": the rule stays silent for it.
 */
const POLYFILLS = new Map<string, Polyfill>([
  [
    'object-assign',
    {
      feature: 'Object.assign',
      since: {
        chrome: '45',
        edge: '12',
        firefox: '34',
        safari: '9',
        node: '4',
      },
    },
  ],
  [
    'object.assign',
    {
      feature: 'Object.assign',
      since: {
        chrome: '45',
        edge: '12',
        firefox: '34',
        safari: '9',
        node: '4',
      },
    },
  ],
  [
    'array-includes',
    {
      feature: 'Array.prototype.includes',
      since: {
        chrome: '47',
        edge: '14',
        firefox: '43',
        safari: '9',
        node: '6',
      },
    },
  ],
  [
    'array.prototype.includes',
    {
      feature: 'Array.prototype.includes',
      since: {
        chrome: '47',
        edge: '14',
        firefox: '43',
        safari: '9',
        node: '6',
      },
    },
  ],
  [
    'p-finally',
    {
      feature: 'Promise.prototype.finally',
      since: {
        chrome: '63',
        edge: '18',
        firefox: '58',
        safari: '11.1',
        node: '10',
      },
    },
  ],
  [
    'promise.prototype.finally',
    {
      feature: 'Promise.prototype.finally',
      since: {
        chrome: '63',
        edge: '18',
        firefox: '58',
        safari: '11.1',
        node: '10',
      },
    },
  ],
  [
    'string.prototype.padstart',
    {
      feature: 'String.prototype.padStart',
      since: {
        chrome: '57',
        edge: '15',
        firefox: '48',
        safari: '10',
        node: '8',
      },
    },
  ],
  [
    'string.prototype.padend',
    {
      feature: 'String.prototype.padEnd',
      since: {
        chrome: '57',
        edge: '15',
        firefox: '48',
        safari: '10',
        node: '8',
      },
    },
  ],
  [
    'string.prototype.replaceall',
    {
      feature: 'String.prototype.replaceAll',
      since: {
        chrome: '85',
        edge: '85',
        firefox: '77',
        safari: '13.1',
        node: '15',
      },
    },
  ],
  [
    'array.prototype.flat',
    {
      feature: 'Array.prototype.flat',
      since: {
        chrome: '69',
        edge: '79',
        firefox: '62',
        safari: '12',
        node: '11',
      },
    },
  ],
  [
    'array.prototype.flatmap',
    {
      feature: 'Array.prototype.flatMap',
      since: {
        chrome: '69',
        edge: '79',
        firefox: '62',
        safari: '12',
        node: '11',
      },
    },
  ],
  [
    'array.prototype.at',
    {
      feature: 'Array.prototype.at',
      since: {
        chrome: '92',
        edge: '92',
        firefox: '90',
        safari: '15.4',
        node: '16.6',
      },
    },
  ],
  [
    'object.entries',
    {
      feature: 'Object.entries',
      since: {
        chrome: '54',
        edge: '14',
        firefox: '47',
        safari: '10.1',
        node: '7',
      },
    },
  ],
  [
    'object.values',
    {
      feature: 'Object.values',
      since: {
        chrome: '54',
        edge: '14',
        firefox: '47',
        safari: '10.1',
        node: '7',
      },
    },
  ],
  [
    'object.fromentries',
    {
      feature: 'Object.fromEntries',
      since: {
        chrome: '73',
        edge: '79',
        firefox: '63',
        safari: '12.1',
        node: '12',
      },
    },
  ],
  [
    'globalthis',
    {
      feature: 'globalThis',
      since: {
        chrome: '71',
        edge: '79',
        firefox: '65',
        safari: '12.1',
        node: '12',
      },
    },
  ],
  [
    '@ungap/structured-clone',
    {
      feature: 'structuredClone',
      since: {
        chrome: '98',
        edge: '98',
        firefox: '94',
        safari: '15.4',
        node: '17',
      },
    },
  ],
  // Node has shipped `fetch` since 18, but the table only knows browsers here.
  [
    'whatwg-fetch',
    {
      feature: 'fetch',
      since: { chrome: '42', edge: '14', firefox: '39', safari: '10.1' },
    },
  ],
]);

/** `'11.1'` to `[11, 1]`, or `null` for anything that is not dotted digits. */
function parseVersion(value: string): number[] | null {
  return /^\d+(\.\d+)*$/.test(value) ? value.split('.').map(Number) : null;
}

/** Is `have` at least `need`? Missing parts count as zero. */
function atLeast(have: number[], need: number[]): boolean {
  const length = Math.max(have.length, need.length);
  for (let i = 0; i < length; i++) {
    const difference = (have[i] ?? 0) - (need[i] ?? 0);
    if (difference !== 0) return difference > 0;
  }
  return true;
}

/** Every target is known, has a parseable version and is at or above `since`. */
function shippedEverywhere(
  polyfill: Polyfill,
  targets: Record<string, string | number>,
): boolean {
  const entries = Object.entries(targets);
  return (
    entries.length > 0 &&
    entries.every(([engine, version]) => {
      const since = polyfill.since[engine];
      const have = parseVersion(String(version));
      return (
        since !== undefined &&
        have !== null &&
        atLeast(have, parseVersion(since) as number[])
      );
    })
  );
}

/** `require` is the CommonJS loader unless the file declares its own. */
function isGlobalName(scope: Scope, name: string): boolean {
  for (let s: Scope | null = scope; s; s = s.upper) {
    const variable = s.set.get(name);
    if (variable && variable.defs.length > 0) return false;
  }
  return true;
}

export const noUnnecessaryPolyfills = createRule<RuleOptions, MessageIds>({
  name: 'no-unnecessary-polyfills',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description:
        'Disallow importing a polyfill for a feature every configured target already ships',
    },
    messages: {
      unnecessaryPolyfill: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Unnecessary polyfill',
        description:
          '"{{name}}" polyfills {{feature}}, which every configured target already supports',
        severity: 'LOW',
        fix: 'Remove the import and use the built-in',
        documentationLink: DOC,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          targets: {
            type: 'object',
            additionalProperties: { type: ['string', 'number'] },
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ targets: {} }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node, name: string | null) => {
      const polyfill = name === null ? undefined : POLYFILLS.get(name);
      if (
        polyfill &&
        shippedEverywhere(polyfill, context.options[0]?.targets ?? {})
      )
        context.report({
          node,
          messageId: 'unnecessaryPolyfill',
          data: { name: name as string, feature: polyfill.feature },
        });
    };

    return {
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        check(node.source, node.source.value);
      },
      ImportExpression(node: TSESTree.ImportExpression) {
        check(node.source, staticString(node.source));
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type === AST_NODE_TYPES.Identifier &&
          node.callee.name === 'require' &&
          !node.optional &&
          node.arguments.length === 1 &&
          isGlobalName(context.sourceCode.getScope(node), 'require')
        )
          check(node.arguments[0], staticString(node.arguments[0]));
      },
    };
  },
});
