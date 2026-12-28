/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  propertyName,
  staticString,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import type * as ts from 'typescript';
import {
  annotationOf,
  constantOf,
  followDeclaredConst,
  isGlobalNamed,
  message,
  readResolvedObject,
  typeName,
} from '../../lib/static-values';

type MessageIds =
  | 'calendarUnit'
  | 'relativeTo'
  | 'invalidOption'
  | 'missingUnit'
  | 'unitOrder'
  | 'increment';
const NAME = 'no-invalid-temporal-arithmetic';
const UNITS = [
  'year',
  'month',
  'week',
  'day',
  'hour',
  'minute',
  'second',
  'millisecond',
  'microsecond',
  'nanosecond',
];
const MODES = new Set([
  'ceil',
  'floor',
  'expand',
  'trunc',
  'halfCeil',
  'halfFloor',
  'halfExpand',
  'halfTrunc',
  'halfEven',
]);
const MAXIMUM: Record<string, number> = {
  day: 1,
  hour: 24,
  minute: 60,
  second: 60,
  millisecond: 1000,
  microsecond: 1000,
  nanosecond: 1000,
};
// How many of each unit make a day, which `Instant#round` must divide.
const PER_DAY: Record<string, number> = {
  hour: 24,
  minute: 1440,
  second: 86_400,
  millisecond: 864e5,
  microsecond: 864e8,
  nanosecond: 864e11,
};
const ISO_DURATION =
  /^[+-]?P(?!$)(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?!$)(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)(?:[.,](\d{1,9}))?S)?)?$/;

/** The nonzero units of a duration, as their index in `UNITS` and size. */
type Duration = Map<number, number>;

function isoDuration(text: string): Duration | undefined {
  const match = ISO_DURATION.exec(text);
  if (
    !match ||
    match
      .slice(1, 8)
      .some((amount) => Number(amount ?? 0) > Number.MAX_SAFE_INTEGER)
  )
    return undefined;
  const fraction = (match[8] ?? '').padEnd(9, '0');
  const amounts = [
    ...match.slice(1, 8),
    fraction.slice(0, 3),
    fraction.slice(3, 6),
    fraction.slice(6),
  ];
  const sign = text.startsWith('-') ? -1 : 1;
  return new Map(
    amounts.flatMap((amount, unit) =>
      Number(amount ?? 0) ? [[unit, sign * Number(amount)]] : [],
    ),
  );
}

const isCalendar = (duration: Duration | undefined): boolean =>
  [...(duration?.keys() ?? [])].some((unit) => unit < 3);
const TYPES = [
  'Instant',
  'Duration',
  'PlainTime',
  'PlainDate',
  'PlainYearMonth',
  'PlainDateTime',
  'ZonedDateTime',
];
const FACTORIES = new Set([
  'from',
  'fromEpochMilliseconds',
  'fromEpochNanoseconds',
]);
const OVERFLOW = new Set(['constrain', 'reject']);
const NOW: Record<string, string> = {
  instant: 'Instant',
  plainTimeISO: 'PlainTime',
  plainDateISO: 'PlainDate',
  plainDateTimeISO: 'PlainDateTime',
  zonedDateTimeISO: 'ZonedDateTime',
};

/** The units a type's method accepts. */
function allowedUnits(type: string, method: string): string[] {
  if (type === 'Duration') return UNITS;
  if (type === 'Instant' || type === 'PlainTime') return UNITS.slice(4);
  if (method === 'round') return UNITS.slice(3);
  if (type === 'PlainDate') return UNITS.slice(0, 4);
  return type === 'PlainYearMonth' ? UNITS.slice(0, 2) : UNITS;
}

