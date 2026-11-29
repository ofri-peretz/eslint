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
      ]),
    });
  });
});
