/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-empty-collection-read
 * Reading or looping over a local array, Map or Set that nothing ever fills
 * always sees nothing: `forEach` never runs, `get` returns `undefined`. The
 * `push` that should have populated it was never written.
 *
 * Reported, at each read: a `const`/`let`/`var` whose every value is an empty
 * collection (`[]`, `new Map()`, `new Set()`, `Array()`) and whose every use is
 * a read: an index or key lookup, a non-mutating method (`forEach`, `map`,
 * `get`, `has`, `concat` ...) or a `for...of` / `for...in`. Not reported: any
 * other use (an `export const`, an argument, a `return`, an alias, a write, a closure assignment),
 * because any of them may fill it.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import {
  calledMethod,
  isCollectionInit,
  writtenValue,
} from '../../lib/collection-refs';

type MessageIds = 'emptyCollectionRead';
type RuleOptions = [];

const READERS = new Set([
  'at',
  'concat',
  'entries',
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'flat',
  'flatMap',
  'forEach',
  'get',
  'has',
  'includes',
  'indexOf',
  'join',
  'keys',
  'lastIndexOf',
  'map',
  'reduce',
  'reduceRight',
  'slice',
  'some',
  'toLocaleString',
  'toString',
  'values',
]);

/** `x[i]` that only looks (a compound `+=` reads first; `=`, `||=`, `++` store). */
function isLookup(id: TSESTree.Identifier): boolean {
  const member = id.parent;
  if (
    member.type !== AST_NODE_TYPES.MemberExpression ||
    member.object !== id ||
    !member.computed
  )
    return false;
  const outer = member.parent;
  switch (outer.type) {
    case AST_NODE_TYPES.AssignmentExpression:
      return (
        outer.left !== member ||
        !['=', '||=', '&&=', '??='].includes(outer.operator)
      );
    case AST_NODE_TYPES.UpdateExpression:
      return false;
    case AST_NODE_TYPES.UnaryExpression:
      return outer.operator !== 'delete';
    case AST_NODE_TYPES.Property:
      // `({ k: x[0] } = o)` stores into the element
      return outer.parent.type !== AST_NODE_TYPES.ObjectPattern;
    case AST_NODE_TYPES.ArrayPattern:
    case AST_NODE_TYPES.RestElement:
      return false;
    case AST_NODE_TYPES.AssignmentPattern:
      return (outer.left as TSESTree.Node) !== member;
    case AST_NODE_TYPES.ForInStatement:
    case AST_NODE_TYPES.ForOfStatement:
      return outer.right === member;
    default:
      return true;
  }
}

function isIteration(id: TSESTree.Identifier): boolean {
  const loop = id.parent;
  return (
    (loop.type === AST_NODE_TYPES.ForOfStatement ||
      loop.type === AST_NODE_TYPES.ForInStatement) &&
    loop.right === id
  );
}

export const noEmptyCollectionRead = createRule<RuleOptions, MessageIds>({
  name: 'no-empty-collection-read',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-empty-collection-read.md',
      description:
        'Disallow reading or iterating a local array, Map or Set that is never filled',
    },
    messages: {
      emptyCollectionRead: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Empty collection is read',
        description: '`{{name}}` is never filled, so this read sees nothing',
        severity: 'MEDIUM',
        fix: 'Fill `{{name}}` before this line, or remove the read',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-empty-collection-read.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (node.id.type !== AST_NODE_TYPES.Identifier) return;
        const name = node.id.name;
        const [variable] = context.sourceCode.getDeclaredVariables(node);
        if (variable.defs.length !== 1) return;
        // `export const x = []`: other modules fill it. (`export let` is still
        // reported: an existing invalid case pins that.)
        if (
          node.parent.kind === 'const' &&
          node.parent.parent.type === AST_NODE_TYPES.ExportNamedDeclaration
        )
          return;
        const scope = variable.scope;
        let empties = 0;
        const reads: TSESTree.Identifier[] = [];
        for (const ref of variable.references) {
          const id = ref.identifier as TSESTree.Identifier;
          if (ref.isWrite()) {
            if (!isCollectionInit(writtenValue(ref), scope, true)) return;
            empties++;
            continue;
          }
          const method = calledMethod(id);
          if (
            (method !== null && READERS.has(method)) ||
            isLookup(id) ||
            isIteration(id)
          )
            reads.push(id);
          else return;
        }
        if (empties === 0) return;
        for (const id of reads)
          context.report({
            node: id,
            messageId: 'emptyCollectionRead',
            data: { name },
          });
      },
    };
  },
});
