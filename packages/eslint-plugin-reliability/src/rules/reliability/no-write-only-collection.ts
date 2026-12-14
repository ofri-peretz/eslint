/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-write-only-collection
 * A local array, Map or Set that is filled and never read is dead work: the
 * results were meant to be returned, logged or looked up, and that line was lost.
 *
 * Reported: a `const`/`let`/`var` whose every value is a collection constructor
 * (`[]`, `new Map()`, `new Set()`, `Array()` ...) and whose every use is a
 * statement that only changes it: a mutating method (`push`, `add`, `set`,
 * `delete`, `clear`, `pop`, `sort` ...) or an element/property assignment
 * (`x[i] = v`, `x.length = 0`). Not reported: any other use, since a read,
 * a `return`, an argument or an alias can all observe the contents; an exported
 * binding; a collection that is never written (`no-unused-vars` owns that).
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import { isCollectionInit, writtenValue } from '../../lib/collection-refs';

type MessageIds = 'writeOnlyCollection';
type RuleOptions = [];

const MUTATORS = new Set([
  'add',
  'clear',
  'copyWithin',
  'delete',
  'fill',
  'pop',
  'push',
  'reverse',
  'set',
  'shift',
  'sort',
  'splice',
  'unshift',
]);

/** `x.push(..);` or `x[i] = ..;` / `x.length = ..;` as a whole statement. */
function isWriteStatement(id: TSESTree.Identifier): boolean {
  const member = id.parent;
  if (member.type !== AST_NODE_TYPES.MemberExpression || member.object !== id)
    return false;
  const outer = member.parent;
  if (
    outer.type === AST_NODE_TYPES.CallExpression &&
    outer.callee === member &&
    outer.parent.type === AST_NODE_TYPES.ExpressionStatement
  )
    return MUTATORS.has(propertyName(member) ?? '');
  return (
    outer.type === AST_NODE_TYPES.AssignmentExpression &&
    outer.left === member &&
    outer.parent.type === AST_NODE_TYPES.ExpressionStatement
  );
}

/** `for (const x of xs)`: the loop stores a new value into it every pass. */
function isLoopTarget(node: TSESTree.VariableDeclarator): boolean {
  const loop = node.parent.parent;
  return (
    loop?.type === AST_NODE_TYPES.ForOfStatement ||
    loop?.type === AST_NODE_TYPES.ForInStatement
  );
}

function isExported(node: TSESTree.VariableDeclarator): boolean {
  const declaration = node.parent;
  return (
    declaration.parent?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    declaration.parent?.type === AST_NODE_TYPES.ExportDefaultDeclaration
  );
}

export const noWriteOnlyCollection = createRule<RuleOptions, MessageIds>({
  name: 'no-write-only-collection',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-write-only-collection.md',
      description:
        'Disallow a local array, Map or Set that is filled but never read',
    },
    messages: {
      writeOnlyCollection: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Collection is never read',
        description:
          '`{{name}}` is filled but nothing reads it; the result is lost',
        severity: 'MEDIUM',
        fix: 'Return, log or look up `{{name}}`, or delete it and its writes',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-write-only-collection.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (
          node.id.type !== AST_NODE_TYPES.Identifier ||
          isExported(node) ||
          isLoopTarget(node)
        )
          return;
        const sourceCode = context.sourceCode;
        const [variable] = sourceCode.getDeclaredVariables(node);
        if (variable.defs.length !== 1) return;
        const scope = variable.scope;
        let writes = 0;
        for (const ref of variable.references) {
          if (ref.isWrite()) {
            // Every value stored must be a collection built right here.
            if (!isCollectionInit(writtenValue(ref), scope, false)) return;
            // `f(x = [])` hands the new collection to the caller: a use.
            const assign = ref.identifier.parent;
            if (
              assign.type === AST_NODE_TYPES.AssignmentExpression &&
              assign.parent.type !== AST_NODE_TYPES.ExpressionStatement
            )
              return;
          } else if (isWriteStatement(ref.identifier as TSESTree.Identifier)) {
            writes++;
          } else {
            return;
          }
        }
        if (writes === 0) return;
        context.report({
          node: node.id,
          messageId: 'writeOnlyCollection',
          data: { name: node.id.name },
        });
      },
    };
  },
});
