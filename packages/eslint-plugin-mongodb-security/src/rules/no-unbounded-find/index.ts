/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unbounded-find
 * Requires limit() on find queries
 * CWE-400: Resource Exhaustion
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  isTestFilePath,
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';
import { analyzeMongoScope } from '../../utils/receiver';
import { fileUsesMongo } from '../../utils/mongo-evidence';

type MessageIds = 'unboundedFind' | 'suggestionAddLimit';
export interface Options {
  allowInTests?: boolean;
}
type RuleOptions = [Options?];

// `findOne` is bounded by definition (returns at most one document) and must
// not be flagged here. The CWE-400 concern is unbounded multi-doc reads, which
// is `find()` only.
const FIND_METHODS = new Set(['find']);

/**
 * Cursor methods that read a result set one document, or one batch, at a time.
 * A scan consumed this way holds a batch in memory, not the collection, so the
 * missing `limit()` is not the CWE-400 shape: `.cursor()`/`.stream()`/
 * `.eachAsync()` on a Mongoose query, `.forEach()`/`.next()`/`.hasNext()` on
 * the driver's cursor.
 */
const STREAMING_METHODS = new Set([
  'cursor',
  'stream',
  'eachAsync',
  'forEach',
  'next',
  'hasNext',
]);

/** `_id`, however the key is spelled. */
function isIdKey(property: TSESTree.Property): boolean {
  return objectKeyName(property) === '_id';
}

/**
 * Is the result set bounded by the filter itself? `_id` is unique, so
 * `{ _id: id }` matches at most one document and `{ _id: { $in: ids } }` at
 * most `ids.length`; every other key of the same object only narrows that. A
 * list of ids is already in memory, so reading it back is not unbounded.
 *
 * `$ne`, `$gt`, `$nin`, `$exists` and the like on `_id` bound nothing, and a
 * spread after the `_id` key can overwrite it, so neither counts.
 */
function isBoundedById(filter: TSESTree.Node | undefined): boolean {
  if (filter?.type !== AST_NODE_TYPES.ObjectExpression) return false;
  const properties = filter.properties;
  const at = properties.findIndex(
    (p) => p.type === AST_NODE_TYPES.Property && isIdKey(p),
  );
  if (at === -1) return false;
  if (
    properties
      .slice(at + 1)
      .some((p) => p.type === AST_NODE_TYPES.SpreadElement)
  ) {
    return false;
  }
  const id = properties[at] as TSESTree.Property;
  if (id.value.type !== AST_NODE_TYPES.ObjectExpression) return true;
  const operators = id.value.properties;
  return (
    operators.length === 1 &&
    operators[0].type === AST_NODE_TYPES.Property &&
    (objectKeyName(operators[0]) === '$in' ||
      objectKeyName(operators[0]) === '$eq')
  );
}

