/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidIntlOptions } from './no-invalid-intl-options';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-invalid-intl-options', noInvalidIntlOptions, {
  valid: [
    {
      name: "allows: new Intl.NumberFormat(...locales, {style: 'currency'});",
      code: "new Intl.NumberFormat(...locales, {style: 'currency'});",
    },
    {
      name: "allows: new Intl.NumberFormat('en', {roundingPriority: p, maximumFractionDigits: -1, maximumSignificantDigits: 0});",
      code: "new Intl.NumberFormat('en', {roundingPriority: p, maximumFractionDigits: -1, maximumSignificantDigits: 0});",
    },
    {
      name: "allows: new Intl.NumberFormat('en', {useGrouping: null});",
      code: "new Intl.NumberFormat('en', {useGrouping: null});",
    },
    {
      name: "allows: function run(v) { return v.toLocaleDateString('en', {timeStyle: 'short'}); }",
      code: "function run(v) { return v.toLocaleDateString('en', {timeStyle: 'short'}); }",
    },
    {
      name: "allows: Intl.DisplayNames('en', {});",
      code: "Intl.DisplayNames('en', {});",
    },
    {
      name: "allows: new Intl.NumberFormat('en', {roundingIncrement: 5, minimumFractionDigits: 2, maximumFractionDigits: 2});",
      code: "new Intl.NumberFormat('en', {roundingIncrement: 5, minimumFractionDigits: 2, maximumFractionDigits: 2});",
    },
    {
      name: "allows: new Intl.NumberFormat('en', {style: 'currency', currency: 'USD'});",
      code: "new Intl.NumberFormat('en', {style: 'currency', currency: 'USD'});",
    },
    {
      name: "allows: new Intl.NumberFormat('en', opts);",
      code: "new Intl.NumberFormat('en', opts);",
    },
    {
      name: "allows: new Intl.NumberFormat('en');",
      code: "new Intl.NumberFormat('en');",
    },
    {
      name: "allows: new Intl.NumberFormat('en', {style: 'currency', ...o});",
      code: "new Intl.NumberFormat('en', {style: 'currency', ...o});",
    },
    {
      name: "allows: new Intl.DateTimeFormat('en', {dateStyle: 'full', timeZone: 'UTC'});",
      code: "new Intl.DateTimeFormat('en', {dateStyle: 'full', timeZone: 'UTC'});",
    },
    {
      name: "allows: new Intl.DateTimeFormat('en', {year: y, month: '2-digit', fractionalSecondDigits: 3});",
      code: "new Intl.DateTimeFormat('en', {year: y, month: '2-digit', fractionalSecondDigits: 3});",
    },
    {
      name: "allows: new Intl.Collator('en', {get usage() { return 'x'; }});",
      code: "new Intl.Collator('en', {get usage() { return 'x'; }});",
    },
    {
      name: "allows: new Intl.Other('en', {style: 'x'});",
      code: "new Intl.Other('en', {style: 'x'});",
    },
    {
      name: "allows: new Foo.NumberFormat('en', {style: 'x'});",
      code: "new Foo.NumberFormat('en', {style: 'x'});",
    },
    {
      name: "allows: new NumberFormat('en', {style: 'x'});",
      code: "new NumberFormat('en', {style: 'x'});",
    },
    {
      name: "allows: new Intl.NumberFormat(...a, {style: 'x'});",
      code: "new Intl.NumberFormat(...a, {style: 'x'});",
    },
    {
      name: "allows: new Intl.NumberFormat('en', ...a);",
      code: "new Intl.NumberFormat('en', ...a);",
    },
    {
      name: "allows: date.toLocaleDateString('en', {month: 'long'});",
      code: "date.toLocaleDateString('en', {month: 'long'});",
    },
    {
      name: "allows: n.toLocaleString('en', {style: 'x'});",
      code: "n.toLocaleString('en', {style: 'x'});",
    },
    {
      name: "allows: new Intl.NumberFormat('en', {minimumFractionDigits: undefined});",
      code: "new Intl.NumberFormat('en', {minimumFractionDigits: undefined});",
    },
    {
      name: "allows: new Intl.PluralRules('en', {type: 'ordinal'});",
      code: "new Intl.PluralRules('en', {type: 'ordinal'});",
    },
  ],
  invalid: [
    {
      name: 'reports: DurationFormat years has a fixed set of styles',
      code: "new Intl.DurationFormat('en', {years: 'bogus'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: DurationFormat months has a fixed set of styles',
      code: "new Intl.DurationFormat('en', {months: 'bogus'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: DurationFormat weeks has a fixed set of styles',
      code: "new Intl.DurationFormat('en', {weeks: 'bogus'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: DurationFormat days has a fixed set of styles',
      code: "new Intl.DurationFormat('en', {days: 'bogus'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: DurationFormat hours has a fixed set of styles',
      code: "new Intl.DurationFormat('en', {hours: 'bogus'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: DurationFormat milliseconds has a fixed set of styles',
      code: "new Intl.DurationFormat('en', {milliseconds: 'bogus'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: DurationFormat microseconds has a fixed set of styles',
      code: "new Intl.DurationFormat('en', {microseconds: 'bogus'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'reports: DurationFormat nanoseconds has a fixed set of styles',
      code: "new Intl.DurationFormat('en', {nanoseconds: 'bogus'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.Collator('en', {numeric: true, foo: 1});",
      code: "new Intl.Collator('en', {numeric: true, foo: 1});",
      errors: [{ messageId: 'unknown' }],
    },
    {
      name: "reports: Intl.NumberFormat.supportedLocalesOf('en', {localeMatcher: 'x'});",
      code: "Intl.NumberFormat.supportedLocalesOf('en', {localeMatcher: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {style: 'currency'});",
      code: "new Intl.NumberFormat('en', {style: 'currency'});",
      errors: [{ messageId: 'required' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {style: 'unit', unit: 'MILE'});",
      code: "new Intl.NumberFormat('en', {style: 'unit', unit: 'MILE'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {currencySign: 'accounting'});",
      code: "new Intl.NumberFormat('en', {currencySign: 'accounting'});",
      errors: [{ messageId: 'ignored' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {minimumFractionDigits: 3, maximumFractionDigits: 1});",
      code: "new Intl.NumberFormat('en', {minimumFractionDigits: 3, maximumFractionDigits: 1});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {roundingIncrement: 3});",
      code: "new Intl.NumberFormat('en', {roundingIncrement: 3});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {roundingIncrement: 5, notation: 'compact'});",
      code: "new Intl.NumberFormat('en', {roundingIncrement: 5, notation: 'compact'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.DateTimeFormat('en', {hour12: true, hourCycle: 'h23'});",
      code: "new Intl.DateTimeFormat('en', {hour12: true, hourCycle: 'h23'});",
      errors: [{ messageId: 'ignored' }],
    },
    {
      name: "reports: new Intl.Locale('en', {variants: 'fonipa-fonipa'});",
      code: "new Intl.Locale('en', {variants: 'fonipa-fonipa'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.DisplayNames('en', {});",
      code: "new Intl.DisplayNames('en', {});",
      errors: [{ messageId: 'required' }],
    },
    {
      name: "reports: new Intl.DurationFormat('en', {minutes: 'numeric', seconds: 'long'});",
      code: "new Intl.DurationFormat('en', {minutes: 'numeric', seconds: 'long'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: const { NumberFormat: F } = Intl; new F('en', {style: 'x'});",
      code: "const { NumberFormat: F } = Intl; new F('en', {style: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: 'a'.localeCompare('b', 'en', {usage: 'x'});",
      code: "'a'.localeCompare('b', 'en', {usage: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: (1).toLocaleString('en', {style: 'x'});",
      code: "(1).toLocaleString('en', {style: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Date().toLocaleString('en', {dateStyle: 'x'});",
      code: "new Date().toLocaleString('en', {dateStyle: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Date().toLocaleDateString('en', {timeStyle: 'short'});",
      code: "new Date().toLocaleDateString('en', {timeStyle: 'short'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {style: 'money'});",
      code: "new Intl.NumberFormat('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: Intl.NumberFormat('en', {maximumFractionDigits: 101});",
      code: "Intl.NumberFormat('en', {maximumFractionDigits: 101});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {currency: 'US'});",
      code: "new Intl.NumberFormat('en', {currency: 'US'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: "reports: new Intl['NumberFormat']('en', {style: 'currency'});",
      code: "new Intl['NumberFormat']('en', {style: 'currency'});",
      errors: [{ messageId: 'required' }],
    },
    {
      name: "reports: new Intl.NumberFormat('en', {style: 'unit'});",
      code: "new Intl.NumberFormat('en', {style: 'unit'});",
      errors: [{ messageId: 'required' }],
    },
    {
      name: "reports: new Intl.DateTimeFormat('en', {dateStyle: 'full', year: 'numeric'});",
      code: "new Intl.DateTimeFormat('en', {dateStyle: 'full', year: 'numeric'});",
      errors: [{ messageId: 'conflicting' }],
    },
    {
      name: "reports: new Intl.DateTimeFormat('en', {timeStyle: 'full', hour: 'numeric'});",
      code: "new Intl.DateTimeFormat('en', {timeStyle: 'full', hour: 'numeric'});",
      errors: [{ messageId: 'conflicting' }],
    },
    {
      name: "reports: new Intl.DateTimeFormat('en', {mnth: 'long'});",
      code: "new Intl.DateTimeFormat('en', {mnth: 'long'});",
      errors: [{ messageId: 'misspelled' }],
    },
    {
      name: "reports: new Intl.DateTimeFormat('en', {monht: 'long'});",
      code: "new Intl.DateTimeFormat('en', {monht: 'long'});",
      errors: [{ messageId: 'misspelled' }],
    },
    {
      name: "reports: new Intl.DateTimeFormat('en', {yeear: 'numeric'});",
      code: "new Intl.DateTimeFormat('en', {yeear: 'numeric'});",
      errors: [{ messageId: 'misspelled' }],
    },
    {
      name: "reports: d.toLocaleTimeString('en', {hour: 'long'});",
      code: "d.toLocaleTimeString('en', {hour: 'long'});",
      errors: [{ messageId: 'invalid' }],
    },
  ],
});

