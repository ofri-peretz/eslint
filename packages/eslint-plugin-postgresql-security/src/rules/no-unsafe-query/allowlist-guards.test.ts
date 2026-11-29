/**
 * no-unsafe-query — the guard recognisers (`if (!ALLOWED.includes(x)) <exit>`
 * and `const f = TABLE[k]; f.sql`) are narrow on purpose. Every look-alike
 * here differs from a recognised shape in exactly one way and must keep
 * reporting.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnsafeQuery } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const head = `import { Pool } from 'pg';\nconst pool = new Pool();\n`;
const order = (pre: string, guard: string): string =>
  `${head}${pre}\nexport function q(s, k) {\n${guard}\n  return pool.query(\`SELECT * FROM t ORDER BY \${s}\`);\n}`;
const sql = (pre: string, body: string, use: string): string =>
  `${head}${pre}\nexport function q(s, k, p) {\n${body}\n  return pool.query(\`SELECT * FROM t \${${use}}\`);\n}`;

const THROW = `throw new Error('bad');`;
const guards: [string, string, string][] = [
  ['element is not fixed', '', `if (!['a', k].includes(s)) ${THROW}`],
  ['element is a spread', '', `if (!['a', ...k].includes(s)) ${THROW}`],
  ['element is a hole', '', `if (!['a', , 'b'].includes(s)) ${THROW}`],
  ['has on an array', '', `if (!['a'].has(s)) ${THROW}`],
  ['indexOf on an array', '', `if (!['a'].indexOf(s)) ${THROW}`],
  [
    'indexOf on a const array',
    `const A = ['a'];`,
    `if (!A.indexOf(s)) ${THROW}`,
  ],
  [
    'includes on a Set',
    `const A = new Set(['a']);`,
    `if (!A.includes(s)) ${THROW}`,
  ],
  ['has on a const array', `const A = ['a'];`, `if (!A.has(s)) ${THROW}`],
  ['let list', `let A = ['a'];`, `if (!A.includes(s)) ${THROW}`],
  ['var list', `var A = ['a'];`, `if (!A.includes(s)) ${THROW}`],
  ['parameter list', '', `if (!k.includes(s)) ${THROW}`],
  ['imported list', `import { A } from './a';`, `if (!A.includes(s)) ${THROW}`],
  ['list from a call', `const A = load();`, `if (!A.includes(s)) ${THROW}`],
  ['a Map', `const A = new Map([['a', 1]]);`, `if (!A.has(s)) ${THROW}`],
  ['a Set of a call', `const A = new Set(load());`, `if (!A.has(s)) ${THROW}`],
  [
    'a Set with a call inside',
    `const A = new Set(['a', load()]);`,
    `if (!A.has(s)) ${THROW}`,
  ],
  [
    'a shadowed Set',
    `const Set = Map;\nconst A = new Set(['a']);`,
    `if (!A.has(s)) ${THROW}`,
  ],
  [
    'another constructor',
    `const A = new Foo(['a']);`,
    `if (!A.has(s)) ${THROW}`,
  ],
  [
    'list pushed to',
    `const A = ['a'];\nA.push(process.env.X);`,
    `if (!A.includes(s)) ${THROW}`,
  ],
  [
    'list element written',
    `const A = ['a'];\nA[0] = process.env.X;`,
    `if (!A.includes(s)) ${THROW}`,
  ],
  [
    'list handed away',
    `const A = ['a'];\nleak(A);`,
    `if (!A.includes(s)) ${THROW}`,
  ],
  [
    'list aliased',
    `const A = ['a'];\nconst B = A;`,
    `if (!A.includes(s)) ${THROW}`,
  ],
  ['negated with a minus', '', `if (-['a'].includes(s)) ${THROW}`],
  ['negated twice', '', `if (!!['a'].includes(s)) ${THROW}`],
  ['not a call', '', `if (!k) ${THROW}`],
  ['not a method call', '', `if (!allowed(s)) ${THROW}`],
  ['two arguments', '', `if (!['a'].includes(s, 1)) ${THROW}`],
  ['no argument', '', `if (!['a'].includes()) ${THROW}`],
  ['computed method', '', `if (!['a'][k](s)) ${THROW}`],
  ['subject is a member', '', `if (!['a'].includes(s.x)) ${THROW}`],
  ['subject is a literal', '', `if (!['a'].includes('a')) ${THROW}`],
  ['consequent only logs', '', `if (!['a'].includes(s)) log();`],
  ['consequent appends', '', `if (!['a'].includes(s)) s += 'a';`],
  [
    'consequent resets another variable',
    '',
    `if (!['a'].includes(s)) k = 'a';`,
  ],
  ['consequent resets to request text', '', `if (!['a'].includes(s)) s = k;`],
  ['consequent is an empty block', '', `if (!['a'].includes(s)) {}`],
  [
    'consequent resets then logs',
    '',
    `if (!['a'].includes(s)) { s = 'a'; log(); }`,
  ],
  [
    'consequent logs then resets',
    '',
    `if (!['a'].includes(s)) { log(); s = 'a'; }`,
  ],
  ['consequent declares', '', `if (!['a'].includes(s)) var z = 1;`],
  [
    'consequent only exits conditionally',
    '',
    `if (!['a'].includes(s)) { if (k) ${THROW} }`,
  ],
  ['consequent only logs in a block', '', `if (!['a'].includes(s)) { log(); }`],
];

describe('allowlist look-alikes', () => {
  ruleTester.run('guard shapes that must keep reporting', noUnsafeQuery, {
    valid: [
      {
        name: 'a write before the check, a block that logs then throws',
        code: order(
          '',
          `s = k;\n  if (!['a'].includes(s)) { log(); ${THROW} }`,
        ),
      },
      {
        name: 'the check and the use share a switch case',
        code: `${head}export function q(s, k) {
  switch (k) {
    case 'a':
      if (!['a'].includes(s)) throw new Error('bad');
      return pool.query(\`SELECT * FROM t ORDER BY \${s}\`);
    default:
      return null;
  }
}`,
      },
      {
        name: 'a const Set of fixed text',
        code: order(
          `const A = new Set(['a', 'b']);`,
          `if (!A.has(s)) ${THROW}`,
        ),
      },
    ],
    invalid: [
      ...guards.map(([name, pre, guard]) => ({
        name: `look-alike: ${name}`,
        code: order(pre, guard),
        errors: [{ messageId: 'unsafeTemplateLiteral' as const }],
      })),
      {
        name: 'the use sits in an arrow inside the guarded function',
        code: `${head}export function q(s) {\n  if (!['a'].includes(s)) ${THROW}\n  const run = () => pool.query(\`SELECT * FROM t ORDER BY \${s}\`);\n  return run();\n}`,
        errors: [{ messageId: 'unsafeTemplateLiteral' as const }],
      },
      {
        name: 'the use sits in a function expression inside the guarded function',
        code: `${head}export function q(s) {\n  if (!['a'].includes(s)) ${THROW}\n  const run = function () { return pool.query(\`SELECT * FROM t ORDER BY \${s}\`); };\n  return run();\n}`,
        errors: [{ messageId: 'unsafeTemplateLiteral' as const }],
      },
      {
        name: 'the use sits in a function declaration inside the guarded function',
        code: `${head}export function q(s) {\n  if (!['a'].includes(s)) ${THROW}\n  function run() { return pool.query(\`SELECT * FROM t ORDER BY \${s}\`); }\n  return run();\n}`,
        errors: [{ messageId: 'unsafeTemplateLiteral' as const }],
      },
    ],
  });
});

const T = `const T = { a: { sql: 'x = 1' }, b: { sql: 'y = 2' } };`;
const tables: [string, string, string, string][] = [
  ['entry assigned through', T, `const f = T[k];\n  f.sql = s;`, 'f.sql'],
  ['entry updated through', T, `const f = T[k];\n  f.sql++;`, 'f.sql'],
  ['entry deleted through', T, `const f = T[k];\n  delete f.sql;`, 'f.sql'],
  ['entry written deeply', T, `const f = T[k];\n  f.o.p = s;`, 'f.sql'],
  ['entry handed away', T, `const f = T[k];\n  leak(f);`, 'f.sql'],
  ['entry is a parameter', T, ``, 'p.sql'],
  ['entry assigned later', T, `let f;\n  f = T[k];`, 'f.sql'],
  [
    'table behind a member',
    `const cfg = { T: ${T.slice(10, -1)} };`,
    `const f = cfg.T[k];`,
    'f.sql',
  ],
  ['table is a let', `let T = { a: { sql: 'x' } };`, ``, 'T[k].sql'],
  ['table is a var', `var T = { a: { sql: 'x' } };`, ``, 'T[k].sql'],
  ['table is a parameter', '', ``, 'p[k].sql'],
  ['table is imported', `import { T } from './t';`, ``, 'T[k].sql'],
  ['table is an array', `const T = [{ sql: 'x' }];`, ``, 'T[k].sql'],
  ['table is empty', `const T = {};`, ``, 'T[k].sql'],
  [
    'table spreads',
    `const o = load();\nconst T = { ...o, a: { sql: 'x' } };`,
    ``,
    'T[k].sql',
  ],
  ['entry is text', `const T = { a: 'x', b: { sql: 'y' } };`, ``, 'T[k].sql'],
  [
    'entry value is a call',
    `const T = { a: { sql: load() } };`,
    ``,
    'T[k].sql',
  ],
  ['table written', `${T}\nT.c = { sql: process.env.X };`, ``, 'T[k].sql'],
  ['table entry written', `${T}\nT.a.sql = process.env.X;`, ``, 'T[k].sql'],
  ['table handed away', `${T}\nleak(T);`, ``, 'T[k].sql'],
];

describe('table-entry look-alikes', () => {
  ruleTester.run('table shapes that must keep reporting', noUnsafeQuery, {
    valid: [
      {
        name: 'the plain table entry',
        code: sql(T, `const f = T[k];`, 'f.sql'),
      },
      {
        name: 'the entry is read through typeof',
        code: sql(T, `const f = T[k];\n  const t = typeof f.sql;`, 'f.sql'),
      },
    ],
    invalid: [
      {
        name: 'look-alike: the checked list is a call result',
        code: sql('', `if (!load().includes(s)) ${THROW}\n  const f = s;`, 'f'),
        errors: [{ messageId: 'unsafeTemplateLiteral' as const }],
      },
      ...tables.map(([name, pre, body, use]) => ({
        name: `look-alike: ${name}`,
        code: sql(pre, body, use),
        errors: [{ messageId: 'unsafeTemplateLiteral' as const }],
      })),
    ],
  });
});
