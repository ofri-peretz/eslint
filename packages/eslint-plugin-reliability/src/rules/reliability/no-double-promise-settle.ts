/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-double-promise-settle
 * A promise settles once. In `new Promise((resolve, reject) => { ... })`, a
 * second `resolve()` or `reject()` on a path where one was already called and
 * did not return is silently ignored, which hides the real outcome. Reported:
 * a resolver call that some path can reach after another resolver call. The
 * paths followed are `if`/`else`, loops (a call can follow itself on the next
 * iteration), `switch`, labels with `break`/`continue`, and `try`/`catch`/
 * `finally`. A `catch` counts as reachable after a settle when something that
 * can throw follows the settle inside the `try`. Callbacks nested in the
 * executor are checked on their own, each starting unsettled.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'doubleSettle';
type RuleOptions = [];

/**
 * One way of reaching a point: whether a resolver already ran, and which
 * simple conditions (`flag`, `!flag`) are known to hold on the way there.
 */
interface Path {
  settled: boolean;
  facts: Readonly<Record<string, boolean>>;
}

/** Every way of reaching a point; empty when the point is unreachable. */
type State = readonly Path[];

type Fn =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

interface Jump {
  labels: string[];
  loop: boolean;
  swtch: boolean;
  brk: State;
  cont: State;
}

interface TryTrack {
  /** A throwing operation ran on a settled path inside the `try`. */
  thrown: boolean;
  /** A resolver call sits somewhere in the `try` or `catch`. */
  anySettle: boolean;
}

const MAX_PATHS = 16;
const NONE: State = [];

const pathKey = (p: Path) =>
  `${p.settled ? 1 : 0}|${Object.entries(p.facts)
    .sort(([x], [y]) => (x < y ? -1 : 1))
    .map(([k, v]) => `${k}=${v ? 1 : 0}`)
    .join(',')}`;

/** One path with every condition forgotten. */
const forget = (settled: boolean): State => [{ settled, facts: {} }];

const join = (...states: State[]): State => {
  const seen = new Map<string, Path>();
  for (const st of states) for (const p of st) seen.set(pathKey(p), p);
  const all = [...seen.values()];
  if (all.length <= MAX_PATHS) return all;
  // Too many to follow: forget the conditions, keep whether a settle happened.
  const some = (settled: boolean): State =>
    all.some((p) => p.settled === settled) ? forget(settled) : NONE;
  return [...some(true), ...some(false)];
};

const settledIn = (st: State) => st.some((p) => p.settled);
const markSettled = (st: State): State =>
  st.map((p) => (p.settled ? p : { settled: true, facts: p.facts }));
const THROWING = new Set<string>([
  AST_NODE_TYPES.NewExpression,
  AST_NODE_TYPES.MemberExpression,
  AST_NODE_TYPES.ImportExpression,
  AST_NODE_TYPES.AwaitExpression,
  AST_NODE_TYPES.YieldExpression,
  AST_NODE_TYPES.TaggedTemplateExpression,
]);

const isFunction = (n: TSESTree.Node): boolean =>
  n.type === AST_NODE_TYPES.FunctionExpression ||
  n.type === AST_NODE_TYPES.ArrowFunctionExpression ||
  n.type === AST_NODE_TYPES.FunctionDeclaration;

