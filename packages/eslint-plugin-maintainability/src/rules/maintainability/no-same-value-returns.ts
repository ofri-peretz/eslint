/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-same-value-returns
 * A function whose every return gives the same constant (or the same untouched
 * local) never tells its caller anything: the branches that lead to each
 * return are decoration. A function that can also fall off its end, or throw,
 * returns something else too and is left alone, as is one whose branches
 * do work before they return.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'sameValueReturns';
type RuleOptions = [];

type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;
type Frame = {
  fn: FunctionNode;
  returns: TSESTree.ReturnStatement[];
  uncaughtThrow: boolean;
  ifs: TSESTree.IfStatement[];
};
type Constant = { value: unknown } | null;

const UNARY: Record<string, ((v: any) => unknown) | undefined> = {
  '!': (v) => !v,
  '-': (v) => -v,
  '+': (v) => +v,
  '~': (v) => ~v,
  typeof: (v) => typeof v,
  void: () => undefined,
};

/** The compile-time value of `node`, or null when it is not a constant. */
const constantOf = (node: TSESTree.Node): Constant => {
  switch (node.type) {
    case AST_NODE_TYPES.Literal:
      return 'regex' in node ? null : { value: node.value };
    case AST_NODE_TYPES.TemplateLiteral:
      return node.expressions.length === 0
        ? { value: node.quasis[0].value.cooked }
        : null;
    case AST_NODE_TYPES.UnaryExpression: {
      const arg = constantOf(node.argument);
      const fold = UNARY[node.operator];
      return arg && fold ? { value: fold(arg.value as any) } : null;
    }
    default:
      return null;
  }
};

const keyOf = (c: { value: unknown }) =>
  `${typeof c.value}:${Object.is(c.value, -0) ? '-0' : String(c.value)}`;

/** True when control cannot run off the end of `statement`. */
const terminates = (statement: TSESTree.Statement | null): boolean => {
  if (!statement) return false;
  switch (statement.type) {
    case AST_NODE_TYPES.ReturnStatement:
    case AST_NODE_TYPES.ThrowStatement:
      return true;
    case AST_NODE_TYPES.BlockStatement:
      return statement.body.some(terminates);
    case AST_NODE_TYPES.IfStatement:
      return (
        terminates(statement.consequent) && terminates(statement.alternate)
      );
    case AST_NODE_TYPES.SwitchStatement:
      return (
        statement.cases.some((c) => !c.test) &&
        statement.cases.every(
          (c) => c.consequent.length === 0 || c.consequent.some(terminates),
        ) &&
        statement.cases.at(-1)!.consequent.some(terminates)
      );
    case AST_NODE_TYPES.TryStatement:
      return (
        terminates(statement.finalizer) ||
        (terminates(statement.block) &&
          (!statement.handler || terminates(statement.handler.body)))
      );
    default:
      return false;
  }
};

