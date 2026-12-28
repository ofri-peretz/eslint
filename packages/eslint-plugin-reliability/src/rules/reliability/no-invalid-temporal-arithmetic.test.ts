/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidTemporalArithmetic } from './no-invalid-temporal-arithmetic';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-invalid-temporal-arithmetic', noInvalidTemporalArithmetic, {
  valid: [
    { name: 'allows: x.add({days: 1});', code: 'x.add({days: 1});' },
    {
      name: 'allows: Temporal.Now.instant().add({hours: 1});',
      code: 'Temporal.Now.instant().add({hours: 1});',
    },
    {
      name: 'allows: Temporal.Now.instant().add(d);',
      code: 'Temporal.Now.instant().add(d);',
    },
    {
      name: 'allows: Temporal.Now.instant().add();',
      code: 'Temporal.Now.instant().add();',
    },
    {
      name: 'allows: Temporal.Now.instant().add({days: 0});',
      code: 'Temporal.Now.instant().add({days: 0});',
    },
    {
      name: 'allows: Temporal.Now.instant().add({days: n});',
      code: 'Temporal.Now.instant().add({days: n});',
    },
    {
      name: 'allows: Temporal.Now.plainDateISO().add({months: 1});',
      code: 'Temporal.Now.plainDateISO().add({months: 1});',
    },
    {
      name: "allows: Temporal.Now.instant().round('second');",
      code: "Temporal.Now.instant().round('second');",
    },
    {
      name: 'allows: Temporal.Now.instant().round(opts);',
      code: 'Temporal.Now.instant().round(opts);',
    },
    {
      name: 'allows: Temporal.Now.instant().since(other);',
      code: 'Temporal.Now.instant().since(other);',
    },
    {
      name: "allows: Temporal.Now.instant().since(other, 'x');",
      code: "Temporal.Now.instant().since(other, 'x');",
    },
    {
      name: 'allows: Temporal.Now.instant().round({smallestUnit: unit});',
      code: 'Temporal.Now.instant().round({smallestUnit: unit});',
    },
    {
      name: 'allows: Temporal.Now.instant().round({...o});',
      code: 'Temporal.Now.instant().round({...o});',
    },
    {
      name: "allows: Temporal.Now.plainDateISO().round({smallestUnit: 'year'});",
      code: "Temporal.Now.plainDateISO().round({smallestUnit: 'year'});",
    },
    {
      name: "allows: Temporal.Now.instant().total('x');",
      code: "Temporal.Now.instant().total('x');",
    },
    {
      name: "allows: Temporal.Duration.from(d).total({unit: 'months', relativeTo: r});",
      code: "Temporal.Duration.from(d).total({unit: 'months', relativeTo: r});",
    },
    {
      name: "allows: Temporal.Duration.from(d).round({largestUnit: 'auto', smallestUnit: 'second'});",
      code: "Temporal.Duration.from(d).round({largestUnit: 'auto', smallestUnit: 'second'});",
    },
    {
      name: "allows: Temporal.Now.instant().until(o, {largestUnit: 'hour', smallestUnit: 'minute', roundingIncrement: 15, roundingM",
      code: "Temporal.Now.instant().until(o, {largestUnit: 'hour', smallestUnit: 'minute', roundingIncrement: 15, roundingMode: 'ceil'});",
    },
    {
      name: 'allows: Temporal.Now.instant().toString();',
      code: 'Temporal.Now.instant().toString();',
    },
    { name: 'allows: round(x);', code: 'round(x);' },
    {
      name: 'allows: const Temporal = T; Temporal.Now.instant().add({days: 1});',
      code: 'const Temporal = T; Temporal.Now.instant().add({days: 1});',
    },
    {
      name: 'allows: Temporal.Now.other().add({days: 1});',
      code: 'Temporal.Now.other().add({days: 1});',
    },
  ],
  invalid: [
    {
      name: "reports: const d = Temporal.Duration.from('P1M'); d.add({hours: 1});",
      code: "const d = Temporal.Duration.from('P1M'); d.add({hours: 1});",
      errors: [{ messageId: 'calendarUnit' }],
    },
    {
      name: "reports: Temporal.PlainDateTime.from('2024-01-01T00:00').round({smallestUnit: 'minute', roundingIncrement: 1000000001})",
      code: "Temporal.PlainDateTime.from('2024-01-01T00:00').round({smallestUnit: 'minute', roundingIncrement: 1000000001});",
      errors: [{ messageId: 'increment' }],
    },
    {
      name: "reports: Temporal.Duration.from({years: 1}).round({smallestUnit: 'month'});",
      code: "Temporal.Duration.from({years: 1}).round({smallestUnit: 'month'});",
      errors: [{ messageId: 'relativeTo' }],
    },
    {
      name: 'reports: Temporal.Duration.from(d).add({years: 1});',
      code: 'Temporal.Duration.from(d).add({years: 1});',
      errors: [{ messageId: 'calendarUnit' }],
    },
    {
      name: 'reports: Temporal.Now.instant().add({days: 1});',
      code: 'Temporal.Now.instant().add({days: 1});',
      errors: [{ messageId: 'calendarUnit' }],
    },
    {
      name: 'reports: new Temporal.Duration(1).subtract({days: 1}); Temporal.Instant.from(s).subtract({years: 1});',
      code: 'new Temporal.Duration(1).subtract({days: 1}); Temporal.Instant.from(s).subtract({years: 1});',
      errors: [{ messageId: 'calendarUnit' }, { messageId: 'calendarUnit' }],
    },
    {
      name: 'reports: Temporal.PlainYearMonth.from(s).add({days: 1});',
      code: 'Temporal.PlainYearMonth.from(s).add({days: 1});',
      errors: [{ messageId: 'calendarUnit' }],
    },
    {
      name: "reports: Temporal.Now.instant().round({smallestUnit: 'day'});",
      code: "Temporal.Now.instant().round({smallestUnit: 'day'});",
      errors: [{ messageId: 'invalidOption' }],
    },
    {
      name: "reports: Temporal.Now.instant().round({smallestUnit: 'second', roundingMode: 'up'});",
      code: "Temporal.Now.instant().round({smallestUnit: 'second', roundingMode: 'up'});",
      errors: [{ messageId: 'invalidOption' }],
    },
    {
      name: 'reports: Temporal.Now.instant().round({});',
      code: 'Temporal.Now.instant().round({});',
      errors: [{ messageId: 'missingUnit' }],
    },
    {
      name: 'reports: Temporal.Duration.from(d).round({});',
      code: 'Temporal.Duration.from(d).round({});',
      errors: [{ messageId: 'missingUnit' }],
    },
    {
      name: 'reports: Temporal.Duration.from(d).total({});',
      code: 'Temporal.Duration.from(d).total({});',
      errors: [{ messageId: 'missingUnit' }],
    },
    {
      name: "reports: Temporal.Now.plainDateISO().until(o, {largestUnit: 'day', smallestUnit: 'month'});",
      code: "Temporal.Now.plainDateISO().until(o, {largestUnit: 'day', smallestUnit: 'month'});",
      errors: [{ messageId: 'unitOrder' }],
    },
    {
      name: "reports: Temporal.Now.plainTimeISO().round({smallestUnit: 'minute', roundingIncrement: 7});",
      code: "Temporal.Now.plainTimeISO().round({smallestUnit: 'minute', roundingIncrement: 7});",
      errors: [{ messageId: 'increment' }],
    },
    {
      name: "reports: Temporal.Now.instant().round({smallestUnit: 'second', roundingIncrement: 0});",
      code: "Temporal.Now.instant().round({smallestUnit: 'second', roundingIncrement: 0});",
      errors: [{ messageId: 'increment' }],
    },
    {
      name: "reports: Temporal.Duration.from(d).total('months');",
      code: "Temporal.Duration.from(d).total('months');",
      errors: [{ messageId: 'relativeTo' }],
    },
    {
      name: "reports: Temporal.Duration.from(d).round({largestUnit: 'year'});",
      code: "Temporal.Duration.from(d).round({largestUnit: 'year'});",
      errors: [{ messageId: 'relativeTo' }],
    },
  ],
});

const typedTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

typedTester.run(
  'no-invalid-temporal-arithmetic (typed)',
  noInvalidTemporalArithmetic,
  {
    valid: [
      {
        name: 'allows: a Duration rounds to millisecond',
        code: "Temporal.Duration.from('PT1H').round({smallestUnit: 'millisecond'});",
      },
      {
        name: 'allows: a Duration rounds to microsecond',
        code: "Temporal.Duration.from('PT1H').round({smallestUnit: 'microsecond'});",
      },
      {
        name: 'allows: a Duration rounds to nanosecond',
        code: "Temporal.Duration.from('PT1H').round({smallestUnit: 'nanosecond'});",
      },
      {
        name: 'allows: declare class Duration { add(x: object): void } declare const d: Duration; d.add({years: 1});',
        code: 'declare class Duration { add(x: object): void } declare const d: Duration; d.add({years: 1});',
        filename: 'file.ts',
      },
    ],
    invalid: [
      {
        name: 'reports: an indexed access type names the same Temporal type',
        code: 'export const f = (d: Temporal["ZonedDateTime"]) => d.round({smallestUnit: "year"});',
        filename: 'file.ts',
        errors: [{ messageId: 'invalidOption' }],
      },
      {
        name: 'reports: rounding a Duration to weeks needs relativeTo',
        code: "Temporal.Duration.from('PT1H').round({smallestUnit: 'week'});",
        errors: [{ messageId: 'relativeTo' }],
      },
      {
        name: 'reports: a ZonedDateTime annotation does not round to years',
        code: "export const f = (d: Temporal.ZonedDateTime) => d.round({smallestUnit: 'year'});",
        filename: 'file.ts',
        errors: [{ messageId: 'invalidOption' }],
      },
      {
        name: 'reports: declare namespace Temporal { class Instant { add(x: object): void } const later: Instant } Temporal.later.add(',
        code: 'declare namespace Temporal { class Instant { add(x: object): void } const later: Instant } Temporal.later.add({days: 1});',
        filename: 'file.ts',
        errors: [{ messageId: 'calendarUnit' }],
      },
    ],
  },
);

