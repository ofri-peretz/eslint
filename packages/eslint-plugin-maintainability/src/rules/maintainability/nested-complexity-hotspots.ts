/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: nested-complexity-hotspots
 * Identifies nested control structures that harm readability
 * Priority 3: Enhanced Complexity Analysis
 *
 * @see https://en.wikipedia.org/wiki/Cyclomatic_complexity
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';

type MessageIds =
  'nestedComplexity' | 'useEarlyReturn' | 'useGuardClauses' | 'extractMethod';

export interface Options {
  /** Maximum nesting depth. Default: 4 */
  maxDepth?: number;

  /** Count nested conditionals. Default: true */
  countConditionals?: boolean;

  /** Count nested loops. Default: true */
  countLoops?: boolean;
}

type RuleOptions = [Options?];

/**
 * Calculate nesting depth for a node
 * Note: Currently unused, keeping for future implementation
 */
/*
function calculateNestingDepth(
  node: TSESTree.Node,
  sourceCode: TSESLint.SourceCode
): number {
  let depth = 0;
  let current: TSESTree.Node | null = node;
  const maxDepth = 20;

  // Start from the node itself and traverse up
  while (current && depth < maxDepth) {
    const parent = (current as any).parent;

    if (!parent) break;

    // Count nested control structures
    if (
      parent.type === 'IfStatement' ||
      parent.type === 'ForStatement' ||
      parent.type === 'ForInStatement' ||
      parent.type === 'ForOfStatement' ||
      parent.type === 'WhileStatement' ||
      parent.type === 'DoWhileStatement' ||
      parent.type === 'SwitchStatement' ||
      parent.type === 'TryStatement'
    ) {
      depth++;
    }

    current = parent as TSESTree.Node;
  }

  return depth;
}
*/

export const nestedComplexityHotspots = createRule<RuleOptions, MessageIds>({
  name: 'nested-complexity-hotspots',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/nested-complexity-hotspots.md',
      description: 'Identifies nested control structures that harm readability',
    },
    hasSuggestions: true,
    messages: {
      nestedComplexity: formatLLMMessage({
        icon: MessageIcons.COMPLEXITY,
        issueName: 'Nested complexity hotspot',
        description: 'Nesting depth {{depth}} exceeds maximum {{max}}',
        severity: 'MEDIUM',
        fix: 'Use early returns, guard clauses, or extract methods',
        documentationLink:
          'https://en.wikipedia.org/wiki/Cyclomatic_complexity',
      }),
      useEarlyReturn: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Early Return',
        description: 'Use early return to reduce nesting',
        severity: 'LOW',
        fix: 'if (!condition) return; // Continue with main logic',
        documentationLink: 'https://refactoring.guru/smells/long-method',
      }),
      useGuardClauses: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Guard Clauses',
        description: 'Use guard clauses for validation',
        severity: 'LOW',
        fix: 'if (!isValid(input)) throw new Error()',
        documentationLink:
          'https://refactoring.guru/replace-nested-conditional-with-guard-clauses',
      }),
      extractMethod: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Extract Method',
        description: 'Extract nested logic to separate method',
        severity: 'LOW',
        fix: 'Extract to private method',
        documentationLink: 'https://refactoring.guru/extract-method',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          maxDepth: {
            type: 'number',
            default: 4,
            minimum: 1,
            description: 'Maximum nesting depth',
          },
          countConditionals: {
            type: 'boolean',
            default: true,
            description: 'Count nested conditionals',
          },
          countLoops: {
            type: 'boolean',
            default: true,
            description: 'Count nested loops',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      maxDepth: 4,
      countConditionals: true,
      countLoops: true,
    },
  ],
  create(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    [options = {}],
  ) {
    const {
      maxDepth = 4,
      countConditionals = true,
      countLoops = true,
    }: Options = options || {};

    // const sourceCode = context.sourceCode; // Not used

    /**
     * Check control structures
     */
    function checkControlStructure(
      node:
        | TSESTree.IfStatement
        | TSESTree.ForStatement
        | TSESTree.ForInStatement
        | TSESTree.ForOfStatement
        | TSESTree.WhileStatement
        | TSESTree.DoWhileStatement
        | TSESTree.SwitchStatement
        | TSESTree.TryStatement,
    ) {
      // Count how many control structures are nested above this node
      let depth = 0;
      let current: TSESTree.Node | null = node;
      const maxDepthCheck = 20;

      // Start from the node itself and traverse up
      while (current && depth < maxDepthCheck) {
        const parent = (current as TSESTree.Node & { parent?: TSESTree.Node })
          .parent;

        if (!parent) break;

        // A function body starts a new nesting context: a callback is its own
        // unit, so the `if`s around the call do not make its inner `if`s deeper
        // (sonarjs `nested-control-flow` resets here too).
        if (
          current.type === 'FunctionDeclaration' ||
          current.type === 'FunctionExpression' ||
          current.type === 'ArrowFunctionExpression'
        ) {
          break;
        }

        // `else if` is a chain link, not a level: ESTree models it as an
        // IfStatement in the parent's `alternate`, so counting it made a flat
        // chain climb one level per branch — the rule reported "Nesting depth 6"
        // on code sitting at indentation level 2, and flagged the very shape its
        // own fix text ("use early returns, guard clauses") produces. ESLint
        // core's `max-depth` excludes it the same way, and the sibling rule
        // cognitive-complexity already carries `// else if doesn't increase
        // nesting`.
        const isElseIf =
          parent.type === 'IfStatement' && parent.alternate === current;

        // Count nested control structures above this node
        if (
          !isElseIf &&
          (parent.type === 'IfStatement' ||
            parent.type === 'ForStatement' ||
            parent.type === 'ForInStatement' ||
            parent.type === 'ForOfStatement' ||
            parent.type === 'WhileStatement' ||
            parent.type === 'DoWhileStatement' ||
            parent.type === 'SwitchStatement' ||
            parent.type === 'TryStatement')
        ) {
          depth++;
        }

        current = parent as TSESTree.Node;
      }

      // depth now represents how many control structures are nested above this node
      // For 5 nested ifs, the innermost if will have depth = 4 (4 ifs above it)
      // So we check if depth >= maxDepth (not >)
      if (depth >= maxDepth) {
        context.report({
          node,
          messageId: 'nestedComplexity',
          data: {
            depth: String(depth + 1), // +1 to include the current node
            max: String(maxDepth),
          },
          suggest: [
            {
              messageId: 'useEarlyReturn',
              fix: () => null,
            },
            {
              messageId: 'useGuardClauses',
              fix: () => null,
            },
            {
              messageId: 'extractMethod',
              fix: () => null,
            },
          ],
        });
      }
    }

    // A disabled kind gets no listener at all. ESLint calls every key of the
    // returned object, so `IfStatement: undefined` crashed the lint run
    // ("ruleListener is not a function") as soon as a count was turned off.
    return {
      ...(countConditionals && {
        IfStatement: checkControlStructure,
        SwitchStatement: checkControlStructure,
        TryStatement: checkControlStructure,
      }),
      ...(countLoops && {
        ForStatement: checkControlStructure,
        ForInStatement: checkControlStructure,
        ForOfStatement: checkControlStructure,
        WhileStatement: checkControlStructure,
        DoWhileStatement: checkControlStructure,
      }),
    };
  },
});