export const noSameValueReturns = createRule<RuleOptions, MessageIds>({
  name: 'no-same-value-returns',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-same-value-returns.md',
      description:
        'Disallow a function whose every return gives the same value',
    },
    messages: {
      sameValueReturns: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Every return gives the same value',
        description:
          'All {{count}} returns of this function give the same value, so the caller learns nothing from the result',
        severity: 'LOW',
        fix: 'Return nothing, or make the return value say which path ran',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-same-value-returns.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const frames: Frame[] = [];

    /** Does anything under `node` (not inside a nested function) satisfy `pred`? */
    const some = (
      node: TSESTree.Node,
      pred: (n: TSESTree.Node) => boolean,
    ): boolean => {
      if (pred(node)) return true;
      for (const key of context.sourceCode.visitorKeys[node.type]) {
        const child = (node as any)[key];
        for (const c of Array.isArray(child) ? child : [child])
          if (c && !/^(Function|ArrowFunction)/.test(c.type) && some(c, pred))
            return true;
      }
      return false;
    };

    /** The variable `id` reads, when it lives inside `fn`. */
    const localVariable = (id: TSESTree.Identifier, fn: FunctionNode) => {
      for (
        let s: TSESLint.Scope.Scope | null = context.sourceCode.getScope(id);
        s;
        s = s.upper
      ) {
        const v = s.set.get(id.name);
        if (!v) continue;
        const def = v.defs[0];
        // A parameter handed back by an anonymous function (a pipeline step, a
        // hook that must return its input) is the caller's contract, not a
        // constant it can ignore. A declared function chose its own shape.
        return def &&
          (def.type !== 'Parameter' ||
            fn.type === AST_NODE_TYPES.FunctionDeclaration) &&
          def.name.range[0] >= fn.range[0] &&
          def.name.range[1] <= fn.range[1]
          ? v
          : null;
      }
      return null;
    };

    const insideLoop = (node: TSESTree.Node, fn: FunctionNode) => {
      for (let p = node.parent; p && p !== fn; p = p.parent)
        if (
          p.type === AST_NODE_TYPES.WhileStatement ||
          p.type === AST_NODE_TYPES.DoWhileStatement ||
          p.type === AST_NODE_TYPES.ForStatement ||
          p.type === AST_NODE_TYPES.ForInStatement ||
          p.type === AST_NODE_TYPES.ForOfStatement
        )
          return true;
      return false;
    };

    const analyse = ({ fn, returns, uncaughtThrow, ifs }: Frame) => {
      if (
        returns.length < 2 ||
        uncaughtThrow ||
        fn.body.type !== AST_NODE_TYPES.BlockStatement ||
        (fn as TSESTree.FunctionExpression).generator ||
        !terminates(fn.body) ||
        returns.some((r) => !r.argument)
      )
        return;
      const args = returns.map((r) => r.argument as TSESTree.Expression);

      // Every return must give the same constant, or the same local variable.
      const constants = args.map(constantOf);
      let sameConstant = constants.every((c) => c);
      if (sameConstant) {
        const keys = new Set(
          constants.map((c) => keyOf(c as { value: unknown })),
        );
        sameConstant = keys.size === 1;
      }
      let sameLocal = false;
      if (!sameConstant) {
        const ids = args.filter(
          (a): a is TSESTree.Identifier => a.type === AST_NODE_TYPES.Identifier,
        );
        if (
          ids.length !== args.length ||
          new Set(ids.map((i) => i.name)).size !== 1
        )
          return;
        const variable = localVariable(ids[0], fn);
        if (!variable) return;
        const first = returns[0].range[0];
        // Anything else touching the variable after the first return may change it.
        if (
          variable.references.some(
            (r) =>
              (r.identifier.range[0] > first &&
                !ids.includes(r.identifier as never)) ||
              (r.isWrite() &&
                r.from.variableScope !== variable.scope.variableScope) ||
              // Source order lies inside a loop: the next pass rewrites it.
              (r.isWrite() && !r.init && insideLoop(r.identifier, fn)),
          )
        )
          return;
        sameLocal = true;
      }

      // A branch that does work and returns nothing: the value still signals "done".
      if (
        sameLocal &&
        ifs.some(
          (i) =>
            !some(i, (n) => n.type === AST_NODE_TYPES.ReturnStatement) &&
            some(
              i,
              (n) =>
                n.type === AST_NODE_TYPES.CallExpression ||
                n.type === AST_NODE_TYPES.AssignmentExpression,
            ),
        )
      )
        return;

      // Every early return that does work first means the value is a status, not a result.
      const early = returns.filter((r) => r.parent !== fn.body);
      const pure = early.filter((r) => {
        const p = r.parent;
        return (
          p.type === AST_NODE_TYPES.IfStatement ||
          (p.type === AST_NODE_TYPES.BlockStatement && p.body.length === 1) ||
          (p.type === AST_NODE_TYPES.SwitchCase && p.consequent.length === 1)
        );
      });
      if (pure.length === 0) return;

      context.report({
        node: returns[0],
        messageId: 'sameValueReturns',
        data: { count: String(returns.length) },
      });
    };

    const enter = (fn: FunctionNode) => {
      frames.push({ fn, returns: [], uncaughtThrow: false, ifs: [] });
    };
    const exit = () => analyse(frames.pop() as Frame);

    return {
      FunctionDeclaration: enter,
      FunctionExpression: enter,
      ArrowFunctionExpression: enter,
      'FunctionDeclaration:exit': exit,
      'FunctionExpression:exit': exit,
      'ArrowFunctionExpression:exit': exit,
      ReturnStatement(node: TSESTree.ReturnStatement) {
        frames.at(-1)?.returns.push(node);
      },
      IfStatement(node: TSESTree.IfStatement) {
        frames.at(-1)?.ifs.push(node);
      },
      ThrowStatement(node: TSESTree.ThrowStatement) {
        const frame = frames.at(-1);
        if (!frame) return;
        let child: TSESTree.Node = node;
        let p = node.parent as TSESTree.Node;
        while (p !== frame.fn) {
          if (
            p.type === AST_NODE_TYPES.TryStatement &&
            p.handler &&
            p.block === child
          )
            return;
          child = p;
          p = p.parent as TSESTree.Node;
        }
        frame.uncaughtThrow = true;
      },
    };
  },
});