export const noUnboundedFind = createRule<RuleOptions, MessageIds>({
  name: 'no-unbounded-find',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-mongodb-security/docs/rules/no-unbounded-find.md',
      description:
        'Require limit() on find queries to prevent resource exhaustion',
      cwe: 'CWE-400',
      cvss: 4.3,
    },
    hasSuggestions: true,
    messages: {
      unboundedFind: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Unbounded Query',
        cwe: 'CWE-400',
        owasp: 'A04:2021',
        cvss: 4.3,
        description: 'find() without limit() may return excessive data',
        severity: 'LOW',
        fix: 'Add .limit(100) or appropriate limit to the query',
        documentationLink:
          'https://www.mongodb.com/docs/manual/reference/method/cursor.limit/',
      }),
      suggestionAddLimit: 'Append .limit(100) to the query',
    },
    schema: [
      {
        type: 'object',
        properties: { allowInTests: { type: 'boolean', default: true } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ allowInTests: true }],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let mongo: ReturnType<typeof analyzeMongoScope>;

    return {
      before() {
        // Every rule here is MongoDB-specific, and none of them could ask the
        // file-level question: over the corpus, 47% of this plugin's findings were
        // in files with no Mongo in them. `receiver.ts` discriminates by receiver
        // NAME, which matches `userModel.findOne()` in a TypeORM repository just as
        // well as in a Mongoose one. Registering no visitors is both the gate and
        // the cheap path.
        if (!fileUsesMongo(context.sourceCode.ast)) return false;

        const [options = {}] = context.options;
        const { allowInTests = true } = options as Options;
        const filename = context.filename;
        const inTestFile = isTestFilePath(filename);

        if (allowInTests && inTestFile) {
          return false;
        }

        mongo = analyzeMongoScope(context.sourceCode.ast);
        return true;
      },
      CallExpression(node: TSESTree.CallExpression) {
        if (node.callee.type !== AST_NODE_TYPES.MemberExpression) {
          return;
        }

        // `User['find'](...)` calls the same method the dotted form does.
        const methodName = propertyName(node.callee);

        if (!methodName || !FIND_METHODS.has(methodName)) {
          return;
        }

        // `Array.prototype.find` outnumbers Mongo `find()` in most codebases.
        // Only a model/collection receiver can exhaust a database.
        if (!mongo.isModelReceiver(node)) {
          return;
        }

        if (isBoundedById(node.arguments[0])) return;

        // Walk the full chain: find().a().b().limit() — accept .limit() at
        // any depth. Earlier versions only checked parent/grandparent, which
        // missed long chains like `.select(...).limit(100).toArray()`.
        let cursor: TSESTree.Node | undefined = node.parent;
        while (cursor) {
          if (
            cursor.type === AST_NODE_TYPES.MemberExpression &&
            (propertyName(cursor) === 'limit' ||
              STREAMING_METHODS.has(propertyName(cursor) ?? ''))
          )
            return;
          if (
            cursor.type === AST_NODE_TYPES.CallExpression &&
            cursor.callee.type === AST_NODE_TYPES.MemberExpression &&
            propertyName(cursor.callee) === 'limit'
          )
            return;
          // Stop walking once we leave the chain (the call is no longer the
          // object of a member expression / callee).
          const next: TSESTree.Node | undefined = cursor.parent;
          if (!next) break;
          if (
            next.type === AST_NODE_TYPES.MemberExpression &&
            next.object === cursor
          ) {
            cursor = next;
            continue;
          }
          if (
            next.type === AST_NODE_TYPES.CallExpression &&
            next.callee === cursor
          ) {
            cursor = next;
            continue;
          }
          break;
        }

        // `for await (const doc of Model.find(q).lean())` iterates a cursor.
        let outer: TSESTree.Node = node;
        while (
          (outer.parent?.type === AST_NODE_TYPES.MemberExpression &&
            outer.parent.object === outer) ||
          (outer.parent?.type === AST_NODE_TYPES.CallExpression &&
            outer.parent.callee === outer)
        ) {
          outer = outer.parent;
        }
        if (
          outer.parent?.type === AST_NODE_TYPES.ForOfStatement &&
          outer.parent.await &&
          outer.parent.right === outer
        ) {
          return;
        }

        // `{ limit: N }` in the options object: the 2nd argument for the
        // native driver's find(filter, options), the 3rd for Mongoose's
        // find(filter, projection, options).
        const hasLimitOption = node.arguments
          .slice(1, 3)
          .some(
            (opts) =>
              opts.type === AST_NODE_TYPES.ObjectExpression &&
              opts.properties.some(
                (p) =>
                  p.type === AST_NODE_TYPES.Property &&
                  p.key.type === AST_NODE_TYPES.Identifier &&
                  p.key.name === 'limit',
              ),
          );
        if (hasLimitOption) return;

        context.report({
          node,
          messageId: 'unboundedFind',
          suggest: [
            {
              messageId: 'suggestionAddLimit',
              // ponytail: 100 mirrors the message's documented default; make it
              // an option only if users ask for a different ceiling.
              fix: (fixer: TSESLint.RuleFixer) =>
                fixer.insertTextAfter(node, '.limit(100)'),
            },
          ],
        });
      },
    };
  },
});

export default noUnboundedFind;
