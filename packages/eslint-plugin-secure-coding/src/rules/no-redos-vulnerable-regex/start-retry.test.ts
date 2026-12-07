/**
 * Quadratic cost from RETRYING THE START POSITION, with no nested quantifier.
 *
 * An unanchored pattern is tried at every offset. When one greedy run can end
 * in a failure, each offset inside the run repeats the whole run, so the cost
 * is quadratic in its length without any two quantifiers trading characters.
 * The NFA analyser looks only at ambiguity inside one attempt and clears all of
 * these.
 *
 * Every verdict below was TIMED in Node 24 (n = 40,000, a run followed by a
 * character that ends it):
 *
 *   /\/+$/                        618 ms   trailing slashes, `.replace(…, '')`
 *   /(.)\/+$/                     614 ms   same, with one captured character
 *   /[\s\S]*<(\/?[a-zA-Z][\w:-]*)/ 626 ms  greedy match-anything prefix, no `<tag`
 *
 * What stays silent is as important, because this rule has the noisiest record
 * in the ledger: a start anchor bounds the offsets, a run that can swallow the
 * rest of the input cannot fail after itself, and a prefix the run cannot start
 * from never retries inside it.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll, beforeAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { resetOracleForTests } from '../../utils/redos-oracle';
import { noRedosVulnerableRegex } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

// Force the optional oracle absent so the structural verdict is what is tested.
beforeAll(() => resetOracleForTests(true));
afterAll(() => resetOracleForTests());

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('start-position retry', noRedosVulnerableRegex, {
  valid: [
    {
      name: 'opt-in: the default stays quiet on a trailing-whitespace trim',
      code: "const f = (s) => s.replace(/\\s+$/, '');",
    },
    {
      name: 'opt-in: reportSecondDegreePolynomial false silences it too',
      code: "const f = (s) => s.replace(/\\s+$/, '');",
      options: [
        { reportStartRetry: true, reportSecondDegreePolynomial: false },
      ],
    },
    {
      name: 'an optional element after the run is not required',
      code: 'const r = /[\\s\\S]*a?/;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'a group after the run is not judged',
      code: 'const r = /[\\s\\S]*(a)/;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'a start anchor bounds the offsets',
      code: 'const r = /^\\/+$/;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'a leading anchor with a match-anything prefix is one attempt',
      code: 'const r = /^[\\s\\S]*<a/;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'a run that can take every character cannot fail after itself',
      code: 'const r = /[\\s\\S]+$/;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'm flag: a run that stops only at a line terminator always meets `$`',
      code: 'const r = /[^\\n]+$/m;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'a prefix the run cannot start from never retries inside the run',
      code: 'const r = /a\\/+$/;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'nothing required after the match-anything prefix, so it cannot fail',
      code: 'const r = /[\\s\\S]*/;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'a sticky pattern is tried at one offset only',
      code: 'const r = /[\\s\\S]*<a/y;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'a bounded run is capped by its bound',
      code: 'const r = /\\/{1,8}$/;',
      options: [{ reportStartRetry: true }],
    },
    {
      name: 'a run with no end anchor stops at the first match, nothing fails after it',
      code: 'const r = /\\/+/;',
      options: [{ reportStartRetry: true }],
    },
  ],
  invalid: [
    {
      name: 'trailing slashes (618 ms on 40k)',
      code: "const f = (p) => p.replace(/\\/+$/, '');",
      options: [{ reportStartRetry: true }],
      errors: [{ messageId: 'redosVulnerable' }],
    },
    {
      name: 'one captured character before the run (614 ms on 40k)',
      code: "const f = (p) => p.replace(/(.)\\/+$/, '$1');",
      options: [{ reportStartRetry: true }],
      errors: [{ messageId: 'redosVulnerable' }],
    },
    {
      name: 'trailing whitespace trim',
      code: "const f = (s) => s.replace(/\\s+$/, '');",
      options: [{ reportStartRetry: true }],
      errors: [{ messageId: 'redosVulnerable' }],
    },
    {
      name: 'greedy match-anything prefix before a required tag (626 ms on 40k)',
      code: 'const LAST_TAG = /[\\s\\S]*<(\\/?[a-zA-Z][\\w:-]*)/;',
      options: [{ reportStartRetry: true }],
      errors: [{ messageId: 'redosVulnerable' }],
    },
    {
      name: '[^] spells match-anything too',
      code: 'const r = /[^]*<a/;',
      options: [{ reportStartRetry: true }],
      errors: [{ messageId: 'redosVulnerable' }],
    },
  ],
});
