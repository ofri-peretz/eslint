/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-stateful-global-regex
 * A regular expression with the `g` (or `y`) flag remembers where its last
 * match ended in `lastIndex`, and the next `test()` or `exec()` starts there.
 * Three uses of that state are wrong:
 *
 * - `g` together with `y`: the sticky flag already pins every match to
 *   `lastIndex`, so `g` adds nothing.
 * - `while (/re/g.exec(s))`: each iteration builds a new regular expression
 *   with `lastIndex` 0, so the loop never ends when the pattern matches.
 * - one variable holding a global regular expression, tested or executed on
 *   different inputs: after a match the second input is searched from the
 *   middle, and the result flips between calls.
 *
 * Not reported: a regular expression that is run to the end in a loop
 * condition (`while ((m = re.exec(s)))` resets `lastIndex` when `exec`
 * returns null), one whose `lastIndex` the file assigns, and one reset by
 * running it on the empty string.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'globalSticky' | 'loopCondition' | 'differentInputs';
type RuleOptions = [];
type Node = TSESTree.Node;
type RegexNode =
  | TSESTree.RegExpLiteral
  | TSESTree.CallExpression
  | TSESTree.NewExpression;

const FUNCTION_TYPES = new Set<string>([
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.FunctionExpression,
  AST_NODE_TYPES.ArrowFunctionExpression,
]);

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-stateful-global-regex.md';

export const noStatefulGlobalRegex = createRule<RuleOptions, MessageIds>({
  name: 'no-stateful-global-regex',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow regular expressions whose `g` or `y` flag state is misused',
    },
    messages: {
      globalSticky: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Global and sticky flags',
        description:
          'The `y` flag already anchors every match at `lastIndex`, so `g` is shadowed by it',
        severity: 'MEDIUM',
        fix: "Remove the 'g' flag",
        documentationLink: DOC,
      }),
      loopCondition: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Endless regex loop',
        description:
          'A new regular expression is built on every iteration, so its `lastIndex` stays 0 and the loop never ends when it matches',
        severity: 'HIGH',
        fix: 'Assign the regular expression to a variable before the loop',
        documentationLink: DOC,
      }),
      differentInputs: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Stateful regex on several inputs',
        description:
          'This `g` regular expression keeps `lastIndex` between calls and is run on different inputs, so a later input is searched from the middle after a match',
        severity: 'MEDIUM',
        fix: "Remove the 'g' flag, or set `lastIndex = 0` before each use",
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const scopeOf = (node: Node) => context.sourceCode.getScope(node);

    /** Is `RegExp` the global one, not a binding of this file? */
    const isGlobalRegExp = (callee: Node): boolean => {
      if (callee.type !== AST_NODE_TYPES.Identifier || callee.name !== 'RegExp')
        return false;
      for (
        let scope: TSESLint.Scope.Scope | null = scopeOf(callee);
        scope;
        scope = scope.upper
      ) {
        if ((scope.set.get('RegExp')?.defs.length ?? 0) > 0) return false;
      }
      return true;
    };

    /** The flags of a regular expression expression, if they are written out. */
    const flagsOf = (node: Node | null | undefined): string | undefined => {
      if (!node) return undefined;
      if (node.type === AST_NODE_TYPES.Literal && 'regex' in node && node.regex)
        return node.regex.flags;
      if (
        (node.type !== AST_NODE_TYPES.CallExpression &&
          node.type !== AST_NODE_TYPES.NewExpression) ||
        !isGlobalRegExp(node.callee)
      )
        return undefined;
      const flags = node.arguments[1];
      if (!flags) return '';
      if (
        flags.type === AST_NODE_TYPES.Literal &&
        typeof flags.value === 'string'
      )
        return flags.value;
      return undefined;
    };

    /** Is the node, or an expression holding it, the condition of a loop in the same function? */
    const inLoopCondition = (node: Node): boolean => {
      let child: Node = node;
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (FUNCTION_TYPES.has(parent.type)) return false;
        if (
          parent.type === AST_NODE_TYPES.WhileStatement ||
          parent.type === AST_NODE_TYPES.DoWhileStatement ||
          parent.type === AST_NODE_TYPES.ForStatement
        )
          return parent.test === child;
        child = parent;
      }
      return false;
    };

    /** Source text with member names normalized, so `a.b` and `a["b"]` are one input. */
    const inputKey = (node: Node): string => {
      if (node.type === AST_NODE_TYPES.MemberExpression) {
        const name = propertyName(node);
        if (name !== null) return `${inputKey(node.object)}.${name}`;
      }
      const text = staticString(node);
      return text === null
        ? context.sourceCode.getText(node)
        : JSON.stringify(text);
    };

    const checkVariable = (declarator: TSESTree.VariableDeclarator) => {
      const { id, init } = declarator;
      const flags = flagsOf(init);
      if (
        id.type !== AST_NODE_TYPES.Identifier ||
        !init ||
        !flags?.includes('g') ||
        flags.includes('y')
      )
        return;
      const variable = context.sourceCode
        .getDeclaredVariables(declarator)
        .find((candidate) => candidate.name === id.name);
      // One regular expression for the whole life of the variable.
      if (
        !variable ||
        variable.references.filter((ref) => ref.isWrite()).length !== 1
      )
        return;
      const inputs = new Set<string>();
      for (const ref of variable.references) {
        const member = ref.identifier.parent;
        if (
          member.type !== AST_NODE_TYPES.MemberExpression ||
          member.object !== ref.identifier
        )
          continue;
        const name = propertyName(member);
        const parent = member.parent;
        if (name === 'lastIndex') {
          // The file resets or positions it itself: the state is managed.
          if (
            parent.type === AST_NODE_TYPES.AssignmentExpression &&
            parent.left === member
          )
            return;
        } else if (
          (name === 'exec' || name === 'test') &&
          parent.type === AST_NODE_TYPES.CallExpression &&
          parent.callee === member &&
          parent.arguments.length === 1 &&
          parent.arguments[0].type !== AST_NODE_TYPES.SpreadElement &&
          !inLoopCondition(parent)
        ) {
          const [input] = parent.arguments;
          // `re.test('')` is the idiom for resetting a global regex.
          if (staticString(input) === '') return;
          inputs.add(inputKey(input));
        }
      }
      if (inputs.size > 1)
        context.report({ node: init, messageId: 'differentInputs' });
    };

    const checkConstruction = (node: RegexNode) => {
      const flags = flagsOf(node);
      if (flags?.includes('g') && flags.includes('y'))
        context.report({ node, messageId: 'globalSticky' });
    };

    return {
      Literal(node: TSESTree.Literal) {
        if ('regex' in node && node.regex) checkConstruction(node as RegexNode);
      },
      NewExpression: checkConstruction,
      CallExpression(node: TSESTree.CallExpression) {
        checkConstruction(node);
        const { callee } = node;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'exec' ||
          !flagsOf(callee.object)?.includes('g') ||
          !inLoopCondition(node)
        )
          return;
        context.report({ node: callee.object, messageId: 'loopCondition' });
      },
      VariableDeclarator: checkVariable,
    };
  },
});
