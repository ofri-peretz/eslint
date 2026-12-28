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
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import * as ts from 'typescript';
import {
  annotationOf,
  constantOf,
  followDeclaredConst,
  isGlobalName,
  isGlobalNamed,
  memberName,
  message,
  readResolvedObject,
} from '../../lib/static-values';

type MessageIds =
  | 'ignored'
  | 'unknown'
  | 'invalid'
  | 'misspelled'
  | 'required'
  | 'conflicting';
/** Allowed strings, a `[min, max]` range, a pattern, or anything. */
type Definition = readonly string[] | readonly [number, number] | RegExp | null;
const NAME = 'no-invalid-intl-options';

// https://tc39.es/ecma402/ — the specification, not the host's ICU data.
const unicode = /^[\da-z]{3,8}(-[\da-z]{3,8})*$/i;
const text = ['long', 'short', 'narrow'];
const numeric = ['numeric', '2-digit'];
const dates = ['full', 'long', 'medium', 'short'];
const localeMatcher = ['lookup', 'best fit'];
const hourCycle = ['h11', 'h12', 'h23', 'h24'];
const caseFirst = ['upper', 'lower', 'false'];
const digits: Record<string, Definition> = {
  minimumIntegerDigits: [1, 21],
  minimumFractionDigits: [0, 100],
  maximumFractionDigits: [0, 100],
  minimumSignificantDigits: [1, 21],
  maximumSignificantDigits: [1, 21],
  roundingIncrement: [
    '1',
    '2',
    '5',
    '10',
    '20',
    '25',
    '50',
    '100',
    '200',
    '250',
    '500',
    '1000',
    '2000',
    '2500',
    '5000',
  ],
  roundingMode: [
    'ceil',
    'floor',
    'expand',
    'trunc',
    'halfCeil',
    'halfFloor',
    'halfExpand',
    'halfTrunc',
    'halfEven',
  ],
  roundingPriority: ['auto', 'morePrecision', 'lessPrecision'],
  trailingZeroDisplay: ['auto', 'stripIfInteger'],
  notation: ['standard', 'scientific', 'engineering', 'compact'],
  compactDisplay: ['short', 'long'],
};
const components: Record<string, Definition> = {
  weekday: text,
  era: text,
  year: numeric,
  month: [...numeric, ...text],
  day: numeric,
  dayPeriod: text,
  hour: numeric,
  minute: numeric,
  second: numeric,
  fractionalSecondDigits: [1, 3],
  timeZoneName: [
    'short',
    'long',
    'shortOffset',
    'longOffset',
    'shortGeneric',
    'longGeneric',
  ],
};
const DURATION_UNITS = [
  'years',
  'months',
  'weeks',
  'days',
  'hours',
  'minutes',
  'seconds',
  'milliseconds',
  'microseconds',
  'nanoseconds',
];
// @vocabulary ECMA-402 sanctioned single unit identifiers
const UNIT =
  '(?:acre|bit|byte|celsius|centimeter|day|degree|fahrenheit|fluid-ounce|foot|gallon|gigabit|gigabyte|gram|hectare|hour|inch|kilobit|kilobyte|kilogram|kilometer|liter|megabit|megabyte|meter|microsecond|mile|mile-scandinavian|milliliter|millimeter|millisecond|minute|month|nanosecond|ounce|percent|petabyte|pound|second|stone|terabit|terabyte|week|yard|year)';