export const noInvalidTemporalArithmetic = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: { description: 'Disallow `Temporal` arithmetic that always throws' },
    messages: {
      calendarUnit: message(
        NAME,
        'Unsupported unit',
        '`Temporal.{{type}}.{{method}}()` does not support this nonzero unit',
        'Use a type that knows the calendar',
      ),
      relativeTo: message(
        NAME,
        'Missing relativeTo',
        'Calendar units need `relativeTo`',
        'Pass `relativeTo`',
      ),
      invalidOption: message(
        NAME,
        'Invalid Temporal option',
        '`{{option}}` is not accepted by `Temporal.{{type}}.{{method}}()`',
        'Use an accepted value',
      ),
      missingUnit: message(
        NAME,
        'Missing unit',
        '`Temporal.{{type}}.{{method}}()` requires {{option}}',
        'Add it',
      ),
      unitOrder: message(
        NAME,
        'Unit order',
        '`largestUnit` must be at least as large as `smallestUnit`',
        'Swap the units',
      ),
      increment: message(
        NAME,
        'Invalid roundingIncrement',
        'The increment does not divide the unit',
        'Use a divisor of the next unit',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    function temporalNamespace(node: TSESTree.Node, type: string): boolean {
      return (
        node.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(node) === type &&
        isGlobalNamed(node.object, 'Temporal', context.sourceCode)
      );
    }

    /** `const`s and type assertions removed. */
    function valueOf(node: TSESTree.Node): TSESTree.Node {
      let n = bare(node);
      // Each step goes to an earlier declaration, so this ends.
      for (
        let next = followDeclaredConst(n, context.sourceCode);
        next !== n;
        next = followDeclaredConst(n, context.sourceCode)
      )
        n = bare(next);
      return n;
    }

    /** The `extends` clause of an enclosing function's type parameter. */
    function constraintOf(
      name: TSESTree.Identifier,
    ): TSESTree.TypeNode | undefined {
      for (
        let scope: TSESTree.Node | undefined = name;
        scope;
        scope = scope.parent
      ) {
        const parameters = (scope as TSESTree.FunctionDeclaration)
          .typeParameters?.params;
        const found = parameters?.find((p) => p.name.name === name.name);
        if (found) return found.constraint;
      }
      return undefined;
    }

    /** `Temporal.Instant` written as a type, through a generic's constraint. */
    function annotatedType(written: TSESTree.TypeNode): string | undefined {
      // `T extends Temporal.Instant`: judge the constraint, one level (no cycles).
      const annotation =
        written.type === AST_NODE_TYPES.TSTypeReference &&
        written.typeName.type === AST_NODE_TYPES.Identifier
          ? constraintOf(written.typeName)
          : written;
      if (!annotation) return undefined;
      // `Temporal["Instant"]` names the same type as `Temporal.Instant`.
      if (annotation.type === AST_NODE_TYPES.TSIndexedAccessType) {
        const { objectType, indexType } = annotation;
        const member =
          indexType.type === AST_NODE_TYPES.TSLiteralType
            ? staticString(indexType.literal)
            : null;
        return objectType.type === AST_NODE_TYPES.TSTypeReference &&
          objectType.typeName.type === AST_NODE_TYPES.Identifier &&
          objectType.typeName.name === 'Temporal' &&
          member !== null &&
          TYPES.includes(member)
          ? member
          : undefined;
      }
      if (annotation.type !== AST_NODE_TYPES.TSTypeReference) return undefined;
      const name = annotation.typeName;
      return name.type === AST_NODE_TYPES.TSQualifiedName &&
        name.left.type === AST_NODE_TYPES.Identifier &&
        name.left.name === 'Temporal' &&
        TYPES.includes(name.right.name)
        ? name.right.name
        : undefined;
    }

    /** Is this `const`'s object only ever handed on, never read into or written to? */
    function isMutable(node: TSESTree.Node): boolean {
      const n = bare(node);
      if (n.type !== AST_NODE_TYPES.Identifier) return false;
      return (
        (variableOf(n, context.sourceCode)?.references ?? []).some((r) => {
          const parent = r.identifier.parent as TSESTree.Node;
          // A method call reads the value; a field access can rewrite it.
          const holder = parent.parent;
          return (
            parent.type === AST_NODE_TYPES.MemberExpression &&
            parent.object === r.identifier &&
            !(
              holder?.type === AST_NODE_TYPES.CallExpression &&
              holder.callee === parent
            )
          );
        }) &&
        followDeclaredConst(n, context.sourceCode).type !==
          AST_NODE_TYPES.NewExpression
      );
    }

    /** Parentheses, `as`, `satisfies` and `!` removed. */
    function bare(node: TSESTree.Node): TSESTree.Node {
      let n = node;
      while (
        n.type === AST_NODE_TYPES.TSNonNullExpression ||
        unwrapTypeSyntax(n) !== n
      )
        n =
          n.type === AST_NODE_TYPES.TSNonNullExpression
            ? n.expression
            : unwrapTypeSyntax(n);
      return n;
    }

    /** The type a `new`, a factory or a written type states. */
    function statedType(expression: TSESTree.Node): string | undefined {
      const node =
        expression.type === AST_NODE_TYPES.TSNonNullExpression
          ? expression.expression
          : expression;
      if (
        node.type === AST_NODE_TYPES.TSAsExpression ||
        node.type === AST_NODE_TYPES.TSSatisfiesExpression
      ) {
        const asserted = annotatedType(node.typeAnnotation);
        if (asserted) return asserted;
      }
      const n = valueOf(node);
      if (n.type === AST_NODE_TYPES.NewExpression)
        return TYPES.find((type) => temporalNamespace(n.callee, type));
      if (
        n.type === AST_NODE_TYPES.CallExpression &&
        n.callee.type === AST_NODE_TYPES.MemberExpression
      ) {
        const factory = propertyName(n.callee) ?? '';
        const owner = n.callee.object;
        if (FACTORIES.has(factory))
          return TYPES.find((type) => temporalNamespace(owner, type));
        if (Object.hasOwn(NOW, factory) && temporalNamespace(owner, 'Now'))
          return NOW[factory];
      }
      const annotation = annotationOf(n, context.sourceCode);
      return annotation && annotatedType(annotation);
    }

    function temporalType(receiver: TSESTree.Node): string | undefined {
      const n = valueOf(receiver);
      if (n.type === AST_NODE_TYPES.ConditionalExpression) {
        const type = statedType(n.consequent);
        return type === statedType(n.alternate) ? type : undefined;
      }
      const stated = statedType(receiver);
      if (stated) return stated;
      const declared = typeName(context, receiver);
      // A user's own class can be called `Duration`; require a declared `Temporal` type.
      return declared &&
        TYPES.includes(declared) &&
        // Always true once `typeName` answered; oxlint's portability gate reads it.
        hasParserServices(context) &&
        isDeclaredInTemporal(receiver)
        ? declared
        : undefined;
    }

    function isDeclaredInTemporal(node: TSESTree.Node): boolean {
      const services = getParserServices(context);
      const checker = (services.program as ts.Program).getTypeChecker();
      const symbol = checker
        .getNonNullableType(getTypeOfNode(node, services))
        .getSymbol();
      return (
        !!symbol &&
        /(^|\.)Temporal\./.test(checker.getFullyQualifiedName(symbol))
      );
    }

    /** An inline object with every key written out. */
    function plainObject(
      node: TSESTree.Node | undefined,
    ): Map<string, TSESTree.Property> | undefined {
      const object = node && readResolvedObject(node, context.sourceCode);
      return object?.complete ? object.props : undefined;
    }

    /** The duration a value certainly is: a literal, ISO string, object, `new` or `from()`. */
    function durationOf(node: TSESTree.Node): Duration | undefined {
      if (isMutable(node)) return undefined;
      let n = valueOf(node);
      if (
        n.type === AST_NODE_TYPES.CallExpression &&
        n.callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(n.callee) === 'from' &&
        temporalNamespace(n.callee.object, 'Duration') &&
        n.arguments[0]
      )
        n = valueOf(n.arguments[0]);
      const known = constantOf(n, context.sourceCode)?.value;
      if (typeof known === 'string') return isoDuration(known);
      if (
        n.type === AST_NODE_TYPES.NewExpression &&
        temporalNamespace(n.callee, 'Duration')
      ) {
        const amounts = n.arguments.map(
          (a) => constantOf(a, context.sourceCode)?.value,
        );
        return new Map(
          amounts.flatMap((amount, unit) =>
            Number(amount ?? 0) ? [[unit, Number(amount)]] : [],
          ),
        );
      }
      const props = plainObject(n);
      if (!props) return undefined;
      return new Map(
        UNITS.flatMap((unit, index) => {
          const property = props.get(`${unit}s`);
          const value =
            property && constantOf(property.value, context.sourceCode)?.value;
          return Number(value ?? 0) ? [[index, Number(value)]] : [];
        }),
      );
    }

    function checkAdd(
      node: TSESTree.CallExpression,
      type: string,
      method: string,
      receiver: TSESTree.Node,
    ): void {
      const [argument, options] = node.arguments;
      if (!argument) return;
      const forbidden: Record<string, (unit: number) => boolean> = {
        Instant: (unit) => unit < 4,
        Duration: (unit) => unit < 3,
        PlainYearMonth: (unit) => unit >= 2,
      };
      const units = [...(durationOf(argument)?.keys() ?? [])];
      // `Duration#add` cannot balance calendar units on either side.
      if (
        (Object.hasOwn(forbidden, type) && units.some(forbidden[type]!)) ||
        (type === 'Duration' && isCalendar(durationOf(receiver)))
      )
        return context.report({
          node: argument,
          messageId: 'calendarUnit',
          data: { type, method },
        });
      const overflow = plainObject(options)?.get('overflow');
      const value = overflow && constantOf(overflow.value, context.sourceCode);
      if (
        type !== 'Instant' &&
        type !== 'Duration' &&
        type !== 'PlainTime' &&
        value &&
        value.value !== undefined &&
        !OVERFLOW.has(String(value.value))
      )
        context.report({
          node: options!,
          messageId: 'invalidOption',
          data: { type, method, option: 'overflow' },
        });
    }

    function checkCompare(node: TSESTree.CallExpression): void {
      const [first, second, options] = node.arguments;
      if (!first || !second) return;
      const relativeTo = plainObject(options)?.get('relativeTo');
      const absent =
        !options ||
        (plainObject(options) &&
          (!relativeTo || isUndefined(relativeTo.value)));
      const one = durationOf(first);
      const two = durationOf(second);
      if (!absent || !one || !two || (!isCalendar(one) && !isCalendar(two)))
        return;
      // Identical durations compare equal without a calendar.
      if (
        one.size !== two.size ||
        [...one].some(([unit, amount]) => two.get(unit) !== amount)
      )
        context.report({ node, messageId: 'relativeTo' });
    }

    function isUndefined(node: TSESTree.Node): boolean {
      const known = constantOf(node, context.sourceCode);
      return !!known && known.value === undefined;
    }

    function isBadIncrement(
      type: string,
      method: string,
      smallest: string | undefined,
      value: unknown,
    ): boolean {
      const whole = Math.trunc(Number(value));
      if (
        typeof value === 'bigint' ||
        !Number.isFinite(whole) ||
        whole < 1 ||
        whole > 1e9
      )
        return true;
      if (
        type === 'Duration' &&
        smallest !== undefined &&
        UNITS.indexOf(smallest) < 4
      )
        return false;
      if (type === 'Instant' && method === 'round')
        return (
          smallest !== undefined &&
          Object.hasOwn(PER_DAY, smallest) &&
          PER_DAY[smallest]! % whole !== 0
        );
      // Only `round` limits a day: a difference may step by any number of them.
      const maximum =
        smallest === undefined || (smallest === 'day' && method !== 'round')
          ? undefined
          : MAXIMUM[smallest];
      if (maximum === undefined) return false;
      return maximum === 1
        ? whole !== 1
        : whole >= maximum || maximum % whole !== 0;
    }

    function checkRounding(
      node: TSESTree.CallExpression,
      type: string,
      method: string,
      receiver: TSESTree.Node,
    ): void {
      const isDifference = method === 'since' || method === 'until';
      const argument: TSESTree.Node | undefined =
        node.arguments[isDifference ? 1 : 0];
      const report = (messageId: MessageIds, option = ''): void =>
        context.report({
          node: argument ?? node,
          messageId,
          data: { type, method, option },
        });
      if (!argument) {
        if (!isDifference)
          report(
            'missingUnit',
            method === 'total' ? '`unit`' : '`smallestUnit`',
          );
        return;
      }
      const props = plainObject(argument);
      // `round('second')` and `total('hours')` are shorthands for the unit option.
      const shorthand = props
        ? undefined
        : constantOf(argument, context.sourceCode)?.value;
      if (!props && (isDifference || typeof shorthand !== 'string')) return;
      const unitKey = method === 'total' ? 'unit' : 'smallestUnit';
      const read = (key: string): unknown => {
        if (!props) return key === unitKey ? shorthand : undefined;
        const property = props.get(key);
        if (!property) return undefined;
        const known = constantOf(property.value, context.sourceCode);
        if (known) return known.value;
        const value = unwrapTypeSyntax(property.value);
        return value.type === AST_NODE_TYPES.MemberExpression &&
          isGlobalNamed(value.object, 'Symbol', context.sourceCode)
          ? Number.NaN
          : null;
      };
      const unit = (key: string): string | undefined => {
        const value = read(key);
        return typeof value === 'string' ? value.replace(/s$/, '') : undefined;
      };
      // Only `Duration` and the differences take a `largestUnit`.
      const takesLargest = type === 'Duration' || isDifference;
      const allowed = allowedUnits(type, method);
      for (const key of method === 'total'
        ? ['unit']
        : takesLargest
          ? ['largestUnit', 'smallestUnit']
          : ['smallestUnit']) {
        const value = unit(key);
        if (
          typeof read(key) === 'number' ||
          (value !== undefined &&
            !(key === 'largestUnit' && value === 'auto') &&
            !allowed.includes(value))
        )
          return report('invalidOption', key);
      }
      const smallest = unit('smallestUnit');
      const largest = takesLargest ? unit('largestUnit') : undefined;
      const absent = (key: string): boolean =>
        !props?.has(key) || isUndefined(props.get(key)!.value);
      if (method === 'total' && props && absent('unit'))
        return report('missingUnit', '`unit`');
      if (
        method === 'round' &&
        props &&
        absent('smallestUnit') &&
        (type !== 'Duration' || absent('largestUnit'))
      )
        return report(
          'missingUnit',
          type === 'Duration'
            ? '`smallestUnit` or `largestUnit`'
            : '`smallestUnit`',
        );
      const duration = type === 'Duration' ? durationOf(receiver) : undefined;
      if (method !== 'total') {
        const mode = read('roundingMode');
        if (typeof mode === 'string' && !MODES.has(mode))
          return report('invalidOption', 'roundingMode');
        if (
          smallest &&
          largest &&
          largest !== 'auto' &&
          UNITS.indexOf(largest) > UNITS.indexOf(smallest)
        )
          return report('unitOrder');
        const increment = read('roundingIncrement');
        const value = increment === undefined ? 1 : increment;
        if (
          !(props && absent('roundingIncrement')) &&
          (typeof value !== 'object' ||
            props?.get('roundingIncrement')?.value.type ===
              AST_NODE_TYPES.Literal) &&
          isBadIncrement(type, method, smallest, value)
        )
          return report('increment');
        // A calendar unit cannot be rounded in steps and then balanced into a larger one.
        const index = smallest === undefined ? -1 : UNITS.indexOf(smallest);
        if (duration && index >= 0 && index < 4 && Number(value) > 1) {
          const top =
            largest && largest !== 'auto'
              ? UNITS.indexOf(largest)
              : Math.min(index, ...duration.keys());
          if (top !== index) return report('increment');
        }
      }
      if (type === 'Duration' && (!props || absent('relativeTo'))) {
        const calendar = [smallest, largest, unit('unit')].some(
          (u) =>
            u !== undefined && UNITS.indexOf(u) >= 0 && UNITS.indexOf(u) < 3,
        );
        if (calendar || isCalendar(duration)) report('relativeTo');
      }
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        // `value?.add()` may not run at all.
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          (callee.optional &&
            callee.object.type === AST_NODE_TYPES.CallExpression)
        )
          return;
        const method = propertyName(callee) ?? '';
        if (
          method === 'compare' &&
          temporalNamespace(callee.object, 'Duration')
        )
          return checkCompare(node);
        const isAdd = method === 'add' || method === 'subtract';
        if (!isAdd && !['round', 'total', 'since', 'until'].includes(method))
          return;
        const type = temporalType(callee.object);
        if (!type) return;
        const supported =
          type === 'Duration'
            ? method === 'round' || method === 'total'
            : method === 'since' ||
              method === 'until' ||
              (method === 'round' &&
                type !== 'PlainDate' &&
                type !== 'PlainYearMonth');
        if (isAdd) checkAdd(node, type, method, callee.object);
        else if (supported) checkRounding(node, type, method, callee.object);
      },
    };
  },
});