ruleTester.run('no-invalid-intl-options (edges)', noInvalidIntlOptions, {
  valid: [
    {
      name: 'a symbol digit option that is absent from a range is not compared',
      code: "new Intl.NumberFormat('en', {minimumFractionDigits: n, maximumFractionDigits: 2});",
    },
    {
      name: 'a computed Intl member is not a known constructor',
      code: "new Intl[x]('en', {style: 'money'});",
    },
    {
      name: 'a callee that is neither a name nor a member is not Intl',
      code: "new (class {})('en', {style: 'money'});",
    },
    {
      name: 'a property picked from a nested pattern is not an Intl constructor',
      code: "const {a: {NumberFormat}} = Intl; new NumberFormat('en', {style: 'money'});",
    },
    {
      name: 'a rest element is not one Intl constructor',
      code: "const {...Rest} = Intl; new Rest('en', {style: 'money'});",
    },
    {
      name: 'a computed pattern key is not a known name',
      code: "const {[k]: F} = Intl; new F('en', {style: 'money'});",
    },
    {
      name: 'a let destructuring can be reassigned',
      code: "let {NumberFormat} = Intl; new NumberFormat('en', {style: 'money'});",
    },
    {
      name: 'new of a member expression has no known kind',
      code: "new a.Number().toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'new of a shadowed Number has no known kind',
      code: "const f = (Number) => new Number().toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'new of an unrelated class has no known kind',
      code: "new Foo().toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'of() on a plain array is not a number',
      code: "Array.of(1).toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'another typed array method is not known to give numbers',
      code: "Uint8Array.foo().toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'of() on a nested member is not a typed array',
      code: "a.b.of(1).toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'a plain function call has no known kind',
      code: "f().toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'a qualified type name is not a builtin',
      code: "(v: A.Date) => v.toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'an unrelated type reference is unknown',
      code: "(v: Foo) => v.toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'a boolean annotation is unknown',
      code: "(v: boolean) => v.toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'a boolean literal type is unknown',
      code: "(v: true) => v.toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'a union of two kinds is unknown',
      code: "(v: string | number) => v.toLocaleString('en', {style: 'money'});",
    },
    {
      name: 'a plain call is not a toLocale method',
      code: "foo('en', {style: 'money'});",
    },
    {
      name: 'a computed method name that is unknown is skipped',
      code: "x[y]('en', {style: 'money'});",
    },
    {
      name: 'supportedLocalesOf with a spread options object is not judged',
      code: "Intl.NumberFormat.supportedLocalesOf('en', {...o, localeMatcher: 'x'});",
    },
    {
      name: 'a destructured method from a non-Intl object is ignored',
      code: "const {supportedLocalesOf} = Foo; supportedLocalesOf('en', {localeMatcher: 'x'});",
    },
  ],
  invalid: [
    {
      name: 'a symbol member with an unknown key is still a symbol',
      code: "new Intl.NumberFormat('en', {style: Symbol[x]});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a 2-digit hour forces numeric style onto later units',
      code: "new Intl.DurationFormat('en', {hours: '2-digit', minutes: 'long'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a symbol is rejected as a digit count',
      code: "new Intl.NumberFormat('en', {maximumFractionDigits: Symbol.iterator});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a symbol read through a computed key is still a value',
      code: "new Intl.NumberFormat('en', {style: Symbol['iterator']});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a bigint is not an allowed option string',
      code: "new Intl.NumberFormat('en', {style: 1n});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a non-null assertion on the constructor is seen through',
      code: "new (Intl.NumberFormat!)('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a const alias of a constructor is followed',
      code: "const F = Intl.NumberFormat; new F('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a destructured constructor is Intl',
      code: "const {NumberFormat} = Intl; new NumberFormat('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a string pattern key names the constructor',
      code: "const {'NumberFormat': F} = Intl; new F('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a computed literal pattern key names the constructor',
      code: "const {['NumberFormat']: F} = Intl; new F('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'new Number() is a number receiver',
      code: "new Number(1).toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'new Date() is a date receiver',
      code: "new Date().toLocaleString('en', {year: 'long'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a new String is a string receiver for localeCompare',
      code: "new String('a').localeCompare('b', 'en', {usage: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a typed array of() is a number receiver',
      code: "Uint8Array.of(1).toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a typed array from() with a bracket key is a number receiver',
      code: "Int8Array['from']([1]).toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'an as assertion states the receiver kind',
      code: "(v as number).toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a template literal type is a string',
      code: "(v: `a${string}`) => v.localeCompare('b', 'en', {usage: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a string keyword is a string',
      code: "(v: string) => v.localeCompare('b', 'en', {usage: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a placeholder-free template type is a string',
      code: "(v: `a`) => v.localeCompare('b', 'en', {usage: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a string literal type is a string',
      code: "(v: 'a' | null) => v.localeCompare('b', 'en', {usage: 'x'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a bigint keyword is a number',
      code: "(v: bigint | undefined) => v.toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a number keyword is a number',
      code: "(v: number) => v.toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a negative literal type is a number',
      code: "(v: -1) => v.toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a bigint literal type is a number',
      code: "(v: 1n) => v.toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a typed array type reference is a number',
      code: "(v: Float64Array) => v.toLocaleString('en', {style: 'money'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'numeric hours force numeric style onto later units',
      code: "new Intl.DurationFormat('en', {hours: 'numeric', minutes: 'long'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a numeric fraction unit cannot always display',
      code: "new Intl.DurationFormat('en', {style: 'digital', millisecondsDisplay: 'always'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a unit after a numeric fraction unit cannot always display',
      code: "new Intl.DurationFormat('en', {milliseconds: 'numeric', microsecondsDisplay: 'always'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'an increment above 5000 is not floored into range',
      code: "new Intl.NumberFormat('en', {roundingIncrement: 5000.5});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'an increment cannot be combined with a rounding priority',
      code: "new Intl.NumberFormat('en', {roundingIncrement: 5, roundingPriority: 'morePrecision'});",
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'a destructured supportedLocalesOf is still checked',
      code: "const {supportedLocalesOf} = Intl.Collator; supportedLocalesOf('en', {localeMatcher: 'x'});",
      errors: [{ messageId: 'invalid' }],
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

typedTester.run('no-invalid-intl-options (typed edges)', noInvalidIntlOptions, {
  valid: [
    {
      name: 'typed: a boolean receiver has no known kind',
      code: 'declare const v: boolean; v.toLocaleString();',
      filename: 'file.ts',
    },
    {
      name: 'typed: a receiver that can be a number or a string is unknown',
      code: "declare const v: number | string; v.toLocaleString('en', {style: 'money'});",
      filename: 'file.ts',
    },
  ],
  invalid: [
    {
      name: 'typed: an inferred number is a number receiver',
      code: "declare function f(): number | null; f().toLocaleString('en', {style: 'money'});",
      filename: 'file.ts',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'typed: an inferred string is a string receiver',
      code: "declare function f(): string; f().localeCompare('b', 'en', {usage: 'x'});",
      filename: 'file.ts',
      errors: [{ messageId: 'invalid' }],
    },
    {
      name: 'typed: an inferred Date is a date receiver',
      code: "declare function f(): Date; f().toLocaleString('en', {year: 'long'});",
      filename: 'file.ts',
      errors: [{ messageId: 'invalid' }],
    },
  ],
});