export const noDoublePromiseSettle = createRule<RuleOptions, MessageIds>({
  name: 'no-double-promise-settle',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-double-promise-settle.md',
      description:
        'Disallow calling a promise resolver again after it was already called',
    },
    messages: {
      doubleSettle: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Promise settled twice',
        description:
          '`{{name}}()` runs after the promise may already be settled, so this call is ignored',
        severity: 'MEDIUM',
        fix: 'Return after the first settle, or put the calls in an if / else',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-double-promise-settle.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** Identifiers that refer to a resolver of one executor, innermost last. */
    const stack: { node: TSESTree.NewExpression; refs: Set<TSESTree.Node> }[] =
      [];
    const executors = new WeakSet<TSESTree.Node>();

    /** The resolver variables of the executor that are never reassigned. */
    function resolverRefs(fn: Fn): Set<TSESTree.Node> {
      const refs = new Set<TSESTree.Node>();
      for (const param of fn.params.slice(0, 2)) {
        if (param.type !== AST_NODE_TYPES.Identifier) continue;
        const variable = context.sourceCode
          .getDeclaredVariables(fn)
          .find((v) => v.name === param.name);
        if (variable && !variable.references.some((r) => r.isWrite()))
          for (const r of variable.references) refs.add(r.identifier);
      }
      return refs;
    }

    function check(fn: Fn, refs: Set<TSESTree.Node>) {
      if (fn.body.type !== AST_NODE_TYPES.BlockStatement || refs.size === 0)
        return;
      const keys = context.sourceCode.visitorKeys;
      const reported = new Set<TSESTree.Node>();
      const jumps: Jump[] = [];
      const tries: TryTrack[] = [];
      let silent = 0;
      let pendingLabels: string[] = [];

      /** Visit every node under `root` (nested functions included). */
      function walk(root: TSESTree.Node, visit: (n: TSESTree.Node) => void) {
        visit(root);
        for (const key of keys[root.type]!) {
          const child = (root as unknown as Record<string, unknown>)[key];
          for (const c of Array.isArray(child) ? child : [child])
            if (c && typeof c === 'object' && 'type' in c)
              walk(c as TSESTree.Node, visit);
        }
      }

      /**
       * Names a condition may be tracked by: never assigned and not declared
       * in the function, so the same name means the same value on every path.
       */
      const untracked = new Set<string>();
      walk(fn.body, (n) => {
        if (n.type === AST_NODE_TYPES.VariableDeclarator)
          walk(n.id, (id) => {
            if (id.type === AST_NODE_TYPES.Identifier) untracked.add(id.name);
          });
        const target =
          n.type === AST_NODE_TYPES.AssignmentExpression
            ? n.left
            : n.type === AST_NODE_TYPES.UpdateExpression
              ? n.argument
              : n.type === AST_NODE_TYPES.ForInStatement ||
                  n.type === AST_NODE_TYPES.ForOfStatement
                ? n.left
                : undefined;
        if (target)
          walk(target, (id) => {
            if (id.type === AST_NODE_TYPES.Identifier) untracked.add(id.name);
          });
      });

      /** `flag` or `!flag` as a known condition, or undefined. */
      function fact(
        test: TSESTree.Node,
      ): { name: string; value: boolean } | undefined {
        const e = unwrapTypeSyntax(test);
        if (e.type === AST_NODE_TYPES.Identifier)
          return untracked.has(e.name)
            ? undefined
            : { name: e.name, value: true };
        if (e.type === AST_NODE_TYPES.UnaryExpression && e.operator === '!') {
          const inner = fact(e.argument);
          return inner && { name: inner.name, value: !inner.value };
        }
        return undefined;
      }

      /** The paths on which `test` evaluates to `truth`. */
      function refine(st: State, test: TSESTree.Node, truth: boolean): State {
        const f = fact(test);
        if (!f) return st;
        const want = f.value === truth;
        const out: Path[] = [];
        for (const p of st) {
          const known = p.facts[f.name];
          if (known !== undefined && known !== want) continue;
          out.push(
            known === undefined
              ? { settled: p.settled, facts: { ...p.facts, [f.name]: want } }
              : p,
          );
        }
        return out;
      }

      /** The resolver a call expression invokes, or undefined. */
      function resolverCall(
        node: TSESTree.Node,
      ): { call: TSESTree.CallExpression; name: string } | undefined {
        const e = unwrapTypeSyntax(node);
        if (
          e.type !== AST_NODE_TYPES.CallExpression ||
          e.callee.type !== AST_NODE_TYPES.Identifier ||
          !refs.has(e.callee)
        )
          return undefined;
        return { call: e, name: e.callee.name };
      }

      /** Can evaluating this node throw? Resolver calls and nested functions do not count. */
      function mayThrow(node: TSESTree.Node): boolean {
        if (isFunction(node)) return false;
        if (node.type === AST_NODE_TYPES.CallExpression) {
          if (!resolverCall(node)) return true;
          return node.arguments.some(mayThrow);
        }
        if (THROWING.has(node.type)) return true;
        for (const key of keys[node.type]!) {
          const child = (node as unknown as Record<string, unknown>)[key];
          for (const c of Array.isArray(child) ? child : [child])
            if (
              c &&
              typeof c === 'object' &&
              'type' in c &&
              mayThrow(c as TSESTree.Node)
            )
              return true;
        }
        return false;
      }

      function noteThrow(node: TSESTree.Node, st: State) {
        if (tries.length > 0 && settledIn(st) && mayThrow(node))
          for (const t of tries) t.thrown = true;
      }

      function flow(node: TSESTree.Node, st: State): State {
        const e = unwrapTypeSyntax(node);
        switch (e.type) {
          case AST_NODE_TYPES.CallExpression: {
            const hit = resolverCall(e);
            let cur = hit ? st : flow(e.callee, st);
            for (const arg of e.arguments) cur = flow(arg, cur);
            if (!hit) return cur;
            if (settledIn(cur) && !silent && !reported.has(e)) {
              reported.add(e);
              context.report({
                node: e,
                messageId: 'doubleSettle',
                data: { name: hit.name },
              });
            }
            for (const t of tries) t.anySettle = true;
            return markSettled(cur);
          }
          case AST_NODE_TYPES.LogicalExpression: {
            const left = flow(e.left, st);
            return join(left, flow(e.right, left));
          }
          case AST_NODE_TYPES.ConditionalExpression: {
            const test = flow(e.test, st);
            return join(flow(e.consequent, test), flow(e.alternate, test));
          }
          case AST_NODE_TYPES.SequenceExpression:
            return e.expressions.reduce((cur, x) => flow(x, cur), st);
          case AST_NODE_TYPES.AssignmentExpression:
            return flow(e.right, st);
          case AST_NODE_TYPES.AwaitExpression:
          case AST_NODE_TYPES.UnaryExpression:
            return flow(e.argument, st);
          case AST_NODE_TYPES.ChainExpression:
            return flow(e.expression, st);
          default:
            return st;
        }
      }

      function expr(node: TSESTree.Node | null, st: State): State {
        if (!node || st.length === 0) return st;
        noteThrow(node, st);
        return flow(node, st);
      }

      const alwaysTrue = (test: TSESTree.Expression | null) =>
        test === null ||
        (test.type === AST_NODE_TYPES.Literal && Boolean(test.value));

      function pushJump(loop: boolean, swtch: boolean): Jump {
        const jump: Jump = {
          labels: pendingLabels,
          loop,
          swtch,
          brk: NONE,
          cont: NONE,
        };
        pendingLabels = [];
        jumps.push(jump);
        return jump;
      }

      /** Run a loop body to a fixpoint: a settle can reach the next iteration. */
      function loop(
        inS: State,
        pass: (head: State, jump: Jump) => { back: State; out: State },
      ): State {
        const jump = pushJump(true, false);
        let head = inS;
        let out: State = NONE;
        for (let i = 0; i < MAX_PATHS * 2; i++) {
          const r = pass(head, jump);
          out = r.out;
          const next = join(head, r.back);
          if (next.length === head.length) break;
          head = next;
        }
        jumps.pop();
        return join(out, jump.brk);
      }

      function stmt(node: TSESTree.Statement, inS: State): State {
        if (inS.length === 0) return NONE;
        switch (node.type) {
          case AST_NODE_TYPES.ExpressionStatement:
            return expr(node.expression, inS);
          case AST_NODE_TYPES.VariableDeclaration: {
            let cur = inS;
            for (const d of node.declarations) cur = expr(d.init, cur);
            return cur;
          }
          case AST_NODE_TYPES.ReturnStatement:
            expr(node.argument, inS);
            return NONE;
          case AST_NODE_TYPES.ThrowStatement:
            expr(node.argument, inS);
            if (settledIn(inS)) for (const t of tries) t.thrown = true;
            return NONE;
          case AST_NODE_TYPES.BlockStatement:
            return list(node.body, inS);
          case AST_NODE_TYPES.IfStatement: {
            const test = expr(node.test, inS);
            const a = stmt(node.consequent, refine(test, node.test, true));
            const elseIn = refine(test, node.test, false);
            return join(
              a,
              node.alternate ? stmt(node.alternate, elseIn) : elseIn,
            );
          }
          case AST_NODE_TYPES.WhileStatement:
            return loop(inS, (head, jump) => {
              const t = expr(node.test, head);
              const b = stmt(node.body, refine(t, node.test, true));
              return {
                back: join(b, jump.cont),
                out: alwaysTrue(node.test) ? NONE : refine(t, node.test, false),
              };
            });
          case AST_NODE_TYPES.DoWhileStatement:
            return loop(inS, (head, jump) => {
              const b = join(stmt(node.body, head), jump.cont);
              const t = expr(node.test, b);
              return { back: t, out: alwaysTrue(node.test) ? NONE : t };
            });
          case AST_NODE_TYPES.ForStatement: {
            const init = node.init
              ? node.init.type === AST_NODE_TYPES.VariableDeclaration
                ? stmt(node.init, inS)
                : expr(node.init, inS)
              : inS;
            return loop(init, (head, jump) => {
              const t = expr(node.test, head);
              const b = join(stmt(node.body, t), jump.cont);
              return {
                back: expr(node.update, b),
                out: alwaysTrue(node.test) ? NONE : t,
              };
            });
          }
          case AST_NODE_TYPES.ForInStatement:
          case AST_NODE_TYPES.ForOfStatement:
            return loop(expr(node.right, inS), (head, jump) => ({
              back: join(stmt(node.body, head), jump.cont),
              out: head,
            }));
          case AST_NODE_TYPES.LabeledStatement: {
            pendingLabels.push(node.label.name);
            const body = node.body;
            if (
              body.type === AST_NODE_TYPES.WhileStatement ||
              body.type === AST_NODE_TYPES.DoWhileStatement ||
              body.type === AST_NODE_TYPES.ForStatement ||
              body.type === AST_NODE_TYPES.ForInStatement ||
              body.type === AST_NODE_TYPES.ForOfStatement ||
              body.type === AST_NODE_TYPES.SwitchStatement ||
              body.type === AST_NODE_TYPES.LabeledStatement
            )
              return stmt(body, inS);
            const jump = pushJump(false, false);
            const out = stmt(body, inS);
            jumps.pop();
            return join(out, jump.brk);
          }
          case AST_NODE_TYPES.BreakStatement: {
            const label = node.label?.name;
            const target = [...jumps]
              .reverse()
              .find((j) =>
                label ? j.labels.includes(label) : j.loop || j.swtch,
              );
            (target as Jump).brk = join((target as Jump).brk, inS);
            return NONE;
          }
          case AST_NODE_TYPES.ContinueStatement: {
            const label = node.label?.name;
            const target = [...jumps]
              .reverse()
              .find((j) => j.loop && (!label || j.labels.includes(label)));
            (target as Jump).cont = join((target as Jump).cont, inS);
            return NONE;
          }
          case AST_NODE_TYPES.SwitchStatement: {
            const d = expr(node.discriminant, inS);
            const jump = pushJump(false, true);
            let prev: State = NONE;
            let hasDefault = false;
            for (const c of node.cases) {
              if (c.test) expr(c.test, d);
              else hasDefault = true;
              prev = list(c.consequent, join(d, prev));
            }
            jumps.pop();
            return join(prev, jump.brk, hasDefault ? NONE : d);
          }
          case AST_NODE_TYPES.TryStatement: {
            const track: TryTrack = { thrown: false, anySettle: false };
            tries.push(track);
            const tryOut = stmt(node.block, inS);
            const catchOut = node.handler
              ? stmt(node.handler.body, forget(track.thrown))
              : NONE;
            tries.pop();
            const normal = join(tryOut, catchOut);
            if (!node.finalizer) return normal;
            const fin = stmt(
              node.finalizer,
              forget(settledIn(inS) || track.anySettle),
            );
            if (fin.length === 0 || normal.length === 0) return NONE;
            silent++;
            const after = stmt(node.finalizer, normal);
            silent--;
            return after;
          }
          default:
            return inS;
        }
      }

      function list(body: TSESTree.Statement[], inS: State): State {
        let cur = inS;
        for (const node of body) cur = stmt(node, cur);
        return cur;
      }

      list(fn.body.body, forget(false));
    }

    return {
      before() {
        stack.length = 0;
      },
      NewExpression(node: TSESTree.NewExpression) {
        const executor =
          node.arguments[0] && unwrapTypeSyntax(node.arguments[0]);
        if (
          node.arguments.length !== 1 ||
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== 'Promise' ||
          !isGlobalReference(node.callee, context.sourceCode) ||
          (executor?.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
            executor?.type !== AST_NODE_TYPES.FunctionExpression)
        )
          return;
        const refs = resolverRefs(executor);
        executors.add(executor);
        stack.push({ node, refs });
        if (!executor.generator) check(executor, refs);
      },
      'NewExpression:exit'(node: TSESTree.NewExpression) {
        if (stack[stack.length - 1]?.node === node) stack.pop();
      },
      /** A callback inside an executor settles on its own paths. */
      'ArrowFunctionExpression, FunctionExpression, FunctionDeclaration'(
        node: Fn,
      ) {
        const top = stack[stack.length - 1];
        if (top && !executors.has(node)) check(node, top.refs);
      },
    };
  },
});
