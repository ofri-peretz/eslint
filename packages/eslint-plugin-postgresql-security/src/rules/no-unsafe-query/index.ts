import { RuleCreator } from '@interlace/eslint-devkit';
/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import {
  TSESLint,
  AST_NODE_TYPES,
  TSESTree,
  formatLLMMessage,
  MessageIcons,
  isStaticExpression,
  staticString,
  propertyName,
  objectKeyName,
  resolveModuleBinding,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import { NoUnsafeQueryOptions } from '../../types';
import { usesPostgres } from '../../utils';
import {
  envOf,
  exportedValue,
  follow,
  importOrigin,
  returnedValue,
  type Env,
  type Value,
} from '../../utils/cross-file';

/**
 * Methods that hand a raw SQL string to the server.
 *
 * `query` alone was the whole sink list, and `pool.execute(...)` — the spelling
 * every `mysql2`-shaped codebase carries over to `pg`, and the one node-postgres
 * itself accepts on a prepared statement — walked straight past the rule.
 *
 * pg-promise (`db.any/one/none/…`) and postgres.js (`sql.unsafe`) are in the
 * module gate's package list, yet their query methods were never sinks: the
 * gate opened and the rule then looked only at `.query`. Every name here is an
 * exact member of one of those closed API surfaces, and a call is reported
 * only when its first argument is ALSO a SQL statement built from a raw value,
 * so `list.any((x) => …)` stays out.
 */
const SQL_SINK_METHODS: ReadonlySet<string> = new Set([
  'query',
  'execute',
  // pg-promise
  'none',
  'one',
  'oneOrNone',
  'many',
  'manyOrNone',
  'any',
  'result',
  'multi',
  'multiResult',
  // postgres.js — the documented raw-SQL escape hatch
  'unsafe',
]);

/**
 * SQL statements, recognised by a verb **and** its companion keyword.
 *
 * Being called `query` is not evidence of being SQL. The rule reported
 * `analytics.query(`event:${req.query.name}`)` — an analytics client, no
 * database anywhere near it — because the method happened to share a name with
 * the pg sink. What makes a string a statement is that it reads like one, so
 * the static half of the expression has to match `SELECT … FROM`,
 * `UPDATE … SET` and the rest. A lone verb is not enough: `'update ' + name` is
 * a status message far more often than it is SQL.
 */
const SQL_STATEMENTS: readonly RegExp[] = [
  // Verb AND companion keyword. `INSERT`, `UPDATE`, `DELETE` and the DDL verbs
  // are never valid without theirs, so requiring it costs no recall.
  /^\s*select\b[\s\S]*\bfrom\b/i,
  /^\s*insert\s+into\b/i,
  /^\s*update\b[\s\S]*\bset\b/i,
  /^\s*delete\s+from\b/i,
  /^\s*replace\s+into\b/i,
  /^\s*merge\s+into\b/i,
  /^\s*with\b[\s\S]*\bas\s*\(/i,
  // `COPY … TO '<path>'` writes a server-side file; requiring FROM let the
  // write direction through every rule in the plugin.
  /^\s*copy\b[\s\S]*\b(?:from|to)\b/i,
  /^\s*grant\b[\s\S]*\bon\b/i,
  /^\s*(create|drop|alter|truncate)\s+(table|index|view|schema|database|sequence|materialized|type|function|trigger|role|user|extension)\b/i,
  // A bare projection has no FROM clause at all — `SELECT 1`,
  // `SELECT nextval('s')`, `SELECT pg_sleep(1)` — and pg codebases are full of
  // them. Anchored, with required whitespace after the verb, so `event:` and
  // `'selected: ' + n` still stay out.
  /^\s*select\s/i,
  // Statements whose operand is the whole statement: `CALL proc(…)`,
  // `LISTEN ch`, `NOTIFY ch, 'payload'`. Each is anchored to the statement's
  // exact grammar so an English sentence starting with the same word is not one.
  /^\s*call\s+[\w".]+\s*\(/i,
  /^\s*(?:un)?listen\s+[\w"*]*\s*(?:;|$)/i,
  /^\s*notify\s+[\w"]*\s*(?:,|;|$)/i,
  // A parenthesised query opens a set operation: `(SELECT …) UNION (SELECT …)`.
  /^\s*\(\s*(?:select|with|values)\b/i,
  // `EXPLAIN [ANALYZE] [(options)] <statement>` runs the statement it explains
  // when ANALYZE is given, and plans it otherwise — either way it is SQL.
  /^\s*explain\b[\s\S]*\b(?:select|insert|update|delete|with|values|merge|execute)\b/i,
  // `SET [SESSION | LOCAL] name { = | TO } …` and the keyword forms. The name
  // may be the interpolated part (`'SET ' + guc + ' = 0'`), so it is optional.
  /^\s*set\s+(?:(?:session|local)\s+)?(?:[\w."]*\s*(?:=|\bto\b)|role\b|time\s+zone\b|transaction\b|constraints\b|session\s+authorization\b)/i,
  // `SHOW name` / `SHOW ALL` — the operand is usually the interpolated part,
  // so required whitespace after the verb is the whole anchor, as for SELECT.
  /^\s*show\s/i,
  // A bare VALUES list is a complete statement: `VALUES (1, 'a'), (2, 'b')`.
  /^\s*values\s*\(/i,
];

/** Methods on the pg API (Client, the module itself) that quote what they are given. */
const PG_ESCAPER_METHODS: ReadonlySet<string> = new Set([
  'escapeIdentifier',
  'escapeLiteral',
]);

/** Global conversions whose result is a number — digits, never SQL. */
const NUMBER_CONVERSIONS: ReadonlySet<string> = new Set([
  'Number',
  'parseInt',
  'parseFloat',
]);

/** Global namespaces every member of which returns a number. */
const NUMBER_NAMESPACES: ReadonlySet<string> = new Set(['Math', 'Number']);

/**
 * Pure text methods: the result holds only characters of the receiver and the
 * arguments, so it is as safe as they are. `'a'.trim()`, `['a', 'b'].join()`.
 */
const PURE_TEXT_METHODS: ReadonlySet<string> = new Set([
  'trim',
  'trimStart',
  'trimEnd',
  'toLowerCase',
  'toUpperCase',
  'join',
  'slice',
  'substring',
  'padStart',
  'padEnd',
  'toString',
  'toFixed',
  'concat',
]);

/** Methods that change an array or object in place. */
const MUTATING_METHODS: ReadonlySet<string> = new Set([
  'push',
  'unshift',
  'splice',
  'fill',
  'copyWithin',
  'set',
  'add',
  'assign',
]);

/**
 * `??=`, `||=`, `&&=`: each either keeps the value or writes its right-hand
 * side, so the right-hand side is one more value the binding can hold — not
 * arithmetic, and not a no-op.
 */
const LOGICAL_ASSIGNMENTS: ReadonlySet<string> = new Set(['??=', '||=', '&&=']);

/** How far a value is followed through bindings and helper returns. */
const MAX_VALUE_HOPS = 8;

/** Array methods whose callback produces each element of the result. */
const MAPPING_METHODS: ReadonlySet<string> = new Set([
  'map',
  'flatMap',
  'from',
]);

/** The literal text of a string expression, ignoring every interpolated value. */
function staticText(node: TSESTree.Node): string {
  if (node.type === AST_NODE_TYPES.TemplateLiteral) {
    return node.quasis.map((q) => q.value.raw).join('');
  }
  if (node.type === AST_NODE_TYPES.BinaryExpression && node.operator === '+') {
    return `${staticText(node.left as TSESTree.Node)}${staticText(node.right)}`;
  }
  return staticString(node) ?? '';
}

/**
 * The static text a string expression ENDS with — what sits immediately in
 * front of whatever is appended next. `'$' + i` ends with nothing static, so
 * `'$' + i + id` does not put `$` in front of `id`.
 */
function trailingText(node: TSESTree.Node): string {
  if (node.type === AST_NODE_TYPES.TemplateLiteral) {
    return (node.quasis.at(-1) as TSESTree.TemplateElement).value.raw;
  }
  if (node.type === AST_NODE_TYPES.BinaryExpression && node.operator === '+') {
    return trailingText(node.right);
  }
  return staticString(node) ?? '';
}

/**
 * SQL comments in front of the statement: `/* tag *\/ SELECT …`, `-- note`.
 * Query tags (sqlcommenter, `/* controller:users *\/`) put them there, and the
 * statement patterns are anchored to the start of the text.
 */
const LEADING_SQL_COMMENTS = /^(?:\s*(?:--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/))+/;

/** Whether the static half of an expression reads as a SQL statement. */
function looksLikeSqlStatement(text: string): boolean {
  const statement = text.replace(LEADING_SQL_COMMENTS, '');
  return SQL_STATEMENTS.some((pattern) => pattern.test(statement));
}

/** The variable a name resolves to, walking outward from `scope`. */
function resolveVariable(
  name: string,
  scope: TSESLint.Scope.Scope | null,
): TSESLint.Scope.Variable | null {
  for (let current = scope; current !== null; current = current.upper) {
    const variable = current.set.get(name);
    if (variable !== undefined) return variable;
  }
  return null;
}

/** Is `name` the JavaScript global, not a binding this file declared? */
function isGlobal(name: string, scope: TSESLint.Scope.Scope): boolean {
  const variable = resolveVariable(name, scope);
  return variable === null || variable.defs.length === 0;
}

/** The initialiser of a `const`-like binding — declared once, never reassigned. */
function singleInit(
  variable: TSESLint.Scope.Variable | null,
): TSESTree.Expression | null {
  if (variable === null) return null;
  if (variable.references.filter((ref) => ref.isWrite()).length !== 1)
    return null;
  const def = variable.defs.find((d) => d.type === 'Variable');
  if (def === undefined) return null;
  return (def.node as TSESTree.VariableDeclarator).init ?? null;
}

/**
 * Is this the static text right before an interpolation a bind-parameter
 * prefix — a single `$`, not the `$$` that opens a dollar-quoted body?
 */
function endsWithPlaceholderPrefix(text: string): boolean {
  return text.endsWith('$') && !text.endsWith('$$');
}

/**
 * Could this expression be a bind-parameter INDEX?
 *
 * `` `AND name = $${params.length}` `` and `` `$${i + 1}` `` are how every
 * dynamic-filter builder numbers its placeholders: the values go in the bound
 * array, and only the `N` of `$N` is interpolated. The shapes accepted are the
 * ones that number things — a counter, `.length`, `.push(…)` (which returns
 * the new length), and arithmetic over those — not request data, a string, or
 * a member such as `req.query.n`.
 */
function isIndexShaped(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  return isNumeric(unwrapTypeSyntax(node), scope, new Set());
}

/** Array methods whose callback receives the element INDEX at this position. */
const INDEX_PARAMETER: ReadonlyMap<string, number> = new Map([
  ['map', 1],
  ['flatMap', 1],
  ['forEach', 1],
  ['filter', 1],
  ['some', 1],
  ['every', 1],
  ['find', 1],
  ['findIndex', 1],
  ['findLast', 1],
  ['findLastIndex', 1],
  ['from', 1],
  ['reduce', 2],
  ['reduceRight', 2],
]);

/**
 * Is this function parameter a number — annotated `: number`, or the index
 * argument an array method passes to its callback?
 */
function isNumericParameter(name: TSESTree.Identifier): boolean {
  if (
    name.typeAnnotation?.typeAnnotation.type === AST_NODE_TYPES.TSNumberKeyword
  )
    return true;
  const fn = name.parent;
  const call = fn?.parent;
  if (
    (fn?.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
      fn?.type !== AST_NODE_TYPES.FunctionExpression) ||
    call?.type !== AST_NODE_TYPES.CallExpression ||
    call.callee.type !== AST_NODE_TYPES.MemberExpression
  ) {
    return false;
  }
  const method = propertyName(call.callee);
  const index = method === null ? undefined : INDEX_PARAMETER.get(method);
  return index !== undefined && fn.params[index] === name;
}

/** The nearest enclosing function parameter spelled `name`, or `null`. */
function enclosingParameter(
  node: TSESTree.Identifier,
): TSESTree.Identifier | null {
  for (
    let current: TSESTree.Node | undefined = node.parent;
    current;
    current = current.parent
  ) {
    if (
      current.type === AST_NODE_TYPES.ArrowFunctionExpression ||
      current.type === AST_NODE_TYPES.FunctionExpression ||
      current.type === AST_NODE_TYPES.FunctionDeclaration
    ) {
      const param = current.params.find(
        (p): p is TSESTree.Identifier =>
          p.type === AST_NODE_TYPES.Identifier && p.name === node.name,
      );
      if (param !== undefined) return param;
    }
  }
  return null;
}

/** Arithmetic whose result is a number whatever its operands are. */
const NUMERIC_OPERATORS: ReadonlySet<string> = new Set([
  '-',
  '*',
  '%',
  '**',
  '|',
  '&',
  '^',
  '<<',
  '>>',
  '>>>',
]);

/**
 * Is this expression a NUMBER — so `$${expr}` can only print a placeholder
 * index? Followed through the bindings of this file: a counter, `.length`,
 * `.push(…)`, a number conversion, arithmetic, a `: number` parameter, the
 * index argument of an array callback. Request data, a string, an untyped
 * parameter or an undeclared name is not.
 */
function isNumeric(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  seen: Set<TSESLint.Scope.Variable>,
): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.Literal:
      return typeof node.value === 'number';
    case AST_NODE_TYPES.UpdateExpression:
      return true;
    case AST_NODE_TYPES.UnaryExpression:
      return (
        node.operator === '+' || node.operator === '-' || node.operator === '~'
      );
    case AST_NODE_TYPES.MemberExpression:
      // Only an array's length is a number. `req.body.x.length` is whatever
      // the client sent: a JSON body can carry `{"length": "1 OR 1=1"}`.
      return (
        propertyName(node) === 'length' && isBuiltArray(node.object, scope)
      );
    case AST_NODE_TYPES.CallExpression:
      return (
        (node.callee.type === AST_NODE_TYPES.MemberExpression &&
          propertyName(node.callee) === 'push') ||
        isNumberConversion(node, scope)
      );
    case AST_NODE_TYPES.BinaryExpression:
      if (node.operator === '+') {
        return (
          isNumeric(node.left as TSESTree.Node, scope, seen) &&
          isNumeric(node.right, scope, seen)
        );
      }
      return NUMERIC_OPERATORS.has(node.operator);
    case AST_NODE_TYPES.Identifier:
      return isNumericBinding(node, scope, seen);
    default:
      return false;
  }
}

/** Calls whose result is always a new array, whatever the receiver held. */
const ARRAY_RETURNING_METHODS: ReadonlySet<string> = new Set([
  'map',
  'filter',
  'slice',
  'concat',
]);

/** Type names that annotate an array: `Array<T>`, `ReadonlyArray<T>`. */
const ARRAY_TYPE_NAMES: ReadonlySet<string> = new Set([
  'Array',
  'ReadonlyArray',
]);

/** Is this type annotation an array type — `T[]`, `Array<T>`, `ReadonlyArray<T>`? */
function isArrayAnnotation(
  annotation: TSESTree.TSTypeAnnotation | undefined,
): boolean {
  const type = annotation?.typeAnnotation;
  if (type?.type === AST_NODE_TYPES.TSArrayType) return true;
  // A qualified name (`ns.Array`) has no `name`, so it is not one of these.
  return (
    type?.type === AST_NODE_TYPES.TSTypeReference &&
    ARRAY_TYPE_NAMES.has((type.typeName as TSESTree.Identifier).name)
  );
}

/**
 * Is this expression an array this file builds — a literal, the result of
 * `.map`/`.filter`/`.slice`/`.concat`, or a binding annotated as an array or
 * declared (and never reassigned) as one of those?
 *
 * The question `$${x.length}` needs answered: only an array's `.length` is
 * guaranteed to be a number.
 */
function isBuiltArray(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  depth = 0,
): boolean {
  const value = unwrapTypeSyntax(node);
  if (value.type === AST_NODE_TYPES.ArrayExpression) return true;
  if (value.type === AST_NODE_TYPES.CallExpression) {
    return (
      value.callee.type === AST_NODE_TYPES.MemberExpression &&
      ARRAY_RETURNING_METHODS.has(propertyName(value.callee) ?? '')
    );
  }
  if (value.type !== AST_NODE_TYPES.Identifier) return false;
  const variable = resolveVariable(value.name, scope);
  const def = variable?.defs[0];
  // `depth`: `const a = b, b = a` would otherwise chase itself forever.
  if (def === undefined || depth >= MAX_VALUE_HOPS) return false;
  if (def.type === 'Parameter') {
    return isArrayAnnotation((def.name as TSESTree.Identifier).typeAnnotation);
  }
  if (def.type !== 'Variable') return false;
  const declarator = def.node as TSESTree.VariableDeclarator;
  if (isArrayAnnotation(declarator.id.typeAnnotation)) return true;
  // Its initialiser, when it is the binding's only write. A `for…of` element
  // has none; a destructured name (`const [x] = [[1]]`) is an element, not
  // the array; a reassigned `let` proves nothing about the value at the use.
  const init = singleInit(variable);
  return (
    init !== null &&
    declarator.id.type === AST_NODE_TYPES.Identifier &&
    isBuiltArray(init, variable!.scope, depth + 1)
  );
}

/** `Number(x)`, `parseInt(x)`, `Math.floor(x)` — a global number conversion. */
function isNumberConversion(
  call: TSESTree.CallExpression,
  scope: TSESLint.Scope.Scope,
): boolean {
  const { callee } = call;
  if (callee.type === AST_NODE_TYPES.Identifier) {
    return NUMBER_CONVERSIONS.has(callee.name) && isGlobal(callee.name, scope);
  }
  return (
    callee.type === AST_NODE_TYPES.MemberExpression &&
    callee.object.type === AST_NODE_TYPES.Identifier &&
    NUMBER_NAMESPACES.has(callee.object.name) &&
    isGlobal(callee.object.name, scope)
  );
}

/** Is every value this identifier's binding can hold a number? */
function isNumericBinding(
  node: TSESTree.Identifier,
  scope: TSESLint.Scope.Scope,
  seen: Set<TSESLint.Scope.Variable>,
): boolean {
  const param = enclosingParameter(node);
  if (param !== null) return isNumericParameter(param);
  const variable = resolveVariable(node.name, scope);
  if (variable === null || variable.defs.length === 0) return false;
  // `n = n + 1` reads the binding it is deciding — assume the other writes decide.
  if (seen.has(variable)) return true;
  seen.add(variable);
  const [def] = variable.defs;
  if (def.type === 'Parameter')
    return isNumericParameter(def.name as TSESTree.Identifier);
  if (def.type !== 'Variable') return false;
  const declarator = def.node as TSESTree.VariableDeclarator;
  if (
    declarator.id.type === AST_NODE_TYPES.Identifier &&
    declarator.id.typeAnnotation?.typeAnnotation.type ===
      AST_NODE_TYPES.TSNumberKeyword
  ) {
    return true;
  }
  // A `for…in` key is a string; a `for…of` element is whatever the list holds.
  const loop = declarator.parent.parent;
  if (
    loop?.type === AST_NODE_TYPES.ForInStatement ||
    loop?.type === AST_NODE_TYPES.ForOfStatement
  ) {
    return false;
  }
  const writes = variable.references.filter((reference) => reference.isWrite());
  return (
    writes.length > 0 &&
    writes.every((write) => {
      const parent = write.identifier.parent;
      if (parent?.type === AST_NODE_TYPES.UpdateExpression) return true;
      if (
        parent?.type === AST_NODE_TYPES.AssignmentExpression &&
        parent.operator !== '=' &&
        !LOGICAL_ASSIGNMENTS.has(parent.operator)
      ) {
        return (
          parent.operator !== '+=' || isNumeric(parent.right, write.from, seen)
        );
      }
      return (
        write.writeExpr != null &&
        isNumeric(
          unwrapTypeSyntax(write.writeExpr as TSESTree.Node),
          write.from,
          seen,
        )
      );
    })
  );
}

/** Is `expression` a placeholder index, given the static text in front of it? */
function isPlaceholderIndex(
  textBefore: string,
  expression: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  return (
    endsWithPlaceholderPrefix(textBefore) && isIndexShaped(expression, scope)
  );
}

/**
 * Does this string expression produce ONLY placeholders and fixed text?
 *
 * The callback of `ids.map((_, i) => `$${i + 1}`)` or
 * `rows.map((r, i) => `($${2 * i + 1}, $${2 * i + 2})`)` — the IN-list and
 * multi-row VALUES idioms.
 */
function isPlaceholderOnly(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (staticString(node) !== null) return true;
  if (node.type === AST_NODE_TYPES.TemplateLiteral) {
    return node.expressions.every((expression, i) =>
      isPlaceholderIndex(node.quasis[i].value.raw, expression, scope),
    );
  }
  if (node.type === AST_NODE_TYPES.BinaryExpression && node.operator === '+') {
    const left = node.left as TSESTree.Node;
    return (
      isPlaceholderOnly(left, scope) &&
      (isPlaceholderOnly(node.right, scope) ||
        isPlaceholderIndex(trailingText(left), node.right, scope))
    );
  }
  return false;
}

/** The expression a callback returns, from a concise body or a trailing `return`. */
function callbackResult(fn: TSESTree.Node): TSESTree.Node | null {
  if (
    fn.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
    fn.type !== AST_NODE_TYPES.FunctionExpression
  ) {
    return null;
  }
  if (fn.body.type !== AST_NODE_TYPES.BlockStatement) return fn.body;
  const last = fn.body.body.at(-1);
  return last?.type === AST_NODE_TYPES.ReturnStatement ? last.argument : null;
}

/** Is this `<arr>.map(cb)` / `Array.from(x, cb)` with a placeholder-only callback? */
function isPlaceholderList(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (node.type === AST_NODE_TYPES.Identifier) {
    const variable = resolveVariable(node.name, scope);
    const init = unwrapTypeSyntax(singleInit(variable));
    // `const tuples = rows.map(…); tuples.join(', ')`
    if (init?.type === AST_NODE_TYPES.CallExpression)
      return isPlaceholderList(init, scope);
    // `const sets = []; sets.push(`name = $${values.length}`); sets.join(', ')`
    return (
      variable !== null &&
      init?.type === AST_NODE_TYPES.ArrayExpression &&
      isFixedTextList(variable, init)
    );
  }
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.MemberExpression
  ) {
    return false;
  }
  const method = propertyName(node.callee);
  if (method === null || !MAPPING_METHODS.has(method)) return false;
  const mapper = node.arguments.at(-1);
  const result = mapper === undefined ? null : callbackResult(mapper);
  return result !== null && isPlaceholderOnly(result, scope);
}

/** Is this text fixed, or built only of placeholder indexes and safe values? */
function isFixedText(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (staticString(node) !== null) return true;
  return (
    (node.type === AST_NODE_TYPES.TemplateLiteral ||
      node.type === AST_NODE_TYPES.BinaryExpression) &&
    !hasRawPart(node, scope, null)
  );
}

/**
 * Is this array — a SET list, a column list — only ever filled with fixed
 * text? Every element it is declared with, and every `.push(…)` into it, must
 * be fixed text or `column = $N`; any other use of the array (passed to a
 * function, assigned by index, spread) makes its contents unknowable.
 *
 * The SET-list builder is how a PATCH handler writes an UPDATE with bound
 * values, and was reported as an injection. A column name taken from
 * `Object.keys(req.body)` / `Object.entries(req.body)` is NOT fixed text, so
 * the same builder over request keys still reports.
 */
function isFixedTextList(
  variable: TSESLint.Scope.Variable,
  init: TSESTree.ArrayExpression,
): boolean {
  if (
    !init.elements.every(
      (element) =>
        element !== null &&
        element.type !== AST_NODE_TYPES.SpreadElement &&
        isFixedText(element, variable.scope),
    )
  ) {
    return false;
  }
  return variable.references.every((reference) => {
    if (reference.isWrite()) return true;
    const member = reference.identifier.parent;
    if (
      member?.type !== AST_NODE_TYPES.MemberExpression ||
      member.object !== reference.identifier
    ) {
      return false;
    }
    const method = propertyName(member);
    if (method === 'join' || method === 'length') return true;
    const call = member.parent;
    return (
      method === 'push' &&
      call?.type === AST_NODE_TYPES.CallExpression &&
      call.arguments.every(
        (argument) =>
          argument.type !== AST_NODE_TYPES.SpreadElement &&
          isFixedText(argument, reference.from),
      )
    );
  });
}

/**
 * Is this call one that can only produce safe text?
 *
 * Every call used to be exempt, so `${req.body.ids.join(',')}`,
 * `${email.trim()}` and `${String(name)}` — real injections — were silent.
 * Only a CLOSED list now qualifies, each item recognised by where it comes
 * from rather than by what a variable is called:
 *
 *   - pg's own quoting API: `client.escapeIdentifier(x)`, `escapeLiteral`, or
 *     either imported by name from a module;
 *   - anything exported by `pg-format` (`format`, `format.ident`, …);
 *   - pg-promise's formatting namespace, `<pgp>.as.<fn>(x)`;
 *   - (the global number conversions and `Math.*` / `Number.*` are numeric,
 *     and cleared by `isRawValue` before this is asked);
 *   - a placeholder list, `<arr>.map(cb).join(sep)`, whose callback returns
 *     only `$N` placeholders and fixed text;
 *   - a call the devkit already proves static (`path.join` over constants).
 */
function isSafeCall(
  call: TSESTree.CallExpression,
  scope: TSESLint.Scope.Scope,
  depth = 0,
): boolean {
  const { callee } = call;
  const argsSafe = (): boolean =>
    call.arguments.every((a) => !isRawValue(a, scope, null, depth + 1));

  // The global number conversions (`Number(x)`, `parseInt`, `Math.*`,
  // `Number.*`) never get here: `isRawValue` clears every numeric expression
  // before it asks about calls.
  if (callee.type === AST_NODE_TYPES.Identifier) {
    // `String(x)` is exactly as safe as `x`.
    if (callee.name === 'String' && isGlobal('String', scope) && argsSafe())
      return true;
    // A same-file helper is as safe as everything it can return. Its
    // parameters are judged as raw there, so what it is called with cannot
    // make an unsafe return look safe: `(v) => format('%L', v)` is safe for
    // any `v`, `(v) => `'${v}'`` for none.
    if (helperReturnsSafe(callee, scope, depth)) return true;
  } else if (callee.type === AST_NODE_TYPES.MemberExpression) {
    const method = propertyName(callee);
    if (
      method !== null &&
      PURE_TEXT_METHODS.has(method) &&
      !isRawValue(callee.object, scope, null, depth + 1) &&
      argsSafe()
    ) {
      return true;
    }
    if (method !== null && PG_ESCAPER_METHODS.has(method)) return true;
    if (
      callee.object.type === AST_NODE_TYPES.MemberExpression &&
      propertyName(callee.object) === 'as'
    ) {
      return true;
    }
    if (method === 'join' && isPlaceholderList(callee.object, scope))
      return true;
    // `ids.map(Number).join(',')` — digits and a fixed separator.
    if (method === 'join' && isNumberList(callee.object, scope) && argsSafe())
      return true;
    // `COLUMNS.get(req.query.sort)` on a const Map literal of fixed strings.
    if (method === 'get' && isLookupTable(callee.object, scope, 'map'))
      return true;
  }

  const binding = resolveModuleBinding(callee, scope);
  if (binding !== undefined) {
    if (binding.module === 'pg-format') return true;
    const exported = binding.path.at(-1);
    if (exported !== undefined && PG_ESCAPER_METHODS.has(exported)) return true;
  }

  return isStaticExpression({ node: call, scope });
}

/** Every expression a function body can return (not those of nested functions). */
function returnExpressions(
  fn:
    | TSESTree.FunctionDeclaration
    | TSESTree.FunctionExpression
    | TSESTree.ArrowFunctionExpression,
): TSESTree.Node[] {
  const body = fn.body;
  if (body.type !== AST_NODE_TYPES.BlockStatement) return [body];
  const found: TSESTree.Node[] = [];
  const visit = (node: TSESTree.Node): void => {
    if (node.type === AST_NODE_TYPES.ReturnStatement) {
      if (node.argument !== null) found.push(node.argument);
      return;
    }
    if (
      node.type === AST_NODE_TYPES.FunctionDeclaration ||
      node.type === AST_NODE_TYPES.FunctionExpression ||
      node.type === AST_NODE_TYPES.ArrowFunctionExpression
    ) {
      return;
    }
    for (const key of Object.keys(node) as (keyof typeof node)[]) {
      if (key === 'parent') continue;
      const child = node[key] as unknown;
      if (Array.isArray(child)) {
        for (const c of child)
          if (c && typeof (c as TSESTree.Node).type === 'string')
            visit(c as TSESTree.Node);
      } else if (child && typeof (child as TSESTree.Node).type === 'string') {
        visit(child as TSESTree.Node);
      }
    }
  };
  visit(body);
  return found;
}

/** The scope `fn` opens, searched for below `scope`. */
function functionScopeOf(
  fn: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): TSESLint.Scope.Scope | null {
  for (const child of scope.childScopes) {
    if (child.block === fn && child.type === 'function') return child;
    const found = functionScopeOf(fn, child);
    if (found !== null) return found;
  }
  return null;
}

/**
 * Is a call to a function written in this file safe because everything it can
 * return is? `const pick = () => format('%L', v)`, `const lit = (v) =>
 * client.escapeLiteral(v)`.
 */
function helperReturnsSafe(
  callee: TSESTree.Identifier,
  scope: TSESLint.Scope.Scope,
  depth: number,
): boolean {
  if (depth >= MAX_VALUE_HOPS) return false;
  const variable = resolveVariable(callee.name, scope);
  if (variable === null) return false;
  const fn = functionImplementation(variable);
  if (fn === null || fn.async || fn.generator) return false;
  const returns = returnExpressions(fn);
  if (returns.length === 0) return false;
  // The function's own scope sits somewhere below the scope that declares
  // it: one level for a `const`, deeper for a named function expression
  // (which first opens a scope for its own name) or a `var` hoisted out of
  // nested blocks. A function always opens its scope below the scope its
  // binding lives in, so the search cannot come back empty.
  const inner = functionScopeOf(fn, variable.scope)!;
  return returns.every((r) => !isRawValue(r, inner, null, depth + 1));
}

/**
 * Is this `<list>.map(cb)` with a callback that turns every element into a
 * number — `Number`, `parseInt`, `parseFloat`, or a function returning a
 * numeric expression?
 */
function isNumberList(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.MemberExpression ||
    propertyName(node.callee) !== 'map'
  ) {
    return false;
  }
  const [mapper] = node.arguments;
  if (mapper === undefined) return false;
  if (mapper.type === AST_NODE_TYPES.Identifier) {
    return NUMBER_CONVERSIONS.has(mapper.name) && isGlobal(mapper.name, scope);
  }
  const result = callbackResult(mapper);
  return result !== null && isNumeric(result, scope, new Set());
}

/**
 * Is this a `const` lookup table — an object literal (`kind: 'object'`) or a
 * `new Map([[k, v], …])` literal (`kind: 'map'`) — whose every value is fixed,
 * and which nothing writes to or hands away after it is declared?
 */
function isLookupTable(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  kind: 'object' | 'map',
): boolean {
  // A member chain (`cfg.TABLES`) has no `name`, and resolves to nothing.
  const variable = resolveVariable((node as TSESTree.Identifier).name, scope);
  const def = variable?.defs[0];
  if (
    def?.type !== 'Variable' ||
    (def.parent as TSESTree.VariableDeclaration).kind !== 'const'
  ) {
    return false;
  }
  const init = unwrapTypeSyntax(singleInit(variable!));
  const isFixed = (value: TSESTree.Node): boolean =>
    isStaticExpression({ node: value, scope: variable!.scope });
  let fixed: boolean;
  if (kind === 'object') {
    fixed =
      init?.type === AST_NODE_TYPES.ObjectExpression &&
      init.properties.every(
        (p) => p.type === AST_NODE_TYPES.Property && isFixed(p.value),
      );
  } else {
    // `new lib.Map(…)` has no `name`, so it is not the global Map.
    const entries =
      init?.type === AST_NODE_TYPES.NewExpression &&
      (init.callee as TSESTree.Identifier).name === 'Map' &&
      isGlobal('Map', variable!.scope)
        ? init.arguments[0]
        : undefined;
    fixed =
      entries?.type === AST_NODE_TYPES.ArrayExpression &&
      entries.elements.every(
        (entry) =>
          entry?.type === AST_NODE_TYPES.ArrayExpression &&
          entry.elements.length === 2 &&
          entry.elements[1] !== null &&
          isFixed(entry.elements[1]),
      );
  }
  return (
    fixed &&
    !variable!.references.some(
      (ref) =>
        !ref.isWrite() &&
        changesOrEscapes(ref.identifier as TSESTree.Identifier),
    )
  );
}

/** An argument a function is called with, and the scope of that call. */
interface CallArgument {
  node: TSESTree.Node;
  scope: TSESLint.Scope.Scope;
}

/**
 * Every argument a file-local function is called with for one parameter.
 *
 * `async function rank(sort, …) { … ORDER BY ${sort} }`, called only as
 * `rank('ASC', …)` and `rank('DESC', …)`, can print nothing but those. That
 * holds only when the call sites are all visible: the function is a plain
 * declaration that is not exported, it is referenced only as the callee of
 * calls, and every call passes the parameter positionally. Anything else —
 * exported, passed as a value, never called, a spread, a missing argument,
 * a default or destructured parameter — returns `null`: nothing is known.
 */
function parameterArguments(
  variable: TSESLint.Scope.Variable,
): CallArgument[] | null {
  const def = variable.defs[0];
  if (variable.defs.length !== 1 || def?.type !== 'Parameter') return null;
  const fn = def.node;
  if (fn.type !== AST_NODE_TYPES.FunctionDeclaration || fn.id === null)
    return null;
  const index = fn.params.indexOf(def.name as TSESTree.Parameter);
  if (index < 0 || variable.references.some((ref) => ref.isWrite()))
    return null;
  if (
    fn.parent?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    fn.parent?.type === AST_NODE_TYPES.ExportDefaultDeclaration
  ) {
    return null;
  }
  // A declaration always binds its own name in the scope that encloses it.
  const fnVariable = resolveVariable(fn.id.name, variable.scope.upper)!;
  const args: CallArgument[] = [];
  for (const ref of fnVariable.references) {
    const id = ref.identifier;
    const call = id.parent;
    if (call?.type !== AST_NODE_TYPES.CallExpression || call.callee !== id)
      return null;
    const argument = call.arguments[index];
    if (
      argument === undefined ||
      call.arguments
        .slice(0, index + 1)
        .some((a) => a.type === AST_NODE_TYPES.SpreadElement)
    ) {
      return null;
    }
    args.push({ node: argument, scope: ref.from });
  }
  return args.length === 0 ? null : args;
}

/**
 * Every value a local binding can hold: its initialiser and the right-hand
 * side of every `=` / `+=` written to it. `null` when the binding is not a
 * plain local variable (a parameter, an import, a destructured name) or a
 * write cannot be read — then nothing is known about it.
 */
function writtenValues(
  variable: TSESLint.Scope.Variable,
): TSESTree.Node[] | null {
  if (variable.defs.length !== 1 || variable.defs[0]!.type !== 'Variable')
    return null;
  const declarator = variable.defs[0]!.node as TSESTree.VariableDeclarator;
  if (declarator.id.type !== AST_NODE_TYPES.Identifier) return null;
  const values: TSESTree.Node[] = [];
  for (const ref of variable.references) {
    if (!ref.isWrite()) continue;
    const parent = ref.identifier.parent;
    if (parent?.type === AST_NODE_TYPES.UpdateExpression) continue; // `n++` stays numeric
    if (
      parent?.type === AST_NODE_TYPES.AssignmentExpression &&
      parent.operator !== '=' &&
      parent.operator !== '+=' &&
      !LOGICAL_ASSIGNMENTS.has(parent.operator)
    ) {
      continue; // `-=`, `*=` … produce numbers
    }
    // eslint-scope records the written expression on every write except
    // `++`/`--` (skipped above) — including `for (v of xs)`, where it is `xs`.
    values.push(ref.writeExpr as TSESTree.Node);
  }
  // Strings cannot change after they are written; arrays and objects can. A
  // container that is mutated (`sets.push(k)`, `row[k] = v`) or handed to
  // another function holds values its initialiser does not show.
  const container = values.some((v) => {
    const u = unwrapTypeSyntax(v);
    return (
      u.type === AST_NODE_TYPES.ArrayExpression ||
      u.type === AST_NODE_TYPES.ObjectExpression
    );
  });
  if (
    container &&
    variable.references.some(
      (ref) =>
        !ref.isWrite() &&
        ref.identifier.type === AST_NODE_TYPES.Identifier &&
        changesOrEscapes(ref.identifier),
    )
  ) {
    return null;
  }
  return values;
}

/** Is this read of a container one that can change what it holds? */
function changesOrEscapes(id: TSESTree.Identifier): boolean {
  const parent = id.parent;
  if (parent.type === AST_NODE_TYPES.MemberExpression && parent.object === id) {
    const outer = parent.parent;
    if (
      outer?.type === AST_NODE_TYPES.AssignmentExpression &&
      outer.left === parent
    )
      return true;
    if (
      outer?.type === AST_NODE_TYPES.CallExpression &&
      outer.callee === parent
    ) {
      const method = propertyName(parent);
      return method === null || MUTATING_METHODS.has(method);
    }
    return false;
  }
  if (
    parent.type === AST_NODE_TYPES.CallExpression ||
    parent.type === AST_NODE_TYPES.NewExpression
  ) {
    return parent.arguments.includes(id);
  }
  return (
    parent.type === AST_NODE_TYPES.SpreadElement ||
    parent.type === AST_NODE_TYPES.ReturnStatement
  );
}

/**
 * Does `obj.prop` read a constant?
 *
 * `const TABLES = { users: 'app_users' } as const` and `enum Schema { Public =
 * 'public' }` are how codebases avoid magic table names, and both were
 * reported as injections because a member access was never folded.
 */
function isConstantMember(
  node: TSESTree.MemberExpression,
  scope: TSESLint.Scope.Scope,
): boolean {
  const key = propertyName(node);
  if (key === null) return false;
  if (isTableEntryMember(node.object, key, scope)) return true;
  if (node.object.type !== AST_NODE_TYPES.Identifier) return false;
  const variable = resolveVariable(node.object.name, scope);
  if (variable === null) return false;

  const enumDef = variable.defs.find((d) => d.type === 'TSEnumName');
  if (enumDef !== undefined) {
    const declaration = enumDef.node as TSESTree.TSEnumDeclaration;
    const member = declaration.body.members.find(
      (m) => m.id.type === AST_NODE_TYPES.Identifier && m.id.name === key,
    );
    return (
      member !== undefined &&
      (member.initializer === undefined ||
        member.initializer.type === AST_NODE_TYPES.Literal)
    );
  }

  const init = unwrapTypeSyntax(singleInit(variable));
  if (init === null || init.type !== AST_NODE_TYPES.ObjectExpression)
    return false;
  // `o.c = req.body.c` after `const o = { c: 'a' }` changes what `o.c` reads.
  if (
    variable.references.some(
      (ref) =>
        !ref.isWrite() &&
        ref.identifier.type === AST_NODE_TYPES.Identifier &&
        changesOrEscapes(ref.identifier),
    )
  ) {
    return false;
  }
  const property = init.properties.find(
    (p): p is TSESTree.Property =>
      p.type === AST_NODE_TYPES.Property && objectKeyName(p) === key,
  );
  return (
    property !== undefined &&
    isStaticExpression({ node: property.value, scope })
  );
}

/** An object a same-file helper hands back, and the binding it lives in. */
interface HelperOwner {
  literal: TSESTree.ObjectExpression;
  /** The local `const q = { … }` the helper returns, or `null` for `return { … }`. */
  variable: TSESLint.Scope.Variable | null;
}

/** A value one property of a helper's object can hold. */
interface HelperWrite {
  node: TSESTree.Node;
  scope: TSESLint.Scope.Scope;
  /** `=` (or the literal itself) replaces the text; `+=` appends to it. */
  op: '=' | '+=';
  owner: HelperOwner;
}

/** Is this write to `<id>.<key>` one that sets or appends to the text? */
function memberWrite(
  member: TSESTree.MemberExpression,
): '=' | '+=' | 'other' | null {
  const parent = member.parent;
  if (
    parent?.type === AST_NODE_TYPES.AssignmentExpression &&
    parent.left === member
  ) {
    return parent.operator === '=' || parent.operator === '+='
      ? parent.operator
      : 'other';
  }
  return parent?.type === AST_NODE_TYPES.UpdateExpression ||
    (parent?.type === AST_NODE_TYPES.UnaryExpression &&
      parent.operator === 'delete')
    ? 'other'
    : null;
}

/**
 * Everything `<variable>.<key>` can hold, or `null` when some use of the
 * variable could change it unseen. A read of any other member
 * (`q.values.push(x)`), or `return q`, changes nothing about `key`; passing
 * the object on, aliasing it or writing through a computed key might.
 */
function propertyWrites(
  variable: TSESLint.Scope.Variable,
  key: string,
): Omit<HelperWrite, 'owner'>[] | null {
  const writes: Omit<HelperWrite, 'owner'>[] = [];
  for (const ref of variable.references) {
    const id = ref.identifier;
    const member = id.parent;
    if (ref.isWrite()) continue; // the declaration
    if (member?.type === AST_NODE_TYPES.ReturnStatement) continue;
    if (
      member?.type !== AST_NODE_TYPES.MemberExpression ||
      member.object !== id ||
      propertyName(member) === null
    ) {
      return null;
    }
    if (propertyName(member) !== key) continue;
    const op = memberWrite(member);
    if (op === 'other') return null;
    if (op !== null) {
      const assignment = member.parent as TSESTree.AssignmentExpression;
      writes.push({ node: assignment.right, scope: ref.from, op });
    }
  }
  return writes;
}

/**
 * Every value `key` can hold on the objects a same-file helper returns, or
 * `null` when a return is not an object literal (or a local const bound to
 * one), a spread could overwrite the key, or the key is not in the literal.
 */
function helperProperty(
  fn:
    | TSESTree.FunctionDeclaration
    | TSESTree.FunctionExpression
    | TSESTree.ArrowFunctionExpression,
  inner: TSESLint.Scope.Scope,
  key: string,
): HelperWrite[] | null {
  const returns = returnExpressions(fn);
  if (returns.length === 0) return null;
  const found: HelperWrite[] = [];
  for (const r of returns) {
    const value = unwrapTypeSyntax(r);
    let owner: HelperOwner;
    if (value.type === AST_NODE_TYPES.ObjectExpression) {
      owner = { literal: value, variable: null };
    } else if (value.type === AST_NODE_TYPES.Identifier) {
      const variable = resolveVariable(value.name, inner);
      const init = unwrapTypeSyntax(singleInit(variable));
      if (
        variable === null ||
        variable.scope !== inner ||
        init === null ||
        init.type !== AST_NODE_TYPES.ObjectExpression
      ) {
        return null;
      }
      owner = { literal: init, variable };
    } else {
      return null;
    }
    const { properties } = owner.literal;
    const own = properties.filter(
      (p) => p.type === AST_NODE_TYPES.Property && objectKeyName(p) === key,
    ) as TSESTree.Property[];
    if (
      own.length === 0 ||
      properties.some(
        (p) =>
          p.type === AST_NODE_TYPES.SpreadElement ||
          (p.type === AST_NODE_TYPES.Property &&
            objectKeyName(p) === key &&
            (p.kind !== 'init' || p.method)),
      )
    ) {
      return null;
    }
    for (const p of own) {
      found.push({ node: p.value, scope: inner, op: '=', owner });
    }
    if (owner.variable !== null) {
      const more = propertyWrites(owner.variable, key);
      if (more === null) return null;
      found.push(...more.map((w) => ({ ...w, owner })));
    }
  }
  return found;
}

/**
 * Is this text built only from constants and `$N` placeholders: literals,
 * templates and concatenations of them, conditionals between them, numbers
 * (the placeholder index), and the object's own earlier text
 * (`q.where += …`)?
 */
function isConstantFragment(
  node: TSESTree.Node,
  write: HelperWrite,
  key: string,
): boolean {
  const part = unwrapTypeSyntax(node);
  const { scope, owner } = write;
  if (isStaticExpression({ node: part, scope })) return true;
  if (isNumeric(part, scope, new Set())) return true;
  const again = (n: TSESTree.Node): boolean =>
    isConstantFragment(n, write, key);
  switch (part.type) {
    case AST_NODE_TYPES.TemplateLiteral:
      return part.expressions.every(again);
    case AST_NODE_TYPES.BinaryExpression:
      return part.operator === '+' && again(part.left) && again(part.right);
    case AST_NODE_TYPES.ConditionalExpression:
      return again(part.consequent) && again(part.alternate);
    case AST_NODE_TYPES.LogicalExpression:
      return again(part.left) && again(part.right);
    case AST_NODE_TYPES.MemberExpression: {
      if (owner.variable === null) return false;
      // `q.where += q.where + …` is as constant as its parts.
      if (isOwnerRef(part.object, scope, owner))
        return propertyName(part) === key;
      return (
        propertyName(part) === 'length' && isOwnArray(part.object, scope, owner)
      );
    }
    default:
      return false;
  }
}

/** Is `<owner>.<key>` always an array — only ever set to an array literal? */
function isOwnArray(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  owner: HelperOwner,
): boolean {
  const key =
    node.type === AST_NODE_TYPES.MemberExpression ? propertyName(node) : null;
  if (
    key === null ||
    node.type !== AST_NODE_TYPES.MemberExpression ||
    !isOwnerRef(node.object, scope, owner)
  ) {
    return false;
  }
  const initial = owner.literal.properties.find(
    (p): p is TSESTree.Property =>
      p.type === AST_NODE_TYPES.Property && objectKeyName(p) === key,
  );
  const writes = propertyWrites(owner.variable!, key);
  return (
    initial !== undefined &&
    unwrapTypeSyntax(initial.value).type === AST_NODE_TYPES.ArrayExpression &&
    writes !== null &&
    writes.length === 0
  );
}

/** Does this node read the local object the helper builds? */
function isOwnerRef(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  owner: HelperOwner,
): boolean {
  return (
    node.type === AST_NODE_TYPES.Identifier &&
    resolveVariable(node.name, scope) === owner.variable
  );
}

/**
 * The writes behind `q.<key>` when `const q = helper(…)` binds the result of a
 * same-file, unexported, synchronous helper — and nothing in this file
 * changes `q.<key>` afterwards.
 */
function helperResultWrites(
  member: TSESTree.MemberExpression,
  scope: TSESLint.Scope.Scope,
): HelperWrite[] | null {
  const key = propertyName(member);
  if (key === null || member.object.type !== AST_NODE_TYPES.Identifier)
    return null;
  const bound = resolveVariable(member.object.name, scope);
  const call = unwrapTypeSyntax(singleInit(bound));
  if (
    bound === null ||
    call === null ||
    call.type !== AST_NODE_TYPES.CallExpression ||
    call.callee.type !== AST_NODE_TYPES.Identifier
  ) {
    return null;
  }
  const helper = resolveVariable(call.callee.name, scope);
  const fn = helper === null ? null : functionImplementation(helper);
  const declaration =
    fn?.type === AST_NODE_TYPES.FunctionDeclaration ? fn : fn?.parent?.parent;
  if (
    helper === null ||
    fn === null ||
    fn.async ||
    fn.generator ||
    declaration?.parent?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    declaration?.parent?.type === AST_NODE_TYPES.ExportDefaultDeclaration
  ) {
    return null;
  }
  // `const q = build()` is the only write; then only reads and `q.other.push()`.
  const callerWrites = propertyWrites(bound, key);
  return callerWrites !== null && callerWrites.length === 0
    ? helperProperty(fn, functionScopeOf(fn, helper.scope)!, key)
    : null;
}

/** Is `q.<key>` text a same-file helper builds only from constants? */
function isHelperText(
  member: TSESTree.MemberExpression,
  scope: TSESLint.Scope.Scope,
): boolean {
  const writes = helperResultWrites(member, scope);
  const key = propertyName(member)!;
  return (
    writes !== null && writes.every((w) => isConstantFragment(w.node, w, key))
  );
}

/** Is `q.<key>` an array a same-file helper builds — so its `.length` is a number? */
function isHelperArray(
  member: TSESTree.MemberExpression,
  scope: TSESLint.Scope.Scope,
): boolean {
  const writes = helperResultWrites(member, scope);
  return (
    writes !== null &&
    writes.every(
      (w) =>
        w.op === '=' &&
        unwrapTypeSyntax(w.node).type === AST_NODE_TYPES.ArrayExpression,
    )
  );
}

/**
 * Is this interpolated value one the file cannot prove safe?
 *
 * @param self the binding being assembled, when the value is `q` in
 *   `q = q + …` — its earlier text is judged from its own recorded fragments.
 */
function isRawValue(
  value: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  self: TSESLint.Scope.Variable | null,
  depth = 0,
): boolean {
  const part = unwrapTypeSyntax(value);
  // A number prints as digits wherever it is interpolated — `$${n}` or
  // `LIMIT ${page * 10}`. Arithmetic other than `+` yields a number whatever
  // its operands hold (NaN at worst: broken SQL, not injected SQL).
  if (isNumeric(part, scope, new Set())) return false;
  if (
    part.type === AST_NODE_TYPES.BinaryExpression ||
    part.type === AST_NODE_TYPES.TemplateLiteral
  ) {
    return hasRawPart(part, scope, self, depth);
  }
  if (isStaticExpression({ node: part, scope })) return false;
  if (part.type === AST_NODE_TYPES.CallExpression)
    return !isSafeCall(part, scope, depth);
  if (part.type === AST_NODE_TYPES.ArrayExpression) {
    return part.elements.some(
      (e) =>
        e === null ||
        e.type === AST_NODE_TYPES.SpreadElement ||
        isRawValue(e, scope, null, depth + 1),
    );
  }
  if (part.type === AST_NODE_TYPES.MemberExpression) {
    // The length of a value this file can see is a number.
    if (
      propertyName(part) === 'length' &&
      (!isRawValue(part.object, scope, null, depth + 1) ||
        (part.object.type === AST_NODE_TYPES.MemberExpression &&
          isHelperArray(part.object, scope)))
    ) {
      return false;
    }
    // `TABLES[req.query.t]` on a const literal of fixed strings can only yield
    // one of those strings (or undefined): the allowlist fix itself.
    if (part.computed && isLookupTable(part.object, scope, 'object')) {
      return false;
    }
    return !isConstantMember(part, scope) && !isHelperText(part, scope);
  }
  if (part.type === AST_NODE_TYPES.Identifier) {
    const variable = resolveVariable(part.name, scope);
    if (variable !== null && variable === self) return false;
    // `if (!ALLOWED.includes(sortBy)) throw …;` earlier in the same function
    // leaves `sortBy` one of the allowed constants.
    if (variable !== null && isAllowlisted(part, variable, scope)) return false;
    // A local binding — `const` or a `let` written several times — is as safe
    // as every value it can hold: `let v = ''; v = format('%L', x);`.
    if (variable === null || depth >= MAX_VALUE_HOPS) return true;
    const values = writtenValues(variable);
    if (values === null) {
      // A parameter holds what its in-file callers pass: constants prove it safe.
      const args = parameterArguments(variable);
      return (
        args === null ||
        args.some((a) => isRawValue(a.node, a.scope, null, depth + 1))
      );
    }
    if (values.length === 0) return true;
    return values.some((w) => isRawValue(w, scope, variable, depth + 1));
  }
  // `cond ? 'WHERE …' : ''` and `a || ''` yield one of their branches (the
  // test never reaches the text), so they are as safe as the worst branch.
  if (part.type === AST_NODE_TYPES.ConditionalExpression) {
    return (
      isRawValue(part.consequent, scope, self, depth + 1) ||
      isRawValue(part.alternate, scope, self, depth + 1)
    );
  }
  if (part.type === AST_NODE_TYPES.LogicalExpression) {
    return (
      isRawValue(part.left, scope, self, depth + 1) ||
      isRawValue(part.right, scope, self, depth + 1)
    );
  }
  return true;
}

/** The statements a node holds as a list, in order. */
function statementList(node: TSESTree.Node): TSESTree.Node[] | null {
  switch (node.type) {
    case AST_NODE_TYPES.BlockStatement:
    case AST_NODE_TYPES.Program:
    case AST_NODE_TYPES.StaticBlock:
      return node.body;
    case AST_NODE_TYPES.SwitchCase:
      return node.consequent;
    default:
      return null;
  }
}

/** Does this statement always leave the statement list it sits in? */
function exits(node: TSESTree.Node): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.ThrowStatement:
    case AST_NODE_TYPES.ReturnStatement:
    case AST_NODE_TYPES.ContinueStatement:
    case AST_NODE_TYPES.BreakStatement:
      return true;
    case AST_NODE_TYPES.BlockStatement:
      return node.body.some(exits);
    default:
      return false;
  }
}

const READ_ONLY_LIST_METHODS = new Set([
  'includes',
  'has',
  'indexOf',
  'join',
  'length',
]);

/**
 * Is `receiver.<method>(x)` a membership test in a list of fixed values — an
 * inline array, or a `const` array / `new Set([...])` of fixed values that
 * nothing mutates or hands away?
 */
function isFixedAllowlist(
  receiver: TSESTree.Node,
  method: string,
  scope: TSESLint.Scope.Scope,
): boolean {
  const fixedElements = (
    list: TSESTree.Node | undefined,
    s: TSESLint.Scope.Scope,
  ): boolean =>
    list !== undefined &&
    unwrapTypeSyntax(list).type === AST_NODE_TYPES.ArrayExpression &&
    (unwrapTypeSyntax(list) as TSESTree.ArrayExpression).elements.every(
      (e) =>
        e !== null &&
        e.type !== AST_NODE_TYPES.SpreadElement &&
        isStaticExpression({ node: e, scope: s }),
    );
  const target = unwrapTypeSyntax(receiver);
  if (target.type === AST_NODE_TYPES.ArrayExpression) {
    return method === 'includes' && fixedElements(target, scope);
  }
  if (target.type !== AST_NODE_TYPES.Identifier) return false;
  const variable = resolveVariable(target.name, scope);
  const def = variable?.defs[0];
  if (
    variable === null ||
    def?.type !== 'Variable' ||
    (def.parent as TSESTree.VariableDeclaration).kind !== 'const'
  ) {
    return false;
  }
  const init = unwrapTypeSyntax(singleInit(variable));
  let fixed = false;
  if (init?.type === AST_NODE_TYPES.ArrayExpression) {
    fixed = method === 'includes' && fixedElements(init, variable.scope);
  } else if (
    init?.type === AST_NODE_TYPES.NewExpression &&
    init.callee.type === AST_NODE_TYPES.Identifier &&
    init.callee.name === 'Set' &&
    isGlobal('Set', variable.scope)
  ) {
    fixed =
      method === 'has' && fixedElements(init.arguments[0], variable.scope);
  }
  return (
    fixed &&
    variable.references.every((ref) => {
      if (ref.isWrite()) return true;
      const member = ref.identifier.parent;
      return (
        member?.type === AST_NODE_TYPES.MemberExpression &&
        member.object === ref.identifier &&
        READ_ONLY_LIST_METHODS.has(propertyName(member) ?? '')
      );
    })
  );
}

/**
 * Is this `if (!ALLOWED.includes(x)) <exit or reset>` a statement after which
 * `x` can only be one of the allowed constants?
 *
 * The consequent must leave the list (`throw`, `return`, `continue`, `break`)
 * or reset `x` to a fixed value, there is no `else`, and no write to `x`
 * follows the check outside that consequent or reaches it from a closure.
 */
function guardsVariable(
  statement: TSESTree.Node,
  variable: TSESLint.Scope.Variable,
  scope: TSESLint.Scope.Scope,
): boolean {
  if (statement.type !== AST_NODE_TYPES.IfStatement || statement.alternate)
    return false;
  const { test, consequent } = statement;
  if (test.type !== AST_NODE_TYPES.UnaryExpression || test.operator !== '!')
    return false;
  const call = test.argument;
  if (
    call.type !== AST_NODE_TYPES.CallExpression ||
    call.callee.type !== AST_NODE_TYPES.MemberExpression ||
    call.arguments.length !== 1
  ) {
    return false;
  }
  const subject = call.arguments[0]!;
  const method = propertyName(call.callee);
  if (
    method === null ||
    subject.type !== AST_NODE_TYPES.Identifier ||
    !variable.references.some((ref) => ref.identifier === subject) ||
    !isFixedAllowlist(call.callee.object, method, scope)
  ) {
    return false;
  }
  const isReset = (node: TSESTree.Node): boolean => {
    if (node.type !== AST_NODE_TYPES.ExpressionStatement) return false;
    const e = node.expression;
    return (
      e.type === AST_NODE_TYPES.AssignmentExpression &&
      e.operator === '=' &&
      variable.references.some((ref) => ref.identifier === e.left) &&
      isStaticExpression({ node: e.right, scope })
    );
  };
  const resets =
    consequent.type === AST_NODE_TYPES.BlockStatement
      ? consequent.body.length > 0 && consequent.body.every(isReset)
      : isReset(consequent);
  if (!exits(consequent) && !resets) return false;
  return variable.references.every((ref) => {
    if (!ref.isWrite()) return true;
    if (ref.from.variableScope !== variable.scope.variableScope) return false;
    const at = ref.identifier.range[0];
    return (
      at < statement.range[0] ||
      (at >= consequent.range[0] && at < consequent.range[1])
    );
  });
}

/**
 * Does an allowlist check earlier in the same function guard this use of
 * `variable`? Only the statement lists the use is nested in are searched, and
 * never past a function boundary.
 */
function isAllowlisted(
  use: TSESTree.Identifier,
  variable: TSESLint.Scope.Variable,
  scope: TSESLint.Scope.Scope,
): boolean {
  for (let node: TSESTree.Node = use; node.parent; node = node.parent) {
    const parent: TSESTree.Node = node.parent;
    if (
      parent.type === AST_NODE_TYPES.FunctionDeclaration ||
      parent.type === AST_NODE_TYPES.FunctionExpression ||
      parent.type === AST_NODE_TYPES.ArrowFunctionExpression
    ) {
      return false;
    }
    const list = statementList(parent);
    if (list === null) continue;
    const before = list.slice(0, list.indexOf(node));
    if (before.some((s) => guardsVariable(s, variable, scope))) return true;
  }
  return false;
}

/** Is this read of a container the head of a write — `T[k].x = …`, `T.a.b++`? */
function mutatesDeep(id: TSESTree.Identifier): boolean {
  let node: TSESTree.Node = id;
  while (
    node.parent?.type === AST_NODE_TYPES.MemberExpression &&
    node.parent.object === node
  ) {
    node = node.parent;
  }
  const parent = node.parent;
  return (
    (parent?.type === AST_NODE_TYPES.AssignmentExpression &&
      parent.left === node) ||
    parent?.type === AST_NODE_TYPES.UpdateExpression ||
    (parent?.type === AST_NODE_TYPES.UnaryExpression &&
      parent.operator === 'delete')
  );
}

/**
 * Is `node.<key>` a fixed member of an entry picked out of a `const` table of
 * object literals — `const filter = FILTERS[k]; filter.sql`, or
 * `FILTERS[k].sql` — where every entry has a fixed `key`?
 */
function isTableEntryMember(
  node: TSESTree.Node,
  key: string,
  scope: TSESLint.Scope.Scope,
): boolean {
  let entry = unwrapTypeSyntax(node);
  if (entry.type === AST_NODE_TYPES.Identifier) {
    const alias = resolveVariable(entry.name, scope);
    const init = unwrapTypeSyntax(singleInit(alias));
    if (alias === null || init === null) return false;
    // The picked entry is shared with the table: writing through it counts.
    if (
      alias.references.some(
        (ref) =>
          !ref.isWrite() &&
          (changesOrEscapes(ref.identifier as TSESTree.Identifier) ||
            mutatesDeep(ref.identifier as TSESTree.Identifier)),
      )
    ) {
      return false;
    }
    entry = init;
  }
  if (
    entry.type !== AST_NODE_TYPES.MemberExpression ||
    !entry.computed ||
    entry.object.type !== AST_NODE_TYPES.Identifier
  ) {
    return false;
  }
  const table = resolveVariable(entry.object.name, scope);
  const def = table?.defs[0];
  if (
    table === null ||
    def?.type !== 'Variable' ||
    (def.parent as TSESTree.VariableDeclaration).kind !== 'const'
  ) {
    return false;
  }
  const init = unwrapTypeSyntax(singleInit(table));
  if (init?.type !== AST_NODE_TYPES.ObjectExpression) return false;
  const fixedEntries =
    init.properties.length > 0 &&
    init.properties.every((p) => {
      if (p.type !== AST_NODE_TYPES.Property) return false;
      const value = unwrapTypeSyntax(p.value);
      if (value.type !== AST_NODE_TYPES.ObjectExpression) return false;
      const member = value.properties.find(
        (m): m is TSESTree.Property =>
          m.type === AST_NODE_TYPES.Property && objectKeyName(m) === key,
      );
      return (
        member !== undefined &&
        isStaticExpression({ node: member.value, scope: table.scope })
      );
    });
  return (
    fixedEntries &&
    !table.references.some(
      (ref) =>
        !ref.isWrite() &&
        (changesOrEscapes(ref.identifier as TSESTree.Identifier) ||
          mutatesDeep(ref.identifier as TSESTree.Identifier)),
    )
  );
}

/**
 * Is some interpolated part a value this file cannot prove safe?
 *
 * `const TABLE = 'users'; db.query(`SELECT * FROM ${TABLE}`)` was reported as an
 * injection. Nothing there can change: the interpolation folds to a literal
 * written three lines up. `isStaticExpression` resolves the binding rather than
 * assuming that interpolation means danger.
 *
 * An interpolation right after a lone `$` that is shaped like an index is a
 * bind-parameter NUMBER (`$${params.length}`), not data.
 */
function hasRawPart(
  node: TSESTree.TemplateLiteral | TSESTree.BinaryExpression,
  scope: TSESLint.Scope.Scope,
  self: TSESLint.Scope.Variable | null,
  depth = 0,
): boolean {
  if (node.type === AST_NODE_TYPES.TemplateLiteral) {
    return node.expressions.some(
      (expression, i) =>
        !isPlaceholderIndex(node.quasis[i].value.raw, expression, scope) &&
        isRawValue(expression, scope, self, depth),
    );
  }
  const left = node.left as TSESTree.Node;
  if (isPlaceholderIndex(trailingText(left), node.right, scope)) {
    return isRawValue(left, scope, self, depth);
  }
  return (
    isRawValue(left, scope, self, depth) ||
    isRawValue(node.right, scope, self, depth)
  );
}

/**
 * The expression a sink argument really holds.
 *
 * A LOCAL query builder resolves to the string it returns:
 *
 *   const build = (t) => `SELECT * FROM logs WHERE tag = '${t}'`;
 *   db.query(build(req.query.tag));            // was completely silent
 *
 * Only when the callee resolves HERE and its body is visibly an interpolated
 * string, or ends by returning a binding (whose recorded fragments are then
 * judged). An IMPORTED call — `format('SELECT * FROM %I', table)` — does not
 * resolve, so the documented fixes stay quiet.
 */
function effectiveExpression(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope | null,
): TSESTree.Node {
  // node-postgres also takes a config object: `db.query({ text, values })`.
  if (node.type === AST_NODE_TYPES.ObjectExpression) {
    const text = node.properties.find(
      (prop): prop is TSESTree.Property =>
        prop.type === AST_NODE_TYPES.Property &&
        ((prop.key.type === AST_NODE_TYPES.Identifier &&
          !prop.computed &&
          prop.key.name === 'text') ||
          (prop.key.type === AST_NODE_TYPES.Literal &&
            prop.key.value === 'text')),
    );
    return text === undefined ? node : effectiveExpression(text.value, scope);
  }

  // `client.query(new Cursor(text))` / `new QueryStream(text)` — the statement
  // is the constructor's first argument.
  if (node.type === AST_NODE_TYPES.NewExpression) {
    const [first] = node.arguments;
    return first === undefined ? node : effectiveExpression(first, scope);
  }

  // `const config = { text: … }; db.query(config)` — the config object one
  // binding above the sink. A STRING binding is handled by the `fragments`
  // map instead, which also accumulates the `+=` builder shape.
  if (node.type === AST_NODE_TYPES.Identifier) {
    const init = singleInit(resolveVariable(node.name, scope));
    return init !== null && init.type === AST_NODE_TYPES.ObjectExpression
      ? effectiveExpression(init, scope)
      : node;
  }

  if (node.type === AST_NODE_TYPES.CallExpression) {
    if (node.callee.type !== AST_NODE_TYPES.Identifier) return node;
    const fn = resolveVariable(node.callee.name, scope);
    const impl = fn === null ? null : functionImplementation(fn);
    if (impl === null) return node;
    const returned = returnedExpression(impl.body);
    return returned === null ? node : returned;
  }
  return node;
}

/**
 * The function a callee name resolves to, when it is written in THIS file.
 *
 * An `ImportBinding` deliberately resolves to nothing. That is what keeps
 * `format(…)` and `escapeIdentifier(…)` — the documented remediations — quiet:
 * escapers come from libraries, builders are written in the file.
 */
function functionImplementation(
  variable: TSESLint.Scope.Variable,
):
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression
  | null {
  const def = variable.defs.find(
    (d) => d.type === 'FunctionName' || d.type === 'Variable',
  );
  if (def === undefined) return null;
  if (def.type === 'FunctionName') {
    return def.node as TSESTree.FunctionDeclaration;
  }
  // A binding written more than once has no knowable implementation at the
  // sink — the call could reach either one.
  if (variable.references.filter((ref) => ref.isWrite()).length !== 1)
    return null;
  const init = (def.node as TSESTree.VariableDeclarator).init;
  if (
    init === null ||
    init === undefined ||
    (init.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
      init.type !== AST_NODE_TYPES.FunctionExpression)
  ) {
    return null;
  }
  return init;
}

/**
 * The string a function body evaluates to.
 *
 * A single `return <string>` is read directly. A body of any length that ENDS
 * in `return <binding>` — the ordinary builder,
 *
 *   function build(f) { let q = 'SELECT …'; if (f.a) q += ` AND a = '${f.a}'`; return q; }
 *
 * — returns the binding, whose fragments were recorded statement by statement
 * as the body was walked. A template returned after other statements is still
 * not read: its interpolations could be reassigned in between.
 */
function returnedExpression(body: TSESTree.Node): TSESTree.Node | null {
  if (body.type === AST_NODE_TYPES.BlockStatement) {
    const last = body.body.at(-1);
    if (last?.type !== AST_NODE_TYPES.ReturnStatement || last.argument === null)
      return null;
    if (last.argument.type === AST_NODE_TYPES.Identifier) return last.argument;
    return body.body.length === 1 ? returnedExpression(last.argument) : null;
  }
  return body.type === AST_NODE_TYPES.TemplateLiteral ||
    body.type === AST_NODE_TYPES.BinaryExpression ||
    body.type === AST_NODE_TYPES.Identifier
    ? body
    : null;
}

/**
 * What a builder IMPORTED from a relative module returns for this call —
 * `db.query(buildSearch(req.query))` with `buildSearch` in `./queries`.
 * `null` when the callee is not an imported function this rule can read.
 */
function importedBuilderResult(
  node: TSESTree.Node,
  scope: TSESLint.Scope.Scope,
  env: Env,
): Value | null {
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.Identifier
  ) {
    return null;
  }
  const variable = resolveVariable(node.callee.name, scope);
  const origin = variable === null ? null : importOrigin(variable, env);
  if (origin === null) return null;
  const exported = exportedValue(origin.module, origin.name, env.parser);
  const fn = exported === null ? null : follow(exported);
  const returned = fn === null ? null : returnedValue(fn.node);
  return fn === null || returned === null
    ? null
    : { node: returned, scope: fn.env.scopeOf(returned), env: fn.env };
}

/**
 * The string fragments a binding is assembled from, in source order, read
 * from its own writes — the scope-analysis twin of the `fragments` map, for a
 * builder in a module this rule is not traversing.
 */
function writtenFragments(variable: TSESLint.Scope.Variable): TSESTree.Node[] {
  let parts: TSESTree.Node[] = [];
  const writes = variable.references
    .filter((reference) => reference.isWrite() && reference.writeExpr != null)
    .sort((a, b) => a.identifier.range[0] - b.identifier.range[0]);
  for (const write of writes) {
    const value = write.writeExpr as TSESTree.Node;
    const assignment = write.identifier.parent;
    const appends =
      assignment?.type === AST_NODE_TYPES.AssignmentExpression &&
      (assignment.operator === '+=' ||
        (leftmostOperand(value) !== value &&
          isSameBinding(leftmostOperand(value), variable)));
    if (!isStringText(value)) parts = [];
    else if (appends) parts.push(value);
    else parts = [value];
  }
  return parts;
}

/** Does this identifier refer to `variable`? */
function isSameBinding(
  node: TSESTree.Node,
  variable: TSESLint.Scope.Variable,
): boolean {
  return variable.references.some((reference) => reference.identifier === node);
}

/** Is this expression string text — written, or built from parts? */
function isStringText(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.TemplateLiteral ||
    (node.type === AST_NODE_TYPES.BinaryExpression && node.operator === '+') ||
    staticString(node) !== null
  );
}

/** The leftmost operand of a `+` chain — `q` in `q + a + b`. */
function leftmostOperand(node: TSESTree.Node): TSESTree.Node {
  let current = node;
  while (
    current.type === AST_NODE_TYPES.BinaryExpression &&
    current.operator === '+'
  ) {
    current = current.left as TSESTree.Node;
  }
  return current;
}

type FragmentKey = TSESLint.Scope.Variable | string;

export const noUnsafeQuery: TSESLint.RuleModule<
  'noUnsafeQuery' | 'unsafeTemplateLiteral',
  NoUnsafeQueryOptions
> = RuleCreator.withoutDocs<
  NoUnsafeQueryOptions,
  'noUnsafeQuery' | 'unsafeTemplateLiteral'
>({
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    // CWE / CVSS lifted to meta.docs (Interlace extension) so
    // @interlace/eslint-formatter renders them inline. Previously these
    // values lived only inside the `messages` factory below, where the
    // whole-run formatter cannot see them. See docs/META_HYGIENE.md for
    // the fleet-wide audit and tracker P1 #5 for the rollout plan.
    docs: {
      description:
        'Prevent SQL injection by disallowing string concatenation or unsafe template literals in queries.',
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-postgresql-security/docs/rules/no-unsafe-query.md',
      // CWE / CVSS surfaces in the formatter (devkit augments RuleMetaDataDocs).
      cwe: 'CWE-89',
      cvss: 9.8,
      confidence: 'high',
    },
    messages: {
      noUnsafeQuery: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'SQL Injection Risk',
        description: 'Unsafe SQL query detected. Variable interpolation found.',
        severity: 'CRITICAL',
        cwe: 'CWE-89',
        owasp: 'A03:2021',
        compliance: ['SOC2', 'PCI-DSS', 'NIST-CSF'],
        effort: 'high',
        fix: 'Use parameterized queries ($1, $2) instead of string concatenation.',
        documentationLink:
          'https://node-postgres.com/features/queries#parameterized-queries',
      }),
      unsafeTemplateLiteral: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'SQL Injection Risk',
        description:
          'Unsafe SQL query construction detected (template literal).',
        severity: 'CRITICAL',
        fix: 'Use parameterized queries ($1, $2) instead of interpolating values.',
        documentationLink:
          'https://owasp.org/www-community/attacks/SQL_Injection',
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context) {
    let sourceCode: Readonly<TSESLint.SourceCode>;
    let env: Env;
    let fragments: Map<FragmentKey, TSESTree.Node[]>;

    /** The binding an identifier names, or its bare name when it names none. */
    const keyFor = (id: TSESTree.Identifier): FragmentKey =>
      resolveVariable(id.name, sourceCode.getScope(id)) ?? `global:${id.name}`;

    /** Is this expression a string being BUILT out of parts, rather than written? */
    const isBuilt = (node: TSESTree.Node): boolean =>
      (node.type === AST_NODE_TYPES.TemplateLiteral &&
        node.expressions.length > 0) ||
      (node.type === AST_NODE_TYPES.BinaryExpression && node.operator === '+');

    /** Does this expression contribute text to a SQL string? */
    const isStringish = (node: TSESTree.Node): boolean =>
      isBuilt(node) ||
      node.type === AST_NODE_TYPES.TemplateLiteral ||
      staticString(node) !== null;

    /**
     * Report when the fragments together form a SQL statement built out of at
     * least one value this file cannot prove safe.
     *
     * All three conditions are required, and each one is a false positive the
     * rule used to ship:
     *   built     — `db.query('SELECT 1')` is not assembled from anything
     *   SQL       — `analytics.query(`event:${name}`)` is not a statement
     *   raw part  — `` `SELECT * FROM ${TABLE}` `` folds to a literal
     */
    const reportIfUnsafe = (
      reportNode: TSESTree.Node,
      parts: readonly TSESTree.Node[],
      self: FragmentKey | null,
      scopeOf: (node: TSESTree.Node) => TSESLint.Scope.Scope = (node) =>
        sourceCode.getScope(node),
    ): void => {
      const selfVariable = typeof self === 'string' ? null : self;
      let kind: 'concat' | 'template' | null = null;
      let raw = false;
      let text = '';

      for (const part of parts) {
        text += staticText(part);
        const scope = scopeOf(part);
        if (
          part.type === AST_NODE_TYPES.BinaryExpression &&
          part.operator === '+'
        ) {
          kind = 'concat';
          if (hasRawPart(part, scope, selfVariable)) raw = true;
        } else if (
          part.type === AST_NODE_TYPES.TemplateLiteral &&
          part.expressions.length > 0
        ) {
          kind = 'template';
          if (hasRawPart(part, scope, selfVariable)) raw = true;
        }
      }

      // `raw` is only ever set together with `kind`.
      if (!raw) return;
      if (!looksLikeSqlStatement(text)) return;

      context.report({
        node: reportNode,
        messageId:
          kind === 'template' ? 'unsafeTemplateLiteral' : 'noUnsafeQuery',
      });
    };

    return {
      before() {
        ({ sourceCode } = context);
        env = envOf(context);

        // Every rule here is PostgreSQL-specific, and none of them knew it: over
        // 108,838 files, 94% of this plugin's findings were in files with no
        // PostgreSQL client at all. Registering no visitors is both the gate and
        // the cheap path — a file with no database in it does no work. A file that
        // reaches PostgreSQL only through a local `./db` wrapper is deliberately
        // left to `secure-coding`: the SDK-evidence gate is a contract shared with
        // the sibling SQL plugins (benchmarks/__tests__/sdk-gate-coverage.lock).
        if (!usesPostgres(context)) return false;

        /**
         * Every string-valued fragment written into a local binding, in source
         * order, keyed by the BINDING (not its name — `sql` declared in one
         * function used to taint a `sql` parameter in the next).
         *
         *   let q = "SELECT * FROM products WHERE 1=1";
         *   q += ` AND name = '${name}'`;      // ← alone, not a SQL statement
         *   db.query(q);                       // ← together, plainly one
         */
        fragments = new Map<FragmentKey, TSESTree.Node[]>();
        return true;
      },
      // const query = "SELECT..." + userId;   let query = "SELECT ...";
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (
          node.id.type === AST_NODE_TYPES.Identifier &&
          node.init &&
          isStringish(node.init)
        ) {
          fragments.set(keyFor(node.id), [node.init]);
        }
      },

      // query += " AND ..." + var   ·   query = `...${var}`   ·   q = q + "..."
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (node.left.type !== AST_NODE_TYPES.Identifier) return;
        const key = keyFor(node.left);

        // `q ??= …`, `q ||= …`, `q &&= …` write their right-hand side into
        // the query exactly when they write anything, and were ignored. Each
        // is tracked as one more fragment, like `+=`: the statement it can
        // produce is judged with the rest of what the binding holds.
        if (node.operator === '+=' || LOGICAL_ASSIGNMENTS.has(node.operator)) {
          const existing = fragments.get(key);
          if (existing === undefined) fragments.set(key, [node.right]);
          else existing.push(node.right);
          return;
        }
        if (node.operator !== '=') return;

        if (!isStringish(node.right)) {
          // Overwritten with something that is not query text: whatever was
          // recorded before no longer reaches the sink.
          fragments.delete(key);
          return;
        }
        const head = leftmostOperand(node.right);
        const existing = fragments.get(key);
        if (
          existing !== undefined &&
          head.type === AST_NODE_TYPES.Identifier &&
          keyFor(head) === key
        ) {
          existing.push(node.right);
        } else {
          fragments.set(key, [node.right]);
        }
      },

      CallExpression(node: TSESTree.CallExpression) {
        if (
          node.callee.type !== AST_NODE_TYPES.MemberExpression ||
          // `sql.unsafe(…)`, `sql['unsafe'](…)` and `sql[`unsafe`](…)` are one sink.
          !SQL_SINK_METHODS.has(propertyName(node.callee) ?? '')
        ) {
          return;
        }

        const [queryArg] = node.arguments;
        if (
          queryArg === undefined ||
          queryArg.type === AST_NODE_TYPES.SpreadElement
        ) {
          return;
        }

        const scope = sourceCode.getScope(node);

        // A builder IMPORTED from a relative module: read in that module.
        const imported = importedBuilderResult(queryArg, scope, env);
        if (imported !== null) {
          const { node: result, env: builderEnv } = imported;
          if (isBuilt(result)) {
            reportIfUnsafe(queryArg, [result], null, builderEnv.scopeOf);
          } else if (result.type === AST_NODE_TYPES.Identifier) {
            const variable = resolveVariable(
              result.name,
              builderEnv.scopeOf(result),
            );
            if (variable !== null) {
              reportIfUnsafe(
                queryArg,
                writtenFragments(variable),
                variable,
                builderEnv.scopeOf,
              );
            }
          }
          return;
        }

        // The query written at the sink, or the one a LOCAL builder returns.
        const expression = effectiveExpression(queryArg, scope);
        if (isBuilt(expression)) {
          reportIfUnsafe(queryArg, [expression], null);
          return;
        }

        // Otherwise the query was assembled into a binding: db.query(sql),
        // db.query({ text }), or a builder's `return q`.
        if (expression.type === AST_NODE_TYPES.Identifier) {
          const key = keyFor(expression);
          const parts = fragments.get(key);
          if (parts !== undefined) reportIfUnsafe(queryArg, parts, key);
        }
      },
    };
  },
});
