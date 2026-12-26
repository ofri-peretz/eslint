/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noFloatEquality } from './no-float-equality';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

const one = [{ messageId: 'floatEquality' as const }];

ruleTester.run('no-float-equality', noFloatEquality, {
  valid: [
    {
      name: 'a call that is not the test runner expect',
      code: 'check(0.1 + 0.2).toBe(0.3);',
    },
    {
      name: 'an expect-named import of something else',
      code: "import { expect as check } from './helpers'; check(0.1 + 0.2).toBe(0.3);",
    },
    ...[
      'count === 3;',
      'count !== 10 / 2;',
      'x === 3 / 2;',
      'x === 5 / 4;',
      'x === 7 / 8;',
      'x === 1.5 / 2;',
      'x === 1 / 0;',
      'x === 0 / 3;',
      'codePoint === 0xFEFF;',
      'mask === 0b101;',
      'mode === 0o17;',
      'big === 10n;',
      'timestamp === 1e15;',
      'anchor === 0.5;',
      'ratio === 1.25;',
      'whole === 1.0;',
      'zero === 0.0;',
      'x === 1_000.5;',
      'x === .5;',
      'x === -0.5;',
      'negated === -other;',
      'scaled === +0.5 * 2;',
      'doubled === -other * 2;',
      'flag === !other;',
      'kind === typeof other;',
      'positive === +other;',
      'x === 0.5 % 0;',
      'total === 1000 * 1.2;',
      'total === (3 / 2) * 2;',
      'imageWidth === CONTAINER_HEIGHT * 0.75;',
      'expectedRemainder === total % 0.5;',
      'result === expected;',
      'value < 4 || value > 5;',
      'value <= 4 && value >= 5;',
      'value <= 0.3 && value <= 0.3;',
      'value < 0.3 || value < 0.3;',
      'value <= 0.3 && other >= 0.3;',
      'value <= 0.3 || value >= 0.3;',
      'value <= a && value >= b;',
      'a <= 0.3 && a >= 0.3 + 1;',
      'a ?? b;',
      'a <= 0.3 && b;',
      'a <= 0.3 && a > 0.3;',
      'Math.abs(total - 0.3) < Number.EPSILON;',
      'almostEqual(total, 0.3);',
      'x === +y;',
      'x === -y;',
      'x === !y;',
      'x === a.b;',
      'x === y++;',
      'x > 0.3;',
      'x === "0.3";',
      '(x as unknown) === (y as unknown);',
      'x === 2 ** 0.5;',
      'x === 10 % 3;',
      'x === -1 / 2;',
      'x === 2 ** -2;',
    ].map((code) => ({ name: `exact: ${code}`, code })),
    {
      name: 'a const that is exact',
      code: 'const exact = 4 / 2; exact === 2;',
    },
    {
      name: 'a let is not tracked',
      code: 'let mutable = 0.1 + 0.2; mutable === expected;',
    },
    {
      name: 'a const holding an integer quotient',
      code: 'const precision = 10 / 2; total === precision;',
    },
    {
      name: 'a const holding arithmetic that lands on an integer',
      code: 'const safeTotal = 1000 * 1.2; total === safeTotal;',
    },
    {
      name: 'a const with a destructuring pattern',
      code: 'const { a } = obj; a === b;',
    },
    {
      name: 'a const declared without a value in an ambient context',
      code: 'declare const d: number; d === e;',
    },
    {
      name: 'a function parameter',
      code: 'function f(p) { return p === q; }',
    },
    {
      name: 'a name that is not declared',
      code: 'undeclared === other;',
    },
    {
      name: 'cases with exact values',
      code: 'switch (count) { case 3: case 10 / 2: publish(count); }',
    },
    {
      name: 'a default case',
      code: 'switch (count) { default: publish(count); }',
    },
    {
      name: 'toBeCloseTo is the tolerant matcher',
      code: "import { expect } from 'vitest'; expect(serviceFee(2)).toBeCloseTo(0.3);",
    },
    {
      name: 'not.toBeCloseTo',
      code: "import { expect, test } from 'vitest'; test('t', () => { expect(0.1 + 0.2).not.toBeCloseTo(0.4); });",
    },
    {
      name: 'node:assert with an almostEqual helper',
      code: "import assert from 'node:assert/strict'; assert.ok(almostEqual(taxAmount(1), 1 / 12));",
    },
    {
      name: 'chai closeTo',
      code: "import { expect } from 'chai'; expect(0.1 + 0.2).to.be.closeTo(0.3, Number.EPSILON);",
    },
    {
      name: 'a local function named expect',
      code: 'function expect(value) { return { toBe(expected) {} }; } expect(0.1 + 0.2).toBe(0.3);',
    },
    {
      name: 'an expect imported from a library that is not a test runner',
      code: "import { expect } from './my-expect'; expect(0.1 + 0.2).toBe(0.3);",
    },
    {
      name: 'an import named something else',
      code: "import { check as expect } from 'vitest'; expect(0.1 + 0.2).toBe(0.3);",
    },
    {
      name: 'expect with the wrong number of arguments',
      code: "import { expect } from 'vitest'; expect(0.1 + 0.2, 'msg').toBe(0.3); expect().toBe(0.3);",
    },
    {
      name: 'a matcher with the wrong number of arguments',
      code: "import { expect } from 'vitest'; expect(0.1 + 0.2).toBe();",
    },
    {
      name: 'a matcher after resolves',
      code: "import { expect } from 'vitest'; expect(p).resolves.toBe(0.3);",
    },
    {
      name: 'a double not',
      code: "import { expect } from 'vitest'; expect(0.1 + 0.2).not.not.toBe(0.3);",
    },
    {
      name: 'a chai link that is not English',
      code: "import { expect } from 'chai'; expect(0.1 + 0.2).foo.equal(0.3);",
    },
    {
      name: 'a jest matcher on a chai expect',
      code: "import { expect } from 'chai'; expect(0.1 + 0.2).toBe(0.3);",
    },
    {
      name: 'a chai matcher on a vitest expect',
      code: "import { expect } from 'vitest'; expect(0.1 + 0.2).to.equal(0.3);",
    },
    {
      name: 'a call that is not an expect chain',
      code: 'foo(0.1 + 0.2).toBe(0.3); a.b.c(0.3); (0.1).toFixed(2);',
    },
    {
      name: 'an expect whose call is not an identifier callee',
      code: 'obj.expect(0.1 + 0.2).toBe(0.3);',
    },
    {
      name: 'a matcher on a plain member',
      code: 'subject.toBe(0.3);',
    },
    {
      name: 'strictEqual of exact values',
      code: "import assert from 'node:assert'; assert.strictEqual(count, 3);",
    },
    {
      name: 'a strictEqual that is not node:assert',
      code: "import assert from './assert'; assert.strictEqual(total, 0.3);",
    },
    {
      name: 'a strictEqual on a local assert',
      code: 'const assert = makeAssert(); assert.strictEqual(total, 0.3);',
    },
    {
      name: 'a bare assert call is not a comparison',
      code: "import assert from 'node:assert'; assert(total, 0.3);",
    },
    {
      name: 'an assertion with one argument',
      code: "import assert from 'node:assert'; assert.strictEqual(total);",
    },
    {
      name: 'a method that is not an equality',
      code: "import assert from 'node:assert'; assert.throws(total, 0.3);",
    },
    {
      name: 'a namespace import used as a function',
      code: "import * as assert from 'node:assert'; assert.ok(total, 0.3);",
    },
    {
      name: 'a named strictEqual from a module that is not assert',
      code: "import { strictEqual } from './util'; strictEqual(total, 0.3);",
    },
    {
      name: 'a named import used through a member',
      code: "import { strictEqual } from 'node:assert'; strictEqual.call(null, total, 0.3);",
    },
    {
      name: 'a default import called with a method it does not own as a bare function',
      code: "import assert from 'node:assert'; const f = assert.strictEqual; f(total, 0.3);",
    },
    {
      name: 'a call through a function result',
      code: "import assert from 'node:assert'; get()(total, 0.3);",
    },
    {
      name: 'a require without a string',
      code: 'const assert = require(); assert.strictEqual(total, 0.3);',
    },
    {
      name: 'a require of a non-assert module',
      code: "const assert = require('./assert'); assert.strictEqual(total, 0.3);",
    },
    {
      name: 'a destructure with a default value',
      code: "const { strictEqual = f } = require('assert'); strictEqual(total, 0.3);",
    },
    {
      name: 'a destructure with a rest element',
      code: "const { ...strictEqual } = require('assert'); strictEqual(total, 0.3);",
    },
    {
      name: 'an array pattern from a require',
      code: "const [strictEqual] = require('assert'); strictEqual(total, 0.3);",
    },
    {
      name: 'a require of a call result',
      code: "const assert = other('assert'); assert.strictEqual(total, 0.3);",
    },
    {
      name: 'a variable initialised by something else',
      code: 'const assert = 5; assert.strictEqual(total, 0.3);',
    },
    {
      name: 'a function-declared name',
      code: 'function assert() {} assert.strictEqual(total, 0.3);',
    },
    {
      name: 'cypress should with another assertion',
      code: "cy.wrap(price()).should('be.visible', 0.3);",
    },
    {
      name: 'cypress should with a non-string assertion',
      code: 'cy.wrap(price()).should(kind, 0.3);',
    },
    {
      name: 'cypress should without an expected value',
      code: "cy.wrap(price()).should('equal');",
    },
    {
      name: 'cypress should on something other than wrap',
      code: "cy.get('.price').should('equal', 0.3);",
    },
    {
      name: 'cypress should on a call that is not a member',
      code: "wrap(price()).should('equal', 0.3);",
    },
    {
      name: 'cypress should on a wrap with several arguments',
      code: "cy.wrap(price(), opts).should('equal', 0.3);",
    },
    {
      name: 'a cy that the file declares itself',
      code: "const cy = make(); cy.wrap(price()).should('equal', 0.3);",
    },
    {
      name: 'cy.other().should',
      code: "cy.other(price()).should('equal', 0.3);",
    },
    {
      name: 'cypress should on an object that is not a call',
      code: "subject.should('equal', 0.3);",
    },
    {
      name: 'an assert that is declared without a value',
      code: 'declare const assert: any; assert.strictEqual(total, 0.3);',
    },
    {
      name: 'a cy that is a member of something else',
      code: "a.cy.wrap(price()).should('equal', 0.3);",
    },
    {
      name: 'a call on a member of a non-identifier object',
      code: "import assert from 'node:assert'; get().strictEqual(total, 0.3);",
    },
    {
      name: 'a chain link decided at runtime is not a matcher chain',
      code: 'expect(0.1 + 0.2)[link].toBe(0.3);',
    },
    {
      name: 'a matcher decided at runtime',
      code: 'expect(0.1 + 0.2)[matcher](0.3);',
    },
    {
      name: 'an assert method decided at runtime',
      code: "import assert from 'node:assert'; assert[method](total, 0.3);",
    },
    {
      name: 'a destructured import under a runtime key',
      code: "const { [key]: same } = require('assert'); same(total, 0.3);",
    },
    {
      name: 'a method other than should after a cypress wrap',
      code: "cy.wrap(total).and('equal', 0.3);",
    },
    {
      name: 'a bare should call is not a cypress assertion',
      code: "should('equal', 0.3);",
    },
    {
      name: 'a cypress should whose kind is not a literal',
      code: 'cy.wrap(total).should(kind, 0.3);',
    },
    {
      name: 'a cypress should with no arguments',
      code: 'cy.wrap(total).should();',
    },
    {
      name: 'a wrap on another object than cy',
      code: "other.wrap(total).should('equal', 0.3);",
    },
    {
      name: 'a wrap on a nested object path',
      code: "a.cy.wrap(total).should('equal', 0.3);",
    },
    {
      name: 'a quotient that is exact once reduced',
      code: 'total === 3 / 6;',
    },
    {
      name: 'a quotient by zero',
      code: 'total === 0.5 / 0;',
    },
    {
      name: 'a matcher read from a computed key chain with a dynamic link',
      code: 'expect(0.1 + 0.2)[a][b].toBe(0.3);',
    },
    {
      name: 'an assert method that is computed from a template with substitutions',
      code: "import assert from 'node:assert'; assert[`strict${x}`](total, 0.3);",
    },
  ],
  invalid: [
    ...[
      'if (total === 0.3) { publish(total); }',
      'if (total === +0.3) { publish(total); }',
      'if (delta !== -1e-12) { publish(delta); }',
      "const retryStatus = total !== 0.3 ? 'retry' : 'settled';",
      'function isUnexpected() { return getRatio() != 10 / 3; }',
      'function isUnexpected() { return getRatio() != -10 / 3; }',
      'const same = 0.1 + 0.2 == expected;',
      'const same = amount * 0.0825 === expectedTax;',
      'x === 1 / 3;',
      'x === 1e-7;',
      'x === 0.1;',
      'x === 1_0.1;',
      'x === 2 ** -0.3;',
      '0.3 === x;',
      'x === (0.3 as number);',
      'x === 0.3!;',
      'x === <number>0.3;',
      'x === (0.3 satisfies number);',
      'x === 1.1 - 0.1 * 3;',
    ].map((code) => ({ name: code, code, errors: one })),
    {
      name: 'a range that collapses to equality, subject first',
      code: 'if (average <= 1.1 && average >= 1.1) { publish(average); }',
      errors: one,
    },
    {
      name: 'a range that collapses to equality, reversed',
      code: 'if (average >= 1.1 && average <= 1.1) { publish(average); }',
      errors: one,
    },
    {
      name: 'a range with the bound written first',
      code: 'if (1.1 >= average && 1.1 <= average) { publish(average); }',
      errors: one,
    },
    {
      name: 'a range with mixed order',
      code: 'if (1.1 <= average && average <= 1.1) { publish(average); }',
      errors: one,
    },
    {
      name: 'a range that is an inequality',
      code: 'if (rate < 10 / 3 || rate > 10 / 3) { retry(); }',
      errors: one,
    },
    {
      name: 'an inequality with the strict operators swapped',
      code: 'if (rate > 10 / 3 || rate < 10 / 3) { retry(); }',
      errors: one,
    },
    {
      name: 'an inequality with the bound first',
      code: 'if (10 / 3 < rate || rate < 10 / 3) { retry(); }',
      errors: one,
    },
    {
      name: 'a range over a const average',
      code: 'const averageScore = (0.8 + 0.3) / 2; if (averageScore <= 0.55 && averageScore >= 0.55) { publish(averageScore); }',
      errors: one,
    },
    {
      name: 'a range whose spacing differs',
      code: 'if (a.b<=0.3&&a . b>=0.3) {}',
      errors: one,
    },
    {
      name: 'a const holding an inexact sum',
      code: 'const expectedTotal = 0.1 + 0.2; if (actualTotal === expectedTotal) { publish(actualTotal); }',
      errors: one,
    },
    {
      name: 'a const that copies an inexact const',
      code: 'const rawTotal = 0.1 + 0.2; const expectedTotal = rawTotal; if (actualTotal === expectedTotal) { publish(actualTotal); }',
      errors: one,
    },
    {
      name: 'a const whose inexact value is read twice',
      code: 'const f = 0.1; a === f; b === f;',
      errors: [...one, ...one],
    },
    {
      name: 'a self-referencing const does not loop',
      code: 'const a = a + 0.1; a === b;',
      errors: one,
    },
    {
      name: 'cases with inexact values',
      code: 'switch (total) { case 0.3: publish(total); break; case 1 / 3: retry(); break; }',
      errors: [...one, ...one],
    },
    {
      name: 'vitest toBe',
      code: "import { expect, test } from 'vitest'; test('t', () => { expect(0.1 + 0.2).toBe(0.3); });",
      errors: one,
    },
    {
      name: 'vitest not.toBe',
      code: "import { expect } from 'vitest'; expect(0.1 + 0.2).not.toBe(0.4);",
      errors: one,
    },
    {
      name: 'toEqual',
      code: "import { expect } from '@jest/globals'; expect(price).toEqual(0.3);",
      errors: one,
    },
    {
      name: 'toStrictEqual',
      code: "import { expect } from 'bun:test'; expect(price).toStrictEqual(0.3);",
      errors: one,
    },
    {
      name: 'playwright expect',
      code: "import { expect } from '@playwright/test'; expect(price).toBe(0.3);",
      errors: one,
    },
    {
      name: 'a global expect (jest, vitest globals)',
      code: 'expect(0.1 + 0.2).toBe(0.3);',
      errors: one,
    },
    {
      name: 'a global expect with a chai matcher',
      code: 'expect(0.1 + 0.2).to.equal(0.3);',
      errors: one,
    },
    {
      name: 'a string-named import of expect',
      code: "import { 'expect' as ex } from 'vitest'; ex(0.1 + 0.2).toBe(0.3);",
      errors: one,
    },
    {
      name: 'a chai expect imported under another name',
      code: "import { expect as chaiExpect } from 'chai'; chaiExpect(0.1 + 0.2).to.equal(0.3);",
      errors: one,
    },
    {
      name: 'chai deep equal chain',
      code: "import { expect } from 'chai'; expect(price).to.be.deep.equal(0.3);",
      errors: one,
    },
    {
      name: 'chai eql',
      code: "import { expect } from 'chai'; expect(price).to.eql(0.3);",
      errors: one,
    },
    {
      name: 'chai expect required',
      code: "const { expect } = require('chai'); expect(price).to.equal(0.3);",
      errors: one,
    },
    {
      name: 'vitest expect required with a rename',
      code: "const { expect: ex } = require('vitest'); ex(price).toBe(0.3);",
      errors: one,
    },
    {
      name: 'node:assert strictEqual on a default import',
      code: "import assert from 'node:assert/strict'; assert.strictEqual(taxAmount(1), 1 / 12);",
      errors: one,
    },
    {
      name: 'node:assert notStrictEqual',
      code: "import assert from 'node:assert/strict'; assert.notStrictEqual(taxAmount(1), 1 / 12);",
      errors: one,
    },
    {
      name: 'assert deepEqual on a namespace import',
      code: "import * as assert from 'assert'; assert.deepEqual(total, 0.3);",
      errors: one,
    },
    {
      name: 'assert.equal',
      code: "import assert from 'assert'; assert.equal(total, 0.3);",
      errors: one,
    },
    {
      name: 'an inexact actual value',
      code: "import assert from 'assert'; assert.strictEqual(0.1 + 0.2, total);",
      errors: one,
    },
    {
      name: 'a named strictEqual import',
      code: "import { strictEqual } from 'node:assert'; strictEqual(total, 0.3);",
      errors: one,
    },
    {
      name: 'a renamed named import',
      code: "import { deepStrictEqual as same } from 'node:assert'; same(total, 0.3);",
      errors: one,
    },
    {
      name: 'a required assert',
      code: "const assert = require('node:assert'); assert.strictEqual(total, 0.3);",
      errors: one,
    },
    {
      name: 'a destructured required method',
      code: "const { strictEqual } = require('assert'); strictEqual(total, 0.3);",
      errors: one,
    },
    {
      name: 'chai assert',
      code: "import { assert } from 'chai'; assert.strictEqual(total, 0.3);",
      errors: one,
    },
    {
      name: 'cypress wrap and should equal',
      code: "import 'cypress'; cy.wrap(price()).should('equal', 0.3);",
      errors: one,
    },
    {
      name: 'cypress wrap and should deep.equal an inexact expected',
      code: "cy.wrap(total).should('deep.equal', 1 / 3);",
      errors: one,
    },
    {
      name: 'cypress wrap of an inexact actual value',
      code: "cy.wrap(0.1 + 0.2).should('eq', total);",
      errors: one,
    },
    {
      name: 'a comparison inside an assertion is reported once, not twice',
      code: "import assert from 'assert'; assert.strictEqual(a === 0.3, true);",
      errors: one,
    },
    {
      name: 'a range pair with one operand spelled as a string subscript',
      code: 'if (a["b"]<=0.3&&a . b>=0.3) {}',
      errors: [{ messageId: 'floatEquality' }],
    },
    {
      name: 'a range pair with one operand spelled as a template subscript',
      code: 'if (a[`b`]<=0.3&&a.b>=0.3) {}',
      errors: [{ messageId: 'floatEquality' }],
    },
    {
      name: 'a range pair with a subscript under a dynamic index',
      code: 'if (a["b"][i]<=0.3&&a.b[i]>=0.3) {}',
      errors: [{ messageId: 'floatEquality' }],
    },
    {
      name: 'a computed matcher and a computed chain link are read like dotted ones',
      code: "expect(0.1 + 0.2)['not']['toBe'](0.3);",
      errors: one,
    },
    {
      name: 'a computed assert method',
      code: "import assert from 'node:assert'; assert['strictEqual'](total, 0.3);",
      errors: one,
    },
    {
      name: 'a computed cypress wrap and should',
      code: "cy['wrap'](total)['should']('equal', 0.3);",
      errors: one,
    },
    {
      name: 'a destructured import under a computed literal key',
      code: "const { ['strictEqual']: same } = require('assert'); same(total, 0.3);",
      errors: one,
    },
    {
      name: 'a template-literal matcher is read like a dotted one',
      code: 'expect(0.1 + 0.2)[`toBe`](0.3);',
      errors: one,
    },
    {
      name: 'a template-literal assert method',
      code: "import assert from 'node:assert'; assert[`strictEqual`](total, 0.3);",
      errors: one,
    },
    {
      name: 'a template-literal cypress should',
      code: "cy.wrap(total)[`should`]('equal', 0.3);",
      errors: one,
    },
    {
      name: 'a template-literal wrap',
      code: "cy[`wrap`](total).should('equal', 0.3);",
      errors: one,
    },
  ],
});