const unit = new RegExp(`^${UNIT}(?:-per-${UNIT})?$`);
const variant = '(?:[\\da-zA-Z]{5,8}|\\d[\\da-zA-Z]{3})';
const CONSTRUCTORS: Record<string, Record<string, Definition>> = {
  SupportedLocales: { localeMatcher },
  Collator: {
    localeMatcher,
    usage: ['sort', 'search'],
    collation: unicode,
    numeric: null,
    caseFirst,
    sensitivity: ['base', 'accent', 'case', 'variant'],
    ignorePunctuation: null,
  },
  DateTimeFormat: {
    localeMatcher,
    calendar: unicode,
    numberingSystem: unicode,
    hour12: null,
    hourCycle,
    timeZone: /[^]*/,
    ...components,
    formatMatcher: ['basic', 'best fit'],
    dateStyle: dates,
    timeStyle: dates,
  },
  DisplayNames: {
    localeMatcher,
    style: text,
    type: [
      'language',
      'region',
      'script',
      'currency',
      'calendar',
      'dateTimeField',
    ],
    fallback: ['code', 'none'],
    languageDisplay: ['dialect', 'standard'],
  },
  DurationFormat: {
    localeMatcher,
    numberingSystem: unicode,
    style: [...text, 'digital'],
    fractionalDigits: [0, 9],
    ...Object.fromEntries(
      DURATION_UNITS.map((unit, i) => [
        unit,
        i < 4 ? text : [...text, ...(i < 7 ? numeric : ['numeric'])],
      ]),
    ),
    ...Object.fromEntries(
      DURATION_UNITS.map((unit) => [`${unit}Display`, ['auto', 'always']]),
    ),
  },
  ListFormat: {
    localeMatcher,
    type: ['conjunction', 'disjunction', 'unit'],
    style: text,
  },
  NumberFormat: {
    localeMatcher,
    numberingSystem: unicode,
    style: ['decimal', 'percent', 'currency', 'unit'],
    currency: /^[a-z]{3}$/i,
    currencyDisplay: ['code', 'symbol', 'narrowSymbol', 'name'],
    currencySign: ['standard', 'accounting'],
    unit,
    unitDisplay: text,
    ...digits,
    useGrouping: ['true', 'false', 'min2', 'auto', 'always'],
    signDisplay: ['auto', 'never', 'always', 'exceptZero', 'negative'],
  },
  PluralRules: { localeMatcher, type: ['cardinal', 'ordinal'], ...digits },
  RelativeTimeFormat: {
    localeMatcher,
    numberingSystem: unicode,
    style: text,
    numeric: ['always', 'auto'],
  },
  Locale: {
    language: /^([a-z]{2,3}|[a-z]{5,8})$/i,
    script: /^[a-z]{4}$/i,
    region: /^([a-z]{2}|\d{3})$/i,
    variants: new RegExp(`^${variant}(?:-${variant})*$`),
    calendar: unicode,
    collation: unicode,
    numberingSystem: unicode,
    caseFirst,
    numeric: null,
    hourCycle,
    firstDayOfWeek: /^([0-7]|[\da-z]{3,8}(-[\da-z]{3,8})*)$/i,
  },
  Segmenter: { localeMatcher, granularity: ['grapheme', 'word', 'sentence'] },
};
// @vocabulary `Date#toLocale*String` methods take DateTimeFormat options
const LOCALE_METHODS: ReadonlyMap<string, string> = new Map([
  ['toLocaleDateString', 'timeStyle'],
  ['toLocaleTimeString', 'dateStyle'],
]);
// @vocabulary the option each of these only takes effect with: [option, governing option, its value]
const NEEDS = [
  ['currencySign', 'style', 'currency'],
  ['currencyDisplay', 'style', 'currency'],
  ['unitDisplay', 'style', 'unit'],
  ['compactDisplay', 'notation', 'compact'],
  ['languageDisplay', 'type', 'language'],
] as const;
const NUMERIC = new Set(['numeric', '2-digit']);
const TYPED_ARRAY =
  /^(?:(?:Uint8|Uint8Clamped|Int8|Uint16|Int16|Uint32|Int32|Float16|Float32|Float64|BigInt64|BigUint64)Array)$/;
type Kind = 'number' | 'string' | 'date';

/** One edit, or one adjacent transposition. */
function isNear(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length)
    return (
      a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] &&
        a[i + 1] === b[i] &&
        a.slice(i + 2) === b.slice(i + 2))
    );
  return a.length > b.length
    ? a.slice(i + 1) === b.slice(i)
    : a.slice(i) === b.slice(i + 1);
}

