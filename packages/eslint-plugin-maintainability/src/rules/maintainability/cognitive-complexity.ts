/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: cognitive-complexity
 * Detects high cognitive complexity with refactoring suggestions
 * Inspired by SonarQube RSPEC-3776
 *
 * @see https://rules.sonarsource.com/javascript/RSPEC-3776/
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';
import { extractFunctionSignature } from '@interlace/eslint-devkit';

/**
 * Message IDs for cognitive complexity violations and suggestions
 */
type MessageIds =
  | 'highCognitiveComplexity'
  | 'extractMethod'
  | 'simplifyLogic'
  | 'useStrategy';

export interface Options {
  /** Maximum allowed cognitive complexity score. Default: 15 */
  maxComplexity?: number;

  /** Include complexity metrics in error message. Default: false */
  includeMetrics?: boolean;
}

type RuleOptions = [Options?];

interface ComplexityBreakdown {
  conditionals: number;
  loops: number;
  switches: number;
  nesting: number;
  logicalOperators: number;
  catches: number;
  recursion: number;
}

interface ExtractionSuggestion {
  name: string;
  reason: string;
  lineRange: [number, number];
  estimatedComplexityReduction: number;
}

export const cognitiveComplexity = createRule<RuleOptions, MessageIds>({
  name: 'cognitive-complexity',
  // 32% of this rule's findings on the pinned 8-repository corpus were in
  // generated files — twilio-node's OpenAPI-generated `src/rest`, whose
  // header says "Do not edit the class manually". "This function is hard to
  // follow" is advice to a maintainer, and generated code has none.
  skipGeneratedFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/cognitive-complexity.md',
      description:
        'Enforces a maximum cognitive complexity threshold with refactoring guidance',
      cwe: 'CWE-1104',
      cvss: 7.5,
    },
    hasSuggestions: true,
    messages: {
      // 🎯 Token optimization: 40% reduction (60→36 tokens) - keeps complexity metrics inline
      highCognitiveComplexity: formatLLMMessage({
        icon: MessageIcons.COMPLEXITY,
        issueName: 'High cognitive complexity',
        cwe: 'CWE-1104',
        description:
          '{{functionName}}: {{complexity}}/{{max}} ({{overBy}} over)',
        severity: 'HIGH',
        fix: 'Extract logic to helpers',
        documentationLink: 'https://en.wikipedia.org/wiki/Cognitive_complexity',
      }),
      extractMethod: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Extract Method',
        description: 'Extract nested logic to separate method',
        severity: 'LOW',
        fix: 'Extract to "{{methodName}}" (reduces complexity by ~{{reduction}})',
        documentationLink: 'https://refactoring.guru/extract-method',
      }),
      simplifyLogic: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Simplify Logic',
        description: 'Simplify conditional logic',
        severity: 'LOW',
        fix: 'Use guard clauses and early returns',
        documentationLink:
          'https://refactoring.guru/replace-nested-conditional-with-guard-clauses',
      }),
      useStrategy: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Strategy Pattern',
        description: 'Apply design pattern to reduce complexity',
        severity: 'LOW',
        fix: 'Apply {{pattern}} pattern',
        documentationLink: 'https://refactoring.guru/design-patterns/strategy',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          maxComplexity: {
            type: 'number',
            default: 15,
            minimum: 1,
          },
          includeMetrics: {
            type: 'boolean',
            default: true,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      maxComplexity: 15,
      includeMetrics: true,
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let maxComplexity: number;
    let filename: string;

    /**
     * Calculate cognitive complexity for a function
     * Based on SonarQube's cognitive complexity algorithm
     */
    /**
     * Does `call` invoke `fn` itself?
     *
     * Decided by the callee's binding. Matching the callee's NAME against a
     * declaration's name counted a call of a local `const f` inside
     * `function f` as recursion, and never saw recursion in an arrow or
     * function expression bound to a `const` (it had no name to match).
     */
    function callsItself(
      call: TSESTree.CallExpression,
      fn:
        | TSESTree.FunctionDeclaration
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
    ): boolean {
      const callee = call.callee;
      if (callee.type !== 'Identifier') return false;
      const ref = context.sourceCode
        .getScope(callee)
        .references.find((r) => r.identifier === callee);
      const defs = ref?.resolved?.defs ?? [];
      return defs.some((def) => {
        // The function's own name (a declaration or a named function
        // expression). A PARAMETER's definition also points at the function
        // node, so the definition type, not the node, decides.
        if (def.type === 'FunctionName') return def.node === fn;
        if (def.node.type !== 'VariableDeclarator') return false;
        let init: TSESTree.Node | null | undefined = def.node.init;
        while (
          init &&
          (init.type === 'TSAsExpression' ||
            init.type === 'TSSatisfiesExpression' ||
            init.type === 'TSNonNullExpression' ||
            init.type === 'TSTypeAssertion')
        ) {
          init = init.expression;
        }
        return init === fn;
      });
    }

    function calculateCognitiveComplexity(
      node:
        | TSESTree.FunctionDeclaration
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
    ): { total: number; breakdown: ComplexityBreakdown } {
      let complexity = 0;
      const breakdown: ComplexityBreakdown = {
        conditionals: 0,
        loops: 0,
        switches: 0,
        nesting: 0,
        logicalOperators: 0,
        catches: 0,
        recursion: 0,
      };

      function traverse(n: TSESTree.Node, currentNesting: number) {
        // A nested function is scored as its own function, not as part of this one. The
        // docs' Complexity Factors table lists the seven things that cost a point and a
        // nested body is not among them; its worked example annotates an extracted callee
        // `// +0 (extracted)`. SonarQube RSPEC-3776, which those docs cite, reports a
        // function's OWN complexity and keeps the aggregate in a metrics sink.
        //
        // The descent was also redundant: `checkFunction` is registered on all three
        // function node types below, so every nested function is already visited and
        // reported independently. Walking into it only inflated its ancestors — by exactly
        // its own score, which is why a factory read identical to the closure it returns.
        if (
          n.type === 'FunctionDeclaration' ||
          n.type === 'FunctionExpression' ||
          n.type === 'ArrowFunctionExpression'
        ) {
          return;
        }

        // Increment for conditionals
        if (n.type === 'IfStatement') {
          // An `else if` is a flat +1: the docs' table charges "Conditionals | +1 |
          // `if`, `else if`" and RSPEC-3776 adds no nesting increment for `else if` /
          // `else`. Only the head `if` of a chain pays for its depth.
          const isElseIf =
            n.parent?.type === 'IfStatement' && n.parent.alternate === n;
          complexity += isElseIf ? 1 : 1 + currentNesting;
          breakdown.conditionals++;
          // Traverse the test condition to count logical operators
          traverse(n.test, currentNesting);
          traverse(n.consequent, currentNesting + 1);
          if (n.alternate) {
            if (n.alternate.type === 'IfStatement') {
              // else if doesn't increase nesting
              traverse(n.alternate, currentNesting);
            } else {
              // else increases nesting
              complexity += 1;
              traverse(n.alternate, currentNesting + 1);
            }
          }
          return;
        }

        // Loops
        if (
          n.type === 'ForStatement' ||
          n.type === 'ForInStatement' ||
          n.type === 'ForOfStatement' ||
          n.type === 'WhileStatement' ||
          n.type === 'DoWhileStatement'
        ) {
          complexity += 1 + currentNesting;
          breakdown.loops++;

          if (n.type === 'ForStatement') {
            if (n.init) traverse(n.init, currentNesting);
            if (n.test) traverse(n.test, currentNesting);
            if (n.update) traverse(n.update, currentNesting);
            traverse(n.body, currentNesting + 1);
          } else if (
            n.type === 'WhileStatement' ||
            n.type === 'DoWhileStatement'
          ) {
            traverse(n.test, currentNesting);
            traverse(n.body, currentNesting + 1);
          } else {
            if ('left' in n) traverse(n.left, currentNesting);
            if ('right' in n) traverse(n.right, currentNesting);
            traverse(n.body, currentNesting + 1);
          }
          return;
        }

        // Switch
        if (n.type === 'SwitchStatement') {
          complexity += 1 + currentNesting;
          breakdown.switches++;
          traverse(n.discriminant, currentNesting);
          n.cases.forEach((c: TSESTree.SwitchCase) =>
            traverse(c, currentNesting + 1),
          );
          return;
        }

        // Logical operators (short-circuiting). The docs charge these "+1 | && , ||
        // (sequence breaks)": a run of one operator costs a single point and only a
        // *break* in the run starts the next. `a && b && c` parses left-associative as
        // `(a && b) && c`, so charging every node cost one point per operator and
        // inflated every &&-heavy function against an unchanged threshold. Charge only
        // the node that starts a sequence — the one whose parent is not the same
        // operator — which leaves `a && b || c` at 2, as two sequences should be.
        if (n.type === 'LogicalExpression') {
          if (
            n.operator === '&&' ||
            n.operator === '||' ||
            n.operator === '??'
          ) {
            const parent = n.parent;
            const continuesSequence =
              parent?.type === 'LogicalExpression' &&
              parent.operator === n.operator;
            if (!continuesSequence) {
              complexity += 1;
              breakdown.logicalOperators++;
            }
          }
        }

        // Catch clauses
        if (n.type === 'CatchClause') {
          complexity += 1 + currentNesting;
          breakdown.catches++;
          traverse(n.body, currentNesting + 1);
          return;
        }

        // Ternary operators
        if (n.type === 'ConditionalExpression') {
          complexity += 1 + currentNesting;
          breakdown.conditionals++;
        }

        // Recursion: a call that reaches the function's OWN binding.
        if (n.type === 'CallExpression' && callsItself(n, node)) {
          complexity += 1;
          breakdown.recursion++;
        }

        // Update max nesting. The three function node types this used to list
        // alongside BlockStatement are unreachable here now: the walk returns at a
        // nested function above, so a nested body can no longer raise the enclosing
        // function's reported nesting either. tsc proves it — leaving them in is a
        // TS2367 "no overlap" error.
        if (n.type === 'BlockStatement') {
          breakdown.nesting = Math.max(breakdown.nesting, currentNesting);
        }

        /**
         * Traverse children - use a visited set to prevent infinite recursion
         * Only traverse specific AST child properties, not all object properties
         */
        const visited = new Set<TSESTree.Node>();

        function traverseChild(child: unknown) {
          if (child && typeof child === 'object' && 'type' in child) {
            const childNode = child as TSESTree.Node;
            if (!visited.has(childNode)) {
              visited.add(childNode);
              traverse(childNode, currentNesting);
            }
          }
        }

        // Known child properties based on ESTree spec
        const childKeys = [
          'body',
          'test',
          'consequent',
          'alternate',
          'init',
          'update',
          'left',
          'right',
          'argument',
          'arguments',
          'callee',
          'object',
          'property',
          'elements',
          'properties',
          'expression',
          'expressions',
          'declarations',
          'declaration',
          'specifiers',
          'source',
          'key',
          'value',
          'handler',
          'block',
          'finalizer',
          // JSX: without these the walk stops at every JSXElement/JSXFragment and
          // `cond && <X />` or `a ? <A /> : <B />` inside markup scores 0.
          'children',
          'openingElement',
          'attributes',
        ]; // handler for TryStatement.catch, block/finalizer for TryStatement

        for (const key of childKeys) {
          const child = (n as unknown as Record<string, unknown>)[key];
          if (child) {
            if (Array.isArray(child)) {
              child.forEach(traverseChild);
            } else {
              traverseChild(child);
            }
          }
        }
      }

      if (node.body) {
        traverse(node.body, 0);
      }

      return { total: complexity, breakdown };
    }

    /**
     * Analyze function and suggest extractions
     */
    function suggestExtractions(
      node:
        | TSESTree.FunctionDeclaration
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
      breakdown: ComplexityBreakdown,
    ): ExtractionSuggestion[] {
      const suggestions: ExtractionSuggestion[] = [];

      // Suggest extracting deeply nested logic
      if (breakdown.nesting >= 4 && node.loc) {
        suggestions.push({
          name: 'extractNestedLogic',
          reason: `Nesting depth of ${breakdown.nesting} makes code hard to follow`,
          lineRange: [node.loc.start.line, node.loc.end.line],
          estimatedComplexityReduction: Math.floor(breakdown.nesting * 1.5),
        });
      }

      // Suggest extracting switch/case logic
      if (breakdown.switches >= 2 && node.loc) {
        suggestions.push({
          name: 'refactorSwitchToStrategy',
          reason: `${breakdown.switches} switch statements suggest strategy pattern`,
          lineRange: [node.loc.start.line, node.loc.end.line],
          estimatedComplexityReduction: breakdown.switches * 2,
        });
      }

      // Suggest extracting loop logic
      if (breakdown.loops >= 3 && node.loc) {
        suggestions.push({
          name: 'extractLoopLogic',
          reason: `${breakdown.loops} loops can be extracted to separate methods`,
          lineRange: [node.loc.start.line, node.loc.end.line],
          estimatedComplexityReduction: breakdown.loops * 2,
        });
      }

      // Suggest simplifying conditionals
      if (breakdown.conditionals >= 5 && node.loc) {
        suggestions.push({
          name: 'simplifyConditionals',
          reason: `${breakdown.conditionals} conditional branches could use Guard Clauses`,
          lineRange: [node.loc.start.line, node.loc.end.line],
          estimatedComplexityReduction: Math.floor(
            breakdown.conditionals * 0.8,
          ),
        });
      }

      return suggestions;
    }

    /**
     * Suggest architectural patterns
     */
    // oxlint-disable-next-line consistent-function-scoping
    function suggestPattern(breakdown: ComplexityBreakdown): string {
      if (breakdown.switches >= 2) return 'Strategy Pattern';
      if (breakdown.conditionals >= 5) return 'Guard Clauses + Early Return';
      if (breakdown.loops >= 3) return 'Extract Method + Pipeline';
      if (breakdown.nesting >= 4) return 'Extract Method + Composed Functions';
      return 'Extract Method';
    }

    /**
     * Calculate estimated refactoring time
     */
    function estimateRefactoringTime(
      complexity: number,
      breakdown: ComplexityBreakdown,
    ): string {
      const baseTime = Math.floor((complexity - maxComplexity) * 3); // 3 minutes per point
      const nestingPenalty = breakdown.nesting >= 4 ? 15 : 0;
      const totalMinutes = baseTime + nestingPenalty;

      if (totalMinutes < 30) return `${totalMinutes} minutes`;
      if (totalMinutes < 60) return '30-60 minutes';
      return `${Math.ceil(totalMinutes / 60)} hours`;
    }

    /**
     * Check function complexity
     */
    function checkFunction(
      node:
        | TSESTree.FunctionDeclaration
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
    ) {
      const { total: complexity, breakdown } =
        calculateCognitiveComplexity(node);

      if (complexity <= maxComplexity) return;

      const functionSignature = extractFunctionSignature(node);
      const suggestions = suggestExtractions(node, breakdown);
      const pattern = suggestPattern(breakdown);
      const estimatedTime = estimateRefactoringTime(complexity, breakdown);

      context.report({
        node,
        messageId: 'highCognitiveComplexity',
        data: {
          functionName: functionSignature,
          complexity: String(complexity),
          max: String(maxComplexity),
          overBy: String(complexity - maxComplexity),
          current: String(complexity),
          filePath: filename,
          line: String(node.loc?.start.line ?? 0),
          conditionals: String(breakdown.conditionals),
          loops: String(breakdown.loops),
          nesting: String(breakdown.nesting),
          pattern,
          estimatedTime,
        },
        suggest:
          suggestions.length > 0
            ? suggestions.map((suggestion, index) => {
                const messageId: MessageIds =
                  index === 0
                    ? 'extractMethod'
                    : index === 1
                      ? 'useStrategy'
                      : 'simplifyLogic';
                return {
                  messageId,
                  data: {
                    methodName: suggestion.name,
                    pattern,
                    reduction: String(suggestion.estimatedComplexityReduction),
                  },
                  fix: () => null, // Complex refactoring, cannot auto-fix
                };
              })
            : undefined,
      });
    }

    return {
      before() {
        ({ maxComplexity = 15 } = context.options[0] || {});
        filename = context.filename;
      },
      FunctionDeclaration: checkFunction,
      FunctionExpression: checkFunction,
      ArrowFunctionExpression: checkFunction,
    };
  },
});
