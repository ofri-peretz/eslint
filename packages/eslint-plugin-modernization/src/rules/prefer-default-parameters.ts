/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import {
  getParserServices,
  hasParserServices,
  isAnyType,
  isUnknownType,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferDefault';
type RuleOptions = [{ checkFallbackExpressions?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-default-parameters.md';

export const preferDefaultParameters = createRule<RuleOptions, MessageIds>({
  name: 'prefer-default-parameters',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Prefer default parameters and destructuring defaults over fallbacks in the function body.',
    },
    messages: {
      preferDefault: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Default applied in the function body',
        description:
          'A fallback applied in the body (`p = p ?? d`, `p ?? d`) repeats what a default `p = d` already does',
        severity: 'LOW',
        fix: 'Move the default into the parameter list or destructuring pattern: `function f(p = d)`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          checkFallbackExpressions: { type: 'boolean', default: true },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ checkFallbackExpressions: true }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    type Node = TSESTree.Node;
    type Variable = TSESLint.Scope.Variable;

    const literal = (n: Node): boolean => {
      switch (n.type) {
        case 'Literal':
          return true;
        case 'TemplateLiteral':
          return n.expressions.length === 0;
        case 'UnaryExpression':
          return n.operator !== 'delete' && literal(n.argument);
        case 'ArrayExpression':
          return n.elements.every(
            (e) => e !== null && e.type !== 'SpreadElement' && literal(e),
          );
        case 'ObjectExpression':
          return n.properties.every(
            (p) =>
              p.type === 'Property' &&
              (!p.computed || p.key.type === 'Literal') &&
              literal(p.value),
          );
        default:
          return false;
      }
    };

    const lookup = (id: TSESTree.Identifier): Variable | undefined => {
      let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(id);
      while (scope) {
        const variable = scope.set.get(id.name);
        if (variable) return variable;
        scope = scope.upper;
      }
      return undefined;
    };

    /** The child each of these nodes evaluates before anything else can run. */
    const EVALUATED_FIRST: Partial<Record<Node['type'], string>> = {
      ExpressionStatement: 'expression',
      ReturnStatement: 'argument',
      ThrowStatement: 'argument',
      IfStatement: 'test',
      ConditionalExpression: 'test',
      LogicalExpression: 'left',
      BinaryExpression: 'left',
      UnaryExpression: 'argument',
      AwaitExpression: 'argument',
      MemberExpression: 'object',
      AssignmentExpression: 'right',
      TSAsExpression: 'expression',
      TSSatisfiesExpression: 'expression',
      TSNonNullExpression: 'expression',
    };

    const typescript = () =>
      context.sourceCode.parserServices?.esTreeNodeToTSNodeMap !== undefined;

    /** `a.b['c']!` → `a`: the thing a property chain without calls starts at. */
    const rootOf = (value: Node): Node => {
      let n = value;
      for (;;) {
        if (n.type === 'TSNonNullExpression') n = n.expression;
        else if (
          n.type === 'MemberExpression' &&
          (!n.computed || n.property.type === 'Literal')
        )
          n = n.object;
        else return n;
      }
    };

    /** The first operand inside an object literal that can run code. */
    const firstOperand = (value: Node): Node | null => {
      let n = value;
      while (
        n.type === 'TSAsExpression' ||
        n.type === 'TSSatisfiesExpression' ||
        n.type === 'TSNonNullExpression'
      )
        n = n.expression;
      if (n.type === 'ObjectExpression') {
        for (const p of n.properties) {
          if (p.type !== 'Property' || (p.computed && p.key.type !== 'Literal'))
            return p;
          const found = firstOperand(p.value);
          if (found) return found;
        }
        return null;
      }
      const root = rootOf(n).type;
      return literal(n) ||
        root === 'Identifier' ||
        root === 'ThisExpression' ||
        n.type === 'ArrowFunctionExpression' ||
        n.type === 'FunctionExpression'
        ? null
        : n;
    };

    /** Whether `expression` is the first thing calling `fn` evaluates. */
    const immediate = (
      fn: TSESTree.FunctionLike | null,
      binding: TSESTree.Node,
      expression: Node,
    ): boolean => {
      const holder = binding.parent!;
      const parameter = holder.type === 'Property' ? holder.parent! : binding;
      const position = ((fn?.params ?? []) as Node[]).indexOf(
        parameter as Node,
      );
      // a generator reads its parameters long before its body runs
      if (
        !fn ||
        position < 0 ||
        fn.generator ||
        fn.params.slice(position + 1).some((p) => p.type !== 'Identifier')
      )
        return false;
      let current: Node | null | undefined = fn.body;
      while (current && current !== expression) {
        if (current.type === 'BlockStatement') current = current.body[0];
        else if (current.type === 'VariableDeclaration') {
          const [first]: TSESTree.VariableDeclarator[] = current.declarations;
          current = first.id.type === 'Identifier' ? first.init : null;
        } else if (current.type === 'ObjectExpression') {
          current = firstOperand(current);
        } else {
          const key: string | undefined = EVALUATED_FIRST[current.type];
          current = key
            ? (current as unknown as Record<string, Node | null>)[key]
            : null;
        }
      }
      return current === expression;
    };

    /** Whether `this` means the same in `fn`'s parameter list as in its body. */
    const movableThis = (fn: TSESTree.FunctionLike | null): boolean => {
      const method = fn?.parent;
      // TypeScript only types `this` in a parameter list of a class method
      if (method?.type !== 'MethodDefinition') return !typescript();
      return method.kind !== 'constructor';
    };

    /** TypeScript can emit field initializers between parameters and body. */
    const afterFields = (fn: TSESTree.FunctionLike | null): boolean => {
      const method = fn?.parent;
      return (
        method?.type === 'MethodDefinition' &&
        method.kind === 'constructor' &&
        method.parent.body.some(
          (e) => e.type === 'PropertyDefinition' && !e.static && e.value,
        )
      );
    };

    /** A value that means the same when evaluated at `binding`'s position. */
    const movable = (
      value: Node,
      binding: TSESTree.Node,
      fn: TSESTree.FunctionLike | null,
      expression: Node,
    ): boolean => {
      if (literal(value)) return true;
      const root = rootOf(value);
      if (root.type === 'ThisExpression')
        return movableThis(fn) && immediate(fn, binding, expression);
      if (root.type !== 'Identifier') return false;
      const variable = lookup(root);
      const def = variable?.defs[0];
      if (!variable || !def) return false;
      // a property can change, and an import is a live binding: only an
      // immediate read sees the same value
      const now = () => !afterFields(fn) && immediate(fn, binding, expression);
      if (def.type === 'ImportBinding') return now();
      // the default must see the same variable, and it must not be rewritten
      if (
        lookup({ ...root, parent: binding.parent! }) !== variable ||
        variable.references.some((r) => r.isWrite() && !r.init)
      )
        return false;
      const before = def.name.range[1] < binding.range[0];
      const moduleLevel =
        variable.scope.type === 'module' || variable.scope.type === 'global';
      const visible =
        def.type === 'FunctionName'
          ? moduleLevel
          : before &&
            (def.type === 'Parameter' ||
              def.type === 'ClassName' ||
              (def.type === 'Variable' &&
                (moduleLevel || def.parent?.kind === 'const')));
      return visible && (root === value || now());
    };

    /** With types: does `binding ?? d` / `binding || d` differ from a default of `d`? */
    const typeForbids = (
      binding: TSESTree.Identifier,
      operator: string,
      value: Node,
    ): boolean => {
      if (!hasParserServices(context)) return false;
      const services = getParserServices(context);
      const checker = services.program!.getTypeChecker();
      const type = checker.getTypeAtLocation(
        services.esTreeNodeToTSNodeMap.get(binding),
      );
      if (isAnyType(type) || isUnknownType(type)) return true;
      const d: unknown =
        value.type === 'Literal' ? value.value : Symbol('not a primitive');
      return !(type.isUnion() ? type.types : [type]).every((part) => {
        const text = checker.typeToString(part);
        if (text === 'undefined') return true;
        if (text === 'null') return d === null;
        if (operator === '??') return true;
        if (text === 'string') return d === '';
        if (text === 'number') return d === 0;
        if (text === 'boolean' || text === 'false') return d === false;
        if (text === 'true') return true;
        if (text === 'bigint') return false;
        if (text.startsWith('"')) return text !== '""' || d === '';
        if (/^-?\d/.test(text)) return Number(text) !== 0 || d === 0;
        const symbol = checker.getApparentType(part).getSymbol()?.getName();
        return (
          symbol !== undefined &&
          !['String', 'Number', 'Boolean', 'BigInt'].includes(symbol)
        );
      });
    };

    const isUndefined = (n: Node) =>
      n.type === 'Identifier' && n.name === 'undefined';

    /** `p === undefined` (or `!==`, or the `typeof` form): the operator, else null. */
    const undefinedTest = (test: Node, name: string): '===' | '!==' | null => {
      if (
        test.type !== 'BinaryExpression' ||
        (test.operator !== '===' && test.operator !== '!==')
      )
        return null;
      const { left, right } = test;
      const isName = (n: Node) => n.type === 'Identifier' && n.name === name;
      const direct =
        (isName(left) && isUndefined(right)) ||
        (isUndefined(left) && isName(right));
      const typed =
        left.type === 'UnaryExpression' &&
        left.operator === 'typeof' &&
        isName(left.argument) &&
        right.type === 'Literal' &&
        right.value === 'undefined';
      return direct || typed ? test.operator : null;
    };

    /** `p === undefined ? d : p` → d. */
    const conditionalDefault = (
      n: Node,
      name: string,
    ): TSESTree.Expression | null => {
      if (n.type !== 'ConditionalExpression') return null;
      const operator = undefinedTest(n.test, name);
      if (!operator) return null;
      const [own, other] =
        operator === '==='
          ? [n.alternate, n.consequent]
          : [n.consequent, n.alternate];
      return own.type === 'Identifier' && own.name === name ? other : null;
    };

    /** A statement that reassigns `name` with its own fallback. */
    const reassignment = (
      statement: Node,
      name: string,
    ): { operator: string; value: Node; node: Node } | null => {
      const isName = (n: Node) => n.type === 'Identifier' && n.name === name;
      if (statement.type === 'IfStatement') {
        if (
          statement.alternate ||
          undefinedTest(statement.test, name) !== '==='
        )
          return null;
        let inner: TSESTree.Statement | undefined = statement.consequent;
        if (inner.type === 'BlockStatement')
          inner = inner.body.length === 1 ? inner.body[0] : undefined;
        if (inner?.type !== 'ExpressionStatement') return null;
        const e = inner.expression;
        return e.type === 'AssignmentExpression' &&
          e.operator === '=' &&
          isName(e.left)
          ? { operator: '===', value: e.right, node: statement }
          : null;
      }
      if (statement.type !== 'ExpressionStatement') return null;
      const e = statement.expression;
      if (e.type !== 'AssignmentExpression' || !isName(e.left)) return null;
      if (e.operator === '??=' || e.operator === '||=')
        return {
          operator: e.operator === '??=' ? '??' : '||',
          value: e.right,
          node: statement,
        };
      if (e.operator !== '=') return null;
      const right = e.right;
      if (
        right.type === 'LogicalExpression' &&
        right.operator !== '&&' &&
        isName(right.left)
      )
        return {
          operator: right.operator,
          value: right.right,
          node: statement,
        };
      const value = conditionalDefault(right, name);
      return value ? { operator: '===', value, node: statement } : null;
    };

    const discarded = (node: Node): boolean => {
      const parent = node.parent!;
      switch (parent.type) {
        case 'ExpressionStatement':
          return true;
        case 'UnaryExpression':
          return parent.operator === 'void' || parent.operator === 'delete';
        case 'ForStatement':
          return parent.init === node || parent.update === node;
        case 'SequenceExpression':
          return (
            parent.expressions[parent.expressions.length - 1] !== node ||
            discarded(parent)
          );
        case 'ConditionalExpression':
          return parent.test !== node && discarded(parent);
        case 'LogicalExpression':
          return parent.right === node && discarded(parent);
        case 'TSAsExpression':
        case 'TSSatisfiesExpression':
        case 'TSNonNullExpression':
          return discarded(parent);
        default:
          return false;
      }
    };

    const CALLS = new Set([
      'CallExpression',
      'NewExpression',
      'TaggedTemplateExpression',
      'AwaitExpression',
      'YieldExpression',
    ]);
    const calls = (node: Node): boolean => {
      if (CALLS.has(node.type)) return true;
      for (const key of Object.keys(node)) {
        if (key === 'parent') continue;
        const v = (node as unknown as Record<string, unknown>)[key];
        for (const k of Array.isArray(v) ? v : [v]) {
          const type = (k as { type?: unknown } | null | undefined)?.type;
          if (typeof type === 'string' && calls(k as Node)) return true;
        }
      }
      return false;
    };

    const checkReassignment = (
      fn: TSESTree.FunctionLike,
      variable: Variable,
      binding: TSESTree.Identifier,
    ): boolean => {
      if (fn.body?.type !== 'BlockStatement') return false;
      const references = variable.references
        .filter((r) => r.identifier !== binding)
        .sort((a, b) => a.identifier.range[0] - b.identifier.range[0]);
      const first = references[0]?.identifier;
      if (!first) return false;
      const index = fn.body.body.findIndex(
        (s) => s.range[0] <= first.range[0] && first.range[1] <= s.range[1],
      );
      const statement = fn.body.body[index];
      const found = statement && reassignment(statement, binding.name);
      if (!found) return false;
      // nothing before it may run code that sees the binding
      const earlier = fn.body.body.slice(0, index);
      const captured = references.some(
        (r) => r.from.variableScope.block !== fn,
      );
      if (earlier.some(calls) || (earlier.length > 0 && captured)) return false;
      // TypeScript: a default drops `undefined` from the type later writes see
      if (
        typescript() &&
        references.some(
          (r) => r.isWrite() && r.identifier.range[0] >= statement.range[1],
        )
      )
        return false;
      const expression =
        statement.type === 'IfStatement' ? statement : found.value.parent!;
      if (
        !movable(found.value, binding, fn, expression) ||
        typeForbids(
          binding,
          found.operator === '===' ? '??' : found.operator,
          found.value,
        )
      )
        return false;
      context.report({ node: found.node, messageId: 'preferDefault' });
      return true;
    };

    const checkFallbacks = (
      fn: TSESTree.FunctionLike | null,
      variable: Variable,
      binding: TSESTree.Identifier,
    ) => {
      const references = variable.references.filter(
        (r) => r.identifier !== binding,
      );
      if (references.length === 0 || references.some((r) => r.isWrite()))
        return;
      const seen = new Set<Node>();
      let key: string | null = null;
      let report: Node | null = null;
      for (const reference of references) {
        const id = reference.identifier as TSESTree.Identifier;
        let use: Node = id.parent!;
        let operator: string;
        let value: TSESTree.Node;
        if (
          use.type === 'LogicalExpression' &&
          use.left === id &&
          use.operator !== '&&'
        ) {
          operator = use.operator;
          value = use.right;
        } else {
          while (
            use.type === 'BinaryExpression' ||
            use.type === 'UnaryExpression'
          )
            use = use.parent!;
          const other = conditionalDefault(use, id.name);
          if (!other) return;
          operator = '===';
          value = other;
        }
        if (seen.has(use)) continue;
        seen.add(use);
        const text = operator + context.sourceCode.getText(value);
        if ((key !== null && key !== text) || discarded(use)) return;
        key = text;
        if (
          !movable(value, binding, fn, use) ||
          typeForbids(binding, operator === '===' ? '??' : operator, value)
        )
          return;
        // `...(x ?? [])` and `new Set(x ?? [])` accept a missing value anyway
        const source = context.sourceCode.getText(value);
        if (
          ['[]', '{}', "''", '""', '``'].includes(source) &&
          (use.parent!.type === 'SpreadElement' ||
            use.parent!.type === 'NewExpression')
        )
          return;
        report ??= use;
      }
      // every pass either returns or records a use, and there is at least one
      context.report({ node: report!, messageId: 'preferDefault' });
    };

    const handle = (
      fn:
        | TSESTree.FunctionDeclaration
        | TSESTree.FunctionExpression
        | TSESTree.ArrowFunctionExpression,
    ) => {
      const parent = fn.parent!;
      if (
        (parent.type === 'MethodDefinition' || parent.type === 'Property') &&
        parent.kind === 'set'
      )
        return;
      if (fn.body.type === 'BlockStatement') {
        const [first] = fn.body.body;
        if (
          first?.type === 'ExpressionStatement' &&
          first.directive === 'use strict'
        )
          return;
      }
      const fallbacks = context.options[0]?.checkFallbackExpressions ?? true;
      for (const variable of context.sourceCode.getDeclaredVariables(fn)) {
        const def = variable.defs[0];
        if (variable.defs.length !== 1) continue;
        const binding = def.name as TSESTree.Identifier;
        const holder = binding.parent!;
        // already has a default, is a rest element, or is the function's own name
        if (
          holder.type === 'RestElement' ||
          (holder.type === 'AssignmentPattern' && holder.left === binding)
        )
          continue;
        if (def.type !== 'Parameter') continue;
        const position = fn.params.indexOf(binding);
        if (position >= 0) {
          const optional = fn.params
            .slice(position + 1)
            .every(
              (p) =>
                p.type === 'AssignmentPattern' ||
                p.type === 'RestElement' ||
                (p.type === 'Identifier' && p.optional),
            );
          if (!optional) continue;
        } else if (holder.type !== 'Property' && holder.type !== 'ArrayPattern')
          continue;
        if (checkReassignment(fn, variable, binding)) continue;
        if (fallbacks) checkFallbacks(fn, variable, binding);
      }
    };

    /** `const { a } = x; a ?? d` → `const { a = d } = x`. */
    const handleDestructuring = (node: TSESTree.VariableDeclarator) => {
      const declaration = node.parent as TSESTree.VariableDeclaration;
      if (
        node.id.type === 'Identifier' ||
        (declaration.kind !== 'const' && declaration.kind !== 'let') ||
        declaration.parent.type === 'ExportNamedDeclaration' ||
        !(context.options[0]?.checkFallbackExpressions ?? true)
      )
        return;
      for (const variable of context.sourceCode.getDeclaredVariables(node)) {
        const binding = variable.defs[0].name as TSESTree.Identifier;
        const holder = binding.parent!.type;
        if (
          variable.defs.length === 1 &&
          (holder === 'Property' || holder === 'ArrayPattern')
        )
          checkFallbacks(null, variable, binding);
      }
    };

    return {
      VariableDeclarator: handleDestructuring,
      FunctionDeclaration: handle,
      FunctionExpression: handle,
      ArrowFunctionExpression: handle,
    };
  },
});