function kindOfName(name: string): Kind | undefined {
  if (name === 'Number' || name === 'BigInt' || TYPED_ARRAY.test(name))
    return 'number';
  if (name === 'Date') return 'date';
  return name === 'String' ? 'string' : undefined;
}

const numberOf = (value: unknown): number =>
  typeof value === 'symbol' ? Number.NaN : Number(value);

// Digit options are floored before they are used.
const wholeOf = (value: unknown): number => Math.floor(numberOf(value));

function isAllowed(definition: Definition, value: unknown): boolean {
  if (value === undefined) return true;
  if (definition === null) return true;
  if (typeof value === 'bigint' || typeof value === 'symbol') return false;
  if (definition instanceof RegExp) return definition.test(String(value));
  if (typeof definition[0] === 'number') {
    const [minimum, maximum] = definition as [number, number];
    const number = Number(value);
    return number >= minimum && number <= maximum;
  }
  return (definition as readonly string[]).includes(String(value));
}

export const noInvalidIntlOptions = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      description: 'Disallow `Intl` options that throw or are silently ignored',
    },
    messages: {
      invalid: message(
        NAME,
        'Invalid Intl option',
        '`{{option}}` has a value `{{api}}` rejects',
        'Use a value from ECMA-402',
      ),
      unknown: message(
        NAME,
        'Unknown Intl option',
        '`{{option}}` is ignored by `{{api}}`',
        'Remove it',
      ),
      ignored: message(
        NAME,
        'Ignored Intl option',
        '`{{option}}` has no effect here',
        'Remove it or set what it depends on',
      ),
      misspelled: message(
        NAME,
        'Misspelled Intl option',
        '`{{option}}` is ignored by `{{api}}`',
        'Rename it to `{{replacement}}`',
      ),
      required: message(
        NAME,
        'Missing Intl option',
        '`{{option}}` is required here',
        'Add `{{option}}`',
      ),
      conflicting: message(
        NAME,
        'Conflicting Intl options',
        '`{{option}}` cannot be combined with `dateStyle`/`timeStyle`',
        'Keep one of the two',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    /** `const`s and type assertions removed. */
    function valueOf(node: TSESTree.Node): TSESTree.Node {
      let n = node;
      for (;;) {
        const next =
          n.type === AST_NODE_TYPES.TSNonNullExpression
            ? n.expression
            : followDeclaredConst(unwrapTypeSyntax(n), context.sourceCode);
        if (next === n) return n;
        n = next;
      }
    }

    /** An option's value; a well-known symbol is a value too. */
    function knownValue(node: TSESTree.Node): { value: unknown } | undefined {
      const n = unwrapTypeSyntax(node);
      if (
        n.type === AST_NODE_TYPES.MemberExpression &&
        isGlobalNamed(n.object, 'Symbol', context.sourceCode)
      )
        return { value: Symbol.for(propertyName(n) ?? '') };
      return constantOf(n, context.sourceCode);
    }

    /** `Intl.X`, also through a `const` or `const { X } = Intl`. */
    function intlApi(node: TSESTree.Node): string | undefined {
      const sc = context.sourceCode;
      const n = valueOf(node);
      if (n.type === AST_NODE_TYPES.MemberExpression)
        return isGlobalNamed(n.object, 'Intl', sc)
          ? (propertyName(n) ?? undefined)
          : undefined;
      const picked = destructured(n);
      return picked && isGlobalNamed(picked.from, 'Intl', sc)
        ? picked.name
        : undefined;
    }

    function destructured(
      node: TSESTree.Node,
    ): { from: TSESTree.Node; name: string } | undefined {
      if (node.type !== AST_NODE_TYPES.Identifier) return undefined;
      const def = variableOf(node, context.sourceCode)?.defs[0];
      if (
        def?.type !== 'Variable' ||
        def.parent.kind !== 'const' ||
        def.node.id.type !== AST_NODE_TYPES.ObjectPattern ||
        !def.node.init
      )
        return undefined;
      const property = def.name.parent as TSESTree.Node;
      if (
        property.type !== AST_NODE_TYPES.Property ||
        property.parent !== def.node.id
      )
        return undefined;
      const key = property.key;
      if (!property.computed && key.type === AST_NODE_TYPES.Identifier)
        return { from: def.node.init, name: key.name };
      return key.type === AST_NODE_TYPES.Literal
        ? { from: def.node.init, name: String(key.value) }
        : undefined;
    }

    function keywordKind(type: TSESTree.TypeNode): Kind | undefined {
      if (
        type.type === AST_NODE_TYPES.TSStringKeyword ||
        type.type === AST_NODE_TYPES.TSTemplateLiteralType
      )
        return 'string';
      if (
        type.type === AST_NODE_TYPES.TSNumberKeyword ||
        type.type === AST_NODE_TYPES.TSBigIntKeyword
      )
        return 'number';
      if (type.type === AST_NODE_TYPES.TSTypeReference)
        return type.typeName.type === AST_NODE_TYPES.Identifier
          ? kindOfName(type.typeName.name)
          : undefined;
      if (type.type !== AST_NODE_TYPES.TSLiteralType) return undefined;
      const literal =
        type.literal.type === AST_NODE_TYPES.UnaryExpression
          ? type.literal.argument
          : type.literal;
      if (literal.type === AST_NODE_TYPES.TemplateLiteral) return 'string';
      const value = (literal as TSESTree.Literal).value;
      if (typeof value === 'string') return 'string';
      return typeof value === 'number' || typeof value === 'bigint'
        ? 'number'
        : undefined;
    }

    /** The one kind every non-nullish member of the annotation is. */
    function annotatedKind(annotation: TSESTree.TypeNode): Kind | undefined {
      const members =
        annotation.type === AST_NODE_TYPES.TSUnionType
          ? annotation.types
          : [annotation];
      const kinds = new Set(
        members
          .filter(
            (t) =>
              t.type !== AST_NODE_TYPES.TSNullKeyword &&
              t.type !== AST_NODE_TYPES.TSUndefinedKeyword,
          )
          .map(keywordKind),
      );
      return kinds.size === 1 ? [...kinds][0] : undefined;
    }

    function typedKind(node: TSESTree.Node): Kind | undefined {
      if (!hasParserServices(context)) return undefined;
      const services = getParserServices(context);
      const checker = (services.program as ts.Program).getTypeChecker();
      const type = checker.getNonNullableType(getTypeOfNode(node, services));
      const kinds = new Set(
        (type.isUnion() ? type.types : [type]).map((part) => {
          if (part.flags & (ts.TypeFlags.NumberLike | ts.TypeFlags.BigIntLike))
            return 'number';
          if (part.flags & ts.TypeFlags.StringLike) return 'string';
          return kindOfName(part.getSymbol()?.getName() ?? '');
        }),
      );
      return kinds.size === 1 ? [...kinds][0] : undefined;
    }

    /** What the receiver of a `toLocale*` method or `localeCompare` is. */
    function kindOf(node: TSESTree.Node): Kind | undefined {
      const sc = context.sourceCode;
      if (node.type === AST_NODE_TYPES.TSAsExpression)
        return annotatedKind(node.typeAnnotation);
      const n = valueOf(node);
      if (n.type === AST_NODE_TYPES.NewExpression)
        return n.callee.type === AST_NODE_TYPES.Identifier &&
          isGlobalName(n.callee, sc)
          ? kindOfName(n.callee.name)
          : undefined;
      if (
        n.type === AST_NODE_TYPES.CallExpression &&
        n.callee.type === AST_NODE_TYPES.MemberExpression &&
        n.callee.object.type === AST_NODE_TYPES.Identifier &&
        TYPED_ARRAY.test(n.callee.object.name) &&
        (propertyName(n.callee) === 'of' || propertyName(n.callee) === 'from')
      )
        return 'number';
      const known = constantOf(n, sc)?.value;
      if (typeof known === 'string') return 'string';
      if (typeof known === 'number' || typeof known === 'bigint')
        return 'number';
      const typed = typedKind(node);
      if (typed) return typed;
      const annotation = annotationOf(n, sc);
      return annotation && annotatedKind(annotation);
    }

    /** `DurationFormat` units after a numeric one must stay numeric. */
    function checkDurationStyles(
      values: Map<string, unknown>,
      report: (option: string) => void,
    ): void {
      const base = values.get('style');
      let previous = false;
      DURATION_UNITS.slice(4).forEach((unit, offset) => {
        const explicit = values.get(unit) as string | undefined;
        const fraction = offset >= 3;
        const style =
          explicit ?? (base === 'digital' || previous ? 'numeric' : undefined);
        if (previous && explicit !== undefined && !NUMERIC.has(explicit))
          report(unit);
        if (
          fraction &&
          style === 'numeric' &&
          values.get(`${unit}Display`) === 'always'
        )
          report(`${unit}Display`);
        // `2-digit` is only a style of the clock units.
        previous = style === 'numeric' || (!fraction && style === '2-digit');
      });
    }

    function check(
      api: string,
      call: TSESTree.Node,
      node: TSESTree.Node,
      forbidden?: string,
    ): void {
      const object = readResolvedObject(node, context.sourceCode);
      if (!object) return;
      const definitions = CONSTRUCTORS[api]!;
      const { props, complete } = object;
      // Methods, accessors and symbol keys mean the object is not a plain options bag.
      if (
        [...props].some(
          ([name, p]) =>
            p.method || p.kind !== 'init' || name.startsWith('Symbol.'),
        )
      )
        return;
      if (api === 'SupportedLocales' && !complete) return;
      const values = new Map<string, unknown>();
      const dynamic = new Set<string>();
      for (const [name, property] of props) {
        const known = knownValue(property.value);
        if (known) values.set(name, known.value);
        else dynamic.add(name);
      }
      const report = (
        option: string,
        messageId: MessageIds = 'invalid',
      ): void =>
        context.report({
          node: props.get(option)!.value,
          messageId,
          data: { option, api },
        });
      // With a run-time precision, which digit options are read is unknown.
      const unsure = [
        'roundingPriority',
        'minimumSignificantDigits',
        'maximumSignificantDigits',
      ].some((n) => dynamic.has(n));
      for (const [name, property] of props) {
        if (!Object.hasOwn(definitions, name)) {
          const near = Object.keys(definitions).filter((known) =>
            isNear(name.toLowerCase(), known.toLowerCase()),
          );
          if (near.length === 1 && !props.has(near[0]!))
            context.report({
              node: property.key,
              messageId: 'misspelled',
              data: { option: name, api, replacement: near[0] },
            });
          else
            context.report({
              node: property.key,
              messageId: 'unknown',
              data: { option: name, api },
            });
          continue;
        }
        if (unsure && name.endsWith('Digits')) continue;
        if (!values.has(name)) continue;
        let value = values.get(name);
        // Any falsy `useGrouping` means `false`.
        if (name === 'useGrouping' && !value) continue;
        if (
          name === 'roundingIncrement' &&
          value !== undefined &&
          typeof value !== 'bigint'
        )
          value = numberOf(value) > 5000 ? value : wholeOf(value);
        if (!isAllowed(definitions[name]!, value)) report(name);
      }
      const set = (name: string): boolean => values.get(name) !== undefined;
      const absent = (name: string): boolean =>
        complete && !dynamic.has(name) && !set(name);
      const style = values.get('style');
      const needed =
        api === 'DisplayNames' && call.type === AST_NODE_TYPES.NewExpression
          ? 'type'
          : api === 'NumberFormat' && (style === 'currency' || style === 'unit')
            ? style
            : undefined;
      if (needed && absent(needed))
        context.report({
          node,
          messageId: 'required',
          data: { option: needed },
        });
      for (const [option, governing, expected] of NEEDS)
        if (
          set(option) &&
          Object.hasOwn(definitions, option) &&
          complete &&
          !dynamic.has(governing) &&
          values.get(governing) !== expected
        )
          report(option, 'ignored');
      if (set('dateStyle') || set('timeStyle'))
        for (const name of [...Object.keys(components), 'formatMatcher'])
          if (set(name)) report(name, 'conflicting');
      if (forbidden && set(forbidden)) report(forbidden);
      if (set('hour12') && set('hourCycle')) report('hourCycle', 'ignored');
      const variants = values.get('variants');
      if (
        typeof variants === 'string' &&
        new Set(variants.toLowerCase().split('-')).size <
          variants.split('-').length
      )
        report('variants');
      for (const kind of ['FractionDigits', 'SignificantDigits'])
        if (
          wholeOf(values.get(`minimum${kind}`)) >
          wholeOf(values.get(`maximum${kind}`))
        )
          report(`minimum${kind}`);
      const increment = values.get('roundingIncrement');
      const fractionUnknown =
        dynamic.has('minimumFractionDigits') ||
        dynamic.has('maximumFractionDigits');
      if (
        !fractionUnknown &&
        Object.hasOwn(definitions, 'roundingIncrement') &&
        increment !== undefined &&
        wholeOf(increment) !== 1
      ) {
        const [low, high] = [
          values.get('minimumFractionDigits'),
          values.get('maximumFractionDigits'),
        ];
        if (
          set('minimumSignificantDigits') ||
          set('maximumSignificantDigits') ||
          (set('roundingPriority') &&
            values.get('roundingPriority') !== 'auto') ||
          values.get('notation') === 'compact' ||
          (low !== undefined &&
            high !== undefined &&
            wholeOf(low) !== wholeOf(high))
        )
          report('roundingIncrement');
      }
      if (api === 'DurationFormat') checkDurationStyles(values, report);
    }

    /** Checks the options argument, unless a spread can have moved it. */
    function checkArgument(
      node: TSESTree.CallExpression | TSESTree.NewExpression,
      index: number,
      api: string,
      forbidden?: string,
    ): void {
      if (
        node.arguments
          .slice(0, index + 1)
          .some((a) => a.type === AST_NODE_TYPES.SpreadElement)
      )
        return;
      const argument = node.arguments[index];
      if (argument) check(api, node, argument, forbidden);
    }

    function construct(
      node: TSESTree.NewExpression | TSESTree.CallExpression,
    ): void {
      const api = intlApi(node.callee) ?? '';
      if (Object.hasOwn(CONSTRUCTORS, api)) checkArgument(node, 1, api);
    }

    function supportedLocalesOf(callee: TSESTree.Node): boolean {
      const sc = context.sourceCode;
      if (callee.type === AST_NODE_TYPES.MemberExpression)
        return (
          memberName(callee, sc) === 'supportedLocalesOf' &&
          intlApi(callee.object) !== undefined
        );
      const picked = destructured(callee);
      return (
        picked?.name === 'supportedLocalesOf' &&
        intlApi(picked.from) !== undefined
      );
    }

    return {
      NewExpression: construct,
      CallExpression(node: TSESTree.CallExpression) {
        construct(node);
        if (supportedLocalesOf(node.callee))
          return checkArgument(node, 1, 'SupportedLocales');
        const callee = node.callee;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = memberName(callee, context.sourceCode) ?? '';
        const forbidden = LOCALE_METHODS.get(method);
        // The name is Date's own; only a proven Date makes the other style an error.
        if (forbidden)
          return checkArgument(
            node,
            1,
            'DateTimeFormat',
            kindOf(callee.object) === 'date' ? forbidden : undefined,
          );
        if (method === 'localeCompare' && kindOf(callee.object) === 'string')
          checkArgument(node, 2, 'Collator');
        if (method !== 'toLocaleString') return;
        const kind = kindOf(callee.object);
        if (kind === 'number') checkArgument(node, 1, 'NumberFormat');
        else if (kind === 'date') checkArgument(node, 1, 'DateTimeFormat');
      },
    };
  },
});