ruleTester.run(
  'no-invalid-temporal-arithmetic (edges)',
  noInvalidTemporalArithmetic,
  {
    valid: [
      {
        name: 'a string that is not an ISO duration says nothing',
        code: "Temporal.Now.instant().add('junk');",
      },
      {
        name: 'a duration amount beyond safe integers is not judged',
        code: "Temporal.Now.instant().add('P99999999999999999999Y');",
      },
      {
        name: 'a generic without a constraint has no type',
        code: 'function f<T>(d: T) { d.add({years: 1}); }',
      },
      {
        name: 'a generic constrained to a keyword has no type',
        code: 'function f<T extends string>(d: T) { d.add({years: 1}); }',
      },
      {
        name: 'an indexed access with a computed index is unknown',
        code: '(d: Temporal[K]) => d.add({years: 1});',
      },
      {
        name: 'an indexed access of an unknown member is unknown',
        code: '(d: Temporal["Nope"]) => d.add({years: 1});',
      },
      {
        name: 'an indexed access of another namespace is unknown',
        code: '(d: Other["Instant"]) => d.add({years: 1});',
      },
      {
        name: 'a keyword annotation is not a Temporal type',
        code: '(d: string) => d.add({years: 1});',
      },
      {
        name: 'a type in another namespace is not Temporal',
        code: '(d: Other.Instant) => d.add({years: 1});',
      },
      {
        name: 'an unknown factory name states no type',
        code: 'Temporal.Instant[x]().add({years: 1});',
      },
      {
        name: 'a non-Temporal assertion states no type',
        code: '(d as any).add({years: 1});',
      },
      {
        name: 'a conditional with two different types is unknown',
        code: '(x ? Temporal.Now.instant() : Temporal.Now.plainDateISO()).add({years: 1});',
      },
      {
        name: 'a duration object read into may have been rewritten',
        code: 'const d = {years: 1}; d.years = 0; Temporal.Now.instant().add(d);',
      },
      {
        name: 'a property passed to a call counts as a read that may rewrite',
        code: 'const d = {years: 1}; f(d.years); Temporal.Now.instant().add(d);',
      },
      {
        name: 'new Duration with unknown amounts is not judged',
        code: 'Temporal.Now.instant().add(new Temporal.Duration(a, b));',
      },
      {
        name: 'a valid overflow option is accepted',
        code: "Temporal.Now.plainDateISO().add({days: 1}, {overflow: 'reject'});",
      },
      {
        name: 'an undefined overflow option is the default',
        code: 'Temporal.Now.plainDateISO().add({days: 1}, {overflow: undefined});',
      },
      {
        name: 'compare with one argument is not judged',
        code: "Temporal.Duration.compare('P1Y');",
      },
      {
        name: 'compare with a relativeTo is fine',
        code: "Temporal.Duration.compare('P1Y', 'P2Y', {relativeTo: start});",
      },
      {
        name: 'compare with unknown options is not judged',
        code: "Temporal.Duration.compare('P1Y', 'P2Y', options);",
      },
      {
        name: 'compare of identical calendar durations needs no calendar',
        code: "Temporal.Duration.compare('P1Y', 'P1Y');",
      },
      {
        name: 'compare of time-only durations needs no calendar',
        code: "Temporal.Duration.compare('PT1H', 'PT2H');",
      },
      {
        name: 'compare of an unknown duration is not judged',
        code: "Temporal.Duration.compare('P1Y', other);",
      },
      {
        name: 'compare on another object is not Temporal',
        code: "Other.compare('P1Y', 'P2Y');",
      },
      {
        name: 'a computed method name that is unknown is skipped',
        code: 'Temporal.Now.instant()[m]({years: 1});',
      },
      {
        name: 'an optional call on a call result may not run',
        code: 'f()?.add({years: 1});',
      },
      {
        name: 'a difference with only largestUnit accepts any increment',
        code: "Temporal.Now.instant().since(o, {largestUnit: 'hour', roundingIncrement: 7});",
      },
      {
        name: 'an unknown increment is not judged',
        code: "Temporal.Now.instant().round({smallestUnit: 'minute', roundingIncrement: n});",
      },
      {
        name: 'a calendar increment balanced into the same unit is fine',
        code: "Temporal.Duration.from('PT1H').round({smallestUnit: 'week', largestUnit: 'week', roundingIncrement: 2, relativeTo: s});",
      },
      {
        name: 'a calendar increment with auto largestUnit on the top unit is fine',
        code: "Temporal.Duration.from('P1W').round({smallestUnit: 'week', largestUnit: 'auto', roundingIncrement: 2, relativeTo: s});",
      },
    ],
    invalid: [
      {
        name: 'reports: a generic constrained by an indexed access type',
        code: 'function f<T extends Temporal["Instant"]>(d: T) { d.add({ years: 1 }); }',
        filename: 'file.ts',
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'a ZonedDateTime difference takes every unit but not an unknown one',
        code: "Temporal.Now.zonedDateTimeISO().since(o, {largestUnit: 'fortnight'});",
        errors: [{ messageId: 'invalidOption' }],
      },
      {
        name: 'a negative ISO duration still has nonzero calendar units',
        code: "Temporal.Now.instant().add('-P1Y');",
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'a PlainDate difference has no time units',
        code: "Temporal.Now.plainDateISO().since(o, {largestUnit: 'hour'});",
        errors: [{ messageId: 'invalidOption' }],
      },
      {
        name: 'a PlainYearMonth difference has no weeks',
        code: "Temporal.PlainYearMonth.from(s).since(o, {smallestUnit: 'week'});",
        errors: [{ messageId: 'invalidOption' }],
      },
      {
        name: 'a generic constraint states the Temporal type',
        code: 'function f<T extends Temporal.Instant>(d: T) { d.add({years: 1}); }',
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'a non-null receiver keeps its type',
        code: '(Temporal.Now.instant())!.add({years: 1});',
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'a satisfies assertion states the type',
        code: '(d satisfies Temporal.Instant).add({years: 1});',
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'an as any assertion does not hide a const value',
        code: 'const d = Temporal.Now.instant(); (d as any).add({years: 1});',
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'a non-null argument is unwrapped',
        code: "Temporal.Now.instant().add(('P1Y' as string)!);",
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'a conditional with one type on both branches has that type',
        code: '(x ? Temporal.Now.instant() : Temporal.Now.instant()).add({years: 1});',
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'a method call on a duration object does not rewrite it',
        code: 'const d = {years: 1}; d.toString(); Temporal.Now.instant().add(d);',
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'a new Duration with a calendar amount',
        code: 'Temporal.Now.instant().add(new Temporal.Duration(1, undefined));',
        errors: [{ messageId: 'calendarUnit' }],
      },
      {
        name: 'an unknown overflow value is rejected',
        code: "Temporal.Now.plainDateISO().add({days: 1}, {overflow: 'clamp'});",
        errors: [{ messageId: 'invalidOption' }],
      },
      {
        name: 'compare of different calendar durations needs relativeTo',
        code: "Temporal.Duration.compare('P1Y', 'P2Y');",
        errors: [{ messageId: 'relativeTo' }],
      },
      {
        name: 'compare with an explicitly undefined relativeTo still lacks one',
        code: "Temporal.Duration.compare('P1Y', 'P1Y1D', {relativeTo: undefined});",
        errors: [{ messageId: 'relativeTo' }],
      },
      {
        name: 'round with no argument misses smallestUnit',
        code: 'Temporal.Now.instant().round();',
        errors: [{ messageId: 'missingUnit' }],
      },
      {
        name: 'total with no argument misses unit',
        code: "Temporal.Duration.from('PT1H').total();",
        errors: [{ messageId: 'missingUnit' }],
      },
      {
        name: 'a symbol increment throws',
        code: "Temporal.Now.instant().round({smallestUnit: 'minute', roundingIncrement: Symbol.iterator});",
        errors: [{ messageId: 'increment' }],
      },
      {
        name: 'a null increment literal throws',
        code: "Temporal.Now.instant().round({smallestUnit: 'minute', roundingIncrement: null});",
        errors: [{ messageId: 'increment' }],
      },
      {
        name: 'a day is rounded in steps of one only',
        code: "Temporal.Now.zonedDateTimeISO().round({smallestUnit: 'day', roundingIncrement: 2});",
        errors: [{ messageId: 'increment' }],
      },
      {
        name: 'a calendar increment of a Duration may exceed a unit but needs one top unit',
        code: "Temporal.Duration.from('P1Y').round({smallestUnit: 'month', roundingIncrement: 2, relativeTo: s});",
        errors: [{ messageId: 'increment' }],
      },
      {
        name: 'a calendar increment cannot balance into a larger unit',
        code: "Temporal.Duration.from('PT1H').round({smallestUnit: 'week', largestUnit: 'year', roundingIncrement: 2, relativeTo: s});",
        errors: [{ messageId: 'increment' }],
      },
    ],
  },
);
