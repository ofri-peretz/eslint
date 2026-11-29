/**
 * no-unsafe-query — three false-positive classes seen in real apps
 * (GHOST-osint-crm, collective-intelligence, metapi), each with the look-alikes
 * that must keep reporting:
 *
 *   1. a SQL fragment chosen by a conditional, `conds.length ? 'WHERE ' + … : ''`,
 *      built only of fixed text and bound placeholders;
 *   2. `ORDER BY ${sortBy}` after `if (!ALLOWED.includes(sortBy)) <exit>` in the
 *      same function;
 *   3. an entry picked from a const table of object literals, `filter.sql`.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnsafeQuery } from './index';

const withPg = (code: string): string =>
  `import { Pool } from 'pg';\nconst pool = new Pool();\n${code}`;
const pg = <T extends { code: string }>(cases: T[]): T[] =>
  cases.map((c) => ({ ...c, code: withPg(c.code) }));

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const tpl = [{ messageId: 'unsafeTemplateLiteral' as const }];

describe('a conditional SQL fragment', () => {
  ruleTester.run('conds.length ? WHERE … : empty', noUnsafeQuery, {
    valid: pg([
      {
        name: 'concatenated WHERE over a fixed-text condition list',
        code: `export function q(req) {
  const params = []; const conds = [];
  if (req.query.n) { params.push(req.query.n); conds.push(\`name = $\${params.length}\`); }
  const whereSql = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  return pool.query(\`SELECT * FROM t \${whereSql}\`, params);
}`,
      },
      {
        name: 'template WHERE and a bound LIMIT',
        code: `export function q(req) {
  const params = []; const conds = [];
  if (req.query.n) { params.push(req.query.n); conds.push(\`name = $\${params.length}\`); }
  const whereSql = conds.length ? \`WHERE \${conds.join(' AND ')}\` : '';
  return pool.query(\`SELECT * FROM t \${whereSql} LIMIT $\${params.length + 1}\`, [...params, 5]);
}`,
      },
      {
        name: 'a logical fallback to fixed text',
        code: `const base = 'WHERE 1 = 1';
export function q(extra) {
  const frag = base || (extra ? 'AND x = 1' : '');
  return pool.query(\`SELECT * FROM t \${frag}\`);
}`,
      },
    ]),
    invalid: pg([
      {
        name: 'a branch that interpolates request text',
        code: `export function q(req) {
  const whereSql = req.query.n ? \`WHERE name = '\${req.query.n}'\` : '';
  return pool.query(\`SELECT * FROM t \${whereSql}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the alternate branch is request text',
        code: `export function q(req) {
  const frag = req.query.on ? 'WHERE 1 = 1' : req.query.where;
  return pool.query(\`SELECT * FROM t \${frag}\`);
}`,
        errors: tpl,
      },
      {
        name: 'a logical fallback to request text',
        code: `export function q(req) {
  const frag = req.query.where || 'WHERE 1 = 1';
  return pool.query(\`SELECT * FROM t \${frag}\`);
}`,
        errors: tpl,
      },
      {
        name: 'a condition list handed to another function',
        code: `export function q(req, add) {
  const conds = [];
  add(conds);
  const whereSql = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  return pool.query(\`SELECT * FROM t \${whereSql}\`);
}`,
        errors: tpl,
      },
      {
        name: 'a condition pushed from request text',
        code: `export function q(req) {
  const conds = [];
  conds.push(req.query.where);
  const whereSql = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  return pool.query(\`SELECT * FROM t \${whereSql}\`);
}`,
        errors: tpl,
      },
    ]),
  });
});

describe('an allowlist check earlier in the same function', () => {
  ruleTester.run('if (!ALLOWED.includes(x)) <exit>', noUnsafeQuery, {
    valid: pg([
      {
        name: 'throw',
        code: `const ALLOWED = ['id', 'name'];
export function q(req) {
  const sortBy = req.query.sort;
  if (!ALLOWED.includes(sortBy)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
      },
      {
        name: 'return inside a block, destructured',
        code: `const ALLOWED = ['id', 'name'] as const;
export function q(req, res) {
  const { sort } = req.query;
  if (!ALLOWED.includes(sort)) { return res.status(400).end(); }
  return pool.query(\`SELECT * FROM t ORDER BY \${sort}\`);
}`,
      },
      {
        name: 'reassigned to a fixed value',
        code: `const ALLOWED = ['id', 'name'];
export function q(sortBy) {
  if (!ALLOWED.includes(sortBy)) { sortBy = 'id'; }
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
      },
      {
        name: 'an inline array',
        code: `export function q(sortBy) {
  if (!['id', 'name'].includes(sortBy)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
      },
      {
        name: 'a const Set',
        code: `const ALLOWED = new Set(['id', 'name']);
export function q(sortBy) {
  if (!ALLOWED.has(sortBy)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
      },
      {
        name: 'the check sits in an enclosing block of the use',
        code: `const ALLOWED = ['id', 'name'];
export function q(sortBy, rows) {
  if (!ALLOWED.includes(sortBy)) throw new Error('bad');
  for (const r of rows) {
    pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
  }
}`,
      },
    ]),
    invalid: pg([
      {
        name: 'the check is on a different variable',
        code: `const ALLOWED = ['id', 'name'];
export function q(req) {
  const sortBy = req.query.sort;
  const other = req.query.other;
  if (!ALLOWED.includes(other)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the consequent does not exit',
        code: `const ALLOWED = ['id', 'name'];
export function q(req) {
  const sortBy = req.query.sort;
  if (!ALLOWED.includes(sortBy)) console.warn('bad sort');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the consequent resets to request text',
        code: `const ALLOWED = ['id', 'name'];
export function q(req, sortBy) {
  if (!ALLOWED.includes(sortBy)) { sortBy = req.query.fallback; }
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the value is rewritten from input after the check',
        code: `const ALLOWED = ['id', 'name'];
export function q(req) {
  let sortBy = 'id';
  if (!ALLOWED.includes(sortBy)) throw new Error('bad');
  sortBy = req.query.sort;
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'a closure rewrites the value',
        code: `const ALLOWED = ['id', 'name'];
export function q(sortBy, set) {
  set((v) => { sortBy = v; });
  if (!ALLOWED.includes(sortBy)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the check has an else branch',
        code: `const ALLOWED = ['id', 'name'];
export function q(sortBy) {
  if (!ALLOWED.includes(sortBy)) throw new Error('bad'); else sortBy = sortBy;
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the check comes after the query',
        code: `const ALLOWED = ['id', 'name'];
export function q(sortBy) {
  const r = pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
  if (!ALLOWED.includes(sortBy)) throw new Error('bad');
  return r;
}`,
        errors: tpl,
      },
      {
        name: 'the check is in another function',
        code: `const ALLOWED = ['id', 'name'];
export function q(sortBy) {
  function check() { if (!ALLOWED.includes(sortBy)) throw new Error('bad'); }
  check();
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the allowlist is mutated',
        code: `const ALLOWED = ['id', 'name'];
export function q(req, sortBy) {
  ALLOWED.push(req.query.extra);
  if (!ALLOWED.includes(sortBy)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the allowlist holds request text',
        code: `export function q(req, sortBy) {
  const allowed = ['id', req.query.extra];
  if (!allowed.includes(sortBy)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'a let allowlist',
        code: `let ALLOWED = ['id', 'name'];
export function q(req, sortBy) {
  ALLOWED = req.query.allowed;
  if (!ALLOWED.includes(sortBy)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
      {
        name: 'a positive check does not guard the fall-through',
        code: `const ALLOWED = ['id', 'name'];
export function q(sortBy) {
  if (ALLOWED.includes(sortBy)) throw new Error('bad');
  return pool.query(\`SELECT * FROM t ORDER BY \${sortBy}\`);
}`,
        errors: tpl,
      },
    ]),
  });
});

describe('an entry picked from a const table of object literals', () => {
  ruleTester.run('filter.sql', noUnsafeQuery, {
    valid: pg([
      {
        name: 'a const alias of a computed lookup',
        code: `const FILTERS = { a: { sql: 'x = 1' }, b: { sql: 'y = 2' } };
export function q(key) {
  const filter = FILTERS[key];
  return pool.query(\`SELECT * FROM t WHERE \${filter.sql}\`);
}`,
      },
      {
        name: 'the lookup inline',
        code: `const FILTERS = { a: { sql: 'x = 1' }, b: { sql: 'y = 2' } };
export function q(key) {
  return pool.query(\`SELECT * FROM t WHERE \${FILTERS[key].sql}\`);
}`,
      },
    ]),
    invalid: pg([
      {
        name: 'one entry holds request text under the key',
        code: `const FILTERS = { a: { sql: 'x = 1' }, b: { sql: process.env.B } };
export function q(key) {
  const filter = FILTERS[key];
  return pool.query(\`SELECT * FROM t WHERE \${filter.sql}\`);
}`,
        errors: tpl,
      },
      {
        name: 'one entry lacks the key',
        code: `const FILTERS = { a: { sql: 'x = 1' }, b: { label: 'y' } };
export function q(key) {
  return pool.query(\`SELECT * FROM t WHERE \${FILTERS[key].sql}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the entry is written through the table',
        code: `const FILTERS = { a: { sql: 'x = 1' } };
export function q(req, key) {
  FILTERS.a.sql = req.query.sql;
  return pool.query(\`SELECT * FROM t WHERE \${FILTERS[key].sql}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the picked entry is written through its alias',
        code: `const FILTERS = { a: { sql: 'x = 1' } };
export function q(req, key) {
  const filter = FILTERS[key];
  filter.sql = req.query.sql;
  return pool.query(\`SELECT * FROM t WHERE \${filter.sql}\`);
}`,
        errors: tpl,
      },
      {
        name: 'the table is a let',
        code: `let FILTERS = { a: { sql: 'x = 1' } };
export function q(req, key) {
  FILTERS = req.body;
  return pool.query(\`SELECT * FROM t WHERE \${FILTERS[key].sql}\`);
}`,
        errors: tpl,
      },
      {
        name: 'a table that is not in this file',
        code: `import { FILTERS } from './filters';
export function q(key) {
  return pool.query(\`SELECT * FROM t WHERE \${FILTERS[key].sql}\`);
}`,
        errors: tpl,
      },
    ]),
  });
});

describe('a module-level fragment with no interpolation', () => {
  ruleTester.run('const universeSql = `…`', noUnsafeQuery, {
    valid: pg([
      {
        name: 'a template literal without holes',
        code: `const universeSql = \`SELECT id FROM t\`;
export function q() {
  return pool.query(\`SELECT * FROM t WHERE \${universeSql}\`);
}`,
      },
    ]),
    invalid: pg([
      {
        name: 'a let fragment rewritten from input',
        code: `let universeSql = \`SELECT id FROM t\`;
export function q(req) {
  universeSql = req.query.sql;
  return pool.query(\`SELECT * FROM t WHERE \${universeSql}\`);
}`,
        errors: tpl,
      },
      {
        name: 'a template fragment that interpolates request text',
        code: `export function q(req) {
  const universeSql = \`SELECT \${req.query.col} FROM t\`;
  return pool.query(\`SELECT * FROM t WHERE \${universeSql}\`);
}`,
        errors: tpl,
      },
    ]),
  });
});
