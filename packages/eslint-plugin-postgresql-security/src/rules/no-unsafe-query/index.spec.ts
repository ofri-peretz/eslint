import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import * as parser from '@typescript-eslint/parser';
import { noUnsafeQuery } from './index';

/**
 * Every fixture imports a PostgreSQL client, because the rule now abstains in
 * files that use no PostgreSQL at all. Wrapping the arrays rather than editing
 * each fixture means one cannot be left behind — a fixture missing the import
 * would pass vacuously on the gate instead of exercising the detection it was
 * written for.
 */
const withPg = (code: string): string => `import { Pool } from 'pg';\n${code}`;
const pg = <T>(cases: T[]): T[] =>
  cases.map((c) =>
    typeof c === 'string'
      ? (withPg(c) as T)
      : ({ ...c, code: withPg((c as { code: string }).code) } as T),
  );

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

describe('no-unsafe-query', () => {
  describe('Valid - Parameterized Queries', () => {
    ruleTester.run('valid - safe queries', noUnsafeQuery, {
      valid: pg([
        // Ignored cases (coverage)
        'client.query()', // Empty args
        "client.other('SELECT ' + 1)", // Not query method
        // Standard parameterized query
        "client.query('SELECT * FROM users WHERE id = $1', [1])",
        // Simple string literal
        "client.query('SELECT * FROM users')",
        // Template literal without expressions
        'pool.query(`SELECT * FROM users`)',
        // Parameterized with template literal (safe if no expressions used for values)
        'client.query(`SELECT * FROM users WHERE id = $1`, [id])',
        // pg-format usage (assumed safe)
        "client.query(format('SELECT * FROM %I', table))",
        // Variable with safe init (no concat/template)
        `const query = 'SELECT * FROM users'; db.query(query);`,
      ]),
      invalid: [],
    });
  });

  describe('Invalid - Direct Concatenation/Interpolation', () => {
    ruleTester.run('invalid - direct', noUnsafeQuery, {
      valid: [],
      invalid: pg([
        {
          code: "client.query('SELECT * FROM users WHERE id = ' + id)",
          errors: [{ messageId: 'noUnsafeQuery' }],
        },
        {
          code: 'pool.query(`SELECT * FROM users WHERE id = ${id}`)',
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          code: "client.query('INSERT INTO users VALUES (' + val + ')')",
          errors: [{ messageId: 'noUnsafeQuery' }],
        },
      ]),
    });
  });

  describe('Invalid - Variable Taint Tracking', () => {
    ruleTester.run('invalid - tainted variables', noUnsafeQuery, {
      valid: [],
      invalid: pg([
        // vuln_sql_string_concat — concat assigned to variable, then passed to .query()
        {
          code: `
            const query = "SELECT * FROM users WHERE id = '" + userId + "'";
            db.query(query);
          `,
          errors: [{ messageId: 'noUnsafeQuery' }],
        },
        // vuln_sql_template_literal — template literal assigned to variable
        {
          code: `
            const query = \`SELECT * FROM users WHERE email = '\${email}'\`;
            db.query(query);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        // vuln_sql_dynamic_column — template literal for ORDER BY
        {
          code: `
            const query = \`SELECT * FROM users ORDER BY \${sortColumn}\`;
            db.query(query);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        // vuln_sql_conditional — += augmented assignment with template
        {
          code: `
            let query = "SELECT * FROM products WHERE 1=1";
            query += \` AND name = '\${name}'\`;
            db.query(query);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
      ]),
    });
  });
  describe('Constant sort direction', () => {
    ruleTester.run('constant-sort-direction', noUnsafeQuery, {
      valid: pg([
        {
          name: 'NodeBB: parameter whose every call site passes a literal direction',
          code: `
            module.rank = async (key) => getRank('ASC', [key]);
            module.revRank = async (key) => getRank('DESC', [key]);
            async function getRank(sort, keys) {
              return await module.pool.query({
                name: \`getRank\${sort}\`,
                text: \`SELECT z.value FROM z ORDER BY z.score \${sort}, z.value \${sort}\`,
                values: [keys],
              });
            }
          `,
        },
        {
          name: 'parameter whose call sites pass a conditional of literals',
          code: `
            function list(dir) {
              return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
            }
            list(reverse ? 'DESC' : 'ASC');
            list('ASC');
          `,
        },
        {
          name: 'parameter forwarded through a second function that is only called with literals',
          code: `
            function outer(d) { return inner(d); }
            function inner(dir) {
              return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
            }
            outer('ASC');
          `,
        },
        {
          name: 'NodeBB: const bound to a conditional of literals, used in a Cursor',
          code: `
            module.processSortedSet = async function (setKey, process, options) {
              const client = await module.pool.connect();
              const sort = options.reverse ? 'DESC' : 'ASC';
              const cursor = client.query(new Cursor(\`
SELECT z."value" FROM "legacy_zset" z WHERE z."_key" = $1::TEXT
 ORDER BY z."score" \${sort}, z."value" \${sort}\`, [setKey]));
            };
          `,
        },
        {
          name: 'NodeBB: inline conditional of literals in an object-form query text',
          code: `
            async function range(sort) {
              return await module.pool.query({
                name: 'x',
                text: \`
SELECT z."value" FROM "legacy_zset" z WHERE z."_key" = ANY($1::TEXT[])
 ORDER BY z."score" \${sort > 0 ? 'ASC' : 'DESC'}
 LIMIT $3::INTEGER\`,
                values: [key, start, limit],
              });
            }
          `,
        },
        {
          name: 'const bound to a conditional of two literals',
          code: `
            const dir = reverse ? 'DESC' : 'ASC';
            db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
          `,
        },
        {
          name: 'nested conditional of literals',
          code: `
            const dir = a ? 'ASC' : b ? 'DESC' : 'ASC';
            db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
          `,
        },
        {
          name: 'NodeBB: helper returns a local object whose where/suffix are constant fragments and $N placeholders',
          code: `
            module.sortedSetLexCount = async function (key, min, max) {
              const q = buildLexQuery(key, min, max);
              return await module.pool.query({
                name: \`sortedSetLexCount\${q.suffix}\`,
                text: \`SELECT COUNT(*) c FROM "legacy_zset" z WHERE \${q.where}\`,
                values: q.values,
              });
            };
            async function sortedSetLex(key, min, max, start, count) {
              const q = buildLexQuery(key, min, max);
              q.values.push(start);
              return await module.pool.query({
                name: \`sortedSetLex\${q.suffix}\`,
                text: \`SELECT z."value" v FROM "legacy_zset" z WHERE \${q.where} LIMIT $\${q.values.length}::INTEGER\`,
                values: q.values,
              });
            }
            function buildLexQuery(key, min, max) {
              const q = { suffix: '', where: \`o."_key" = $1::TEXT\`, values: [key] };
              if (min !== '-') {
                if (min.match(/^\\(/)) {
                  q.values.push(min.slice(1));
                  q.suffix += 'GT';
                  q.where += \` AND z."value" > $\${q.values.length}::TEXT COLLATE "C"\`;
                } else {
                  q.values.push(min);
                  q.suffix += 'GE';
                  q.where += ' AND z."value" >= $' + q.values.length + '::TEXT';
                }
              }
              return q;
            }
          `,
        },
        {
          name: 'helper bound to a const arrow function',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            const build = () => ({ where: 'a = $1' });
          `,
        },
        {
          name: 'helper appends a logical fallback and a placeholder index to its own text',
          code: `
            const q = build(n);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(n) {
              const q = { where: 'a = $1' };
              q.where = q.where + ' AND b = $' + (n ? 1 : 2) + (q.where || ' z');
              q.where += n ? q.where : ' y';
              return q;
            }
          `,
        },
        {
          name: 'helper counts its own values array in a placeholder',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              const q = { where: '', values: [] };
              q.values.push(1);
              q.where += 'a = $' + q.values.length;
              return q;
            }
          `,
        },
        {
          name: 'helper placeholder index is a number conversion',
          code: `
            const q = build(x);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(x) {
              return { where: \`a = $\${Math.floor(x)}\` };
            }
          `,
        },
        {
          name: 'helper returns an object literal directly, with a conditional of constants',
          code: `
            const q = clause(a);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function clause(a) {
              return { where: a ? 'x = $1' : 'y = $1' };
            }
          `,
        },
      ]),
      invalid: pg([
        {
          name: 'one call site passes request data to the direction parameter',
          code: `
            function list(dir) {
              return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
            }
            list('ASC');
            list(req.query.dir);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'exported function: callers outside the file are unknown',
          code: `
            export function list(dir) {
              return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
            }
            list('ASC');
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'function passed as a value: call sites cannot be enumerated',
          code: `
            function list(dir) {
              return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
            }
            list('ASC');
            handlers.push(list);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'function never called in this file',
          code: `
            function list(dir) {
              return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'parameter reassigned inside the function',
          code: `
            function list(dir) { dir = req.query.dir; return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`); }
            list('ASC');
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'parameter with a default is not tracked',
          code: `
            function list(dir = 'ASC') { return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`); }
            list('ASC');
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'spread call site hides the argument position',
          code: `
            function list(dir) { return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`); }
            list(...args);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'function expression binding is not tracked',
          code: `
            const list = function (dir) { return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`); };
            list('ASC');
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'export default function: callers are unknown',
          code: `
            export default function list(dir) { return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`); }
            list('ASC');
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'call site omits the argument',
          code: `
            function list(dir) {
              return db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
            }
            list();
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'conditional with an unresolved branch still reports',
          code: `
            const dir = reverse ? 'DESC' : req.query.dir;
            db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'inline conditional with a parameter branch still reports',
          code: `
            function f(x) {
              return db.query(\`SELECT * FROM z ORDER BY z.score \${x ? 'ASC' : x}\`);
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'conditional whose test is the only literal-free part still reports on a raw branch',
          code: `
            const dir = flag ? sortDir : 'ASC';
            db.query(\`SELECT * FROM z ORDER BY z.score \${dir}\`);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper appends a parameter to the where fragment',
          code: `
            const q = build(req.query.c);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(cond) {
              const q = { where: 'a = $1' };
              q.where += \` AND \${cond}\`;
              return q;
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper property is built from a non-constant in the literal',
          code: `
            const q = build(req.query.c);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(cond) {
              return { where: \`a = \${cond}\` };
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'exported helper: callers outside the file are unknown',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            export function build() {
              return { where: 'a = $1' };
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper with a return that is not an object literal',
          code: `
            const q = build(flag);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(flag) {
              if (flag) return other();
              return { where: 'a = $1' };
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'caller overwrites the property with request data',
          code: `
            const q = build();
            q.where = req.query.w;
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              return { where: 'a = $1' };
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'caller hands the result to another function that can change it',
          code: `
            const q = build();
            tweak(q);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              return { where: 'a = $1' };
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'caller writes through a computed key',
          code: `
            const q = build();
            q[field] = req.query.w;
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              return { where: 'a = $1' };
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper object spreads another object over the property',
          code: `
            const q = build(extra);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(extra) {
              return { where: 'a = $1', ...extra };
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'caller appends to the property',
          code: `
            const q = build();
            q.where += req.query.w;
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'caller subtracts from the property',
          code: `
            const q = build();
            q.where -= 1;
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'caller increments the property',
          code: `
            const q = build();
            q.where++;
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'caller deletes the property',
          code: `
            const q = build();
            delete q.where;
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper property assigned with an operator that is not a concatenation',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              const q = { where: 'a' };
              q.where *= 2;
              return q;
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper returns a parameter',
          code: `
            const q = build(x);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(x) { return x; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper returns an object bound to a call',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { const q = make(); return q; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper returns an object bound outside itself',
          code: `
            const q = build();
            const o = { where: 'a' };
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return o; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper object does not define the property',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { other: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper property is a getter',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { get where() { return req.query.w; } }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper with no return',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { log(); }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'async helper',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            async function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'generator helper',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function* build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'export default helper',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            export default function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'exported const arrow helper',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            export const build = () => ({ where: 'a' });
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'result bound to a call that is not a plain function name',
          code: `
            const q = db.build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'result of a call that is not a function in this file',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'result object is reassigned',
          code: `
            let q = build();
            q = other();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'result aliased',
          code: `
            const q = build();
            const r = q;
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'computed property read of the result',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q[col]}\`);
            function build() { return { where: 'a' }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper text uses a non-concatenation operator',
          code: `
            const q = build(a);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(a) { return { where: a == 1 } ; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper text reads another member of an object literal',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() { return { where: other.sql }; }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper text reads a different member of its own object',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              const q = { where: 'a', tail: x };
              q.where += q.tail;
              return q;
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper text uses the length of something that is not its own array',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              const q = { where: 'a', values: [] };
              q.where += '$' + other.values.length;
              return q;
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper text uses the length of its own non-array',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              const q = { where: 'a', values: x };
              q.where += '$' + q.values.length;
              return q;
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper text uses the length of a computed member',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              const q = { where: 'a', values: [] };
              q.where += '$' + q[i].length;
              return q;
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper text uses the length of an array another write replaces',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              const q = { where: 'a', values: [] };
              q.values = x;
              q.where += '$' + q.values.length;
              return q;
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'helper text uses the length of a call result',
          code: `
            const q = build();
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build() {
              const q = { where: 'a' };
              q.where += '$' + f().length;
              return q;
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
        {
          name: 'placeholder index is not a number',
          code: `
            const q = build(req.query.n);
            db.query(\`SELECT * FROM t WHERE \${q.where}\`);
            function build(n) {
              return { where: 'a = $' + n };
            }
          `,
          errors: [{ messageId: 'unsafeTemplateLiteral' }],
        },
      ]),
    });
  });
});
