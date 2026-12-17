/**
 * The relative-module arm of the PostgreSQL gate, on real files.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import type { TSESTree } from '@interlace/eslint-devkit';
import { usesPostgres } from './index';

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'pg-gate-'));
afterAll(() => fs.rmSync(ROOT, { recursive: true, force: true }));

function project(name: string, entries: Record<string, string>): string {
  const dir = path.join(ROOT, name);
  for (const [file, text] of Object.entries(entries)) {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
  return dir;
}

function context(file: string, code: string) {
  const { ast, scopeManager } = parser.parseForESLint(code, {
    filePath: file,
    sourceType: 'module',
    range: true,
    loc: true,
  });
  return {
    physicalFilename: file,
    languageOptions: { parser },
    sourceCode: {
      ast: ast as TSESTree.Program,
      getText: () => code,
      getScope: () => scopeManager!.globalScope!,
    },
  } as unknown as Parameters<typeof usesPostgres>[0];
}

describe('usesPostgres — evidence one relative import away', () => {
  const app = project('app', {
    'db.ts': "import { Pool } from 'pg';\nexport const pool = new Pool();\n",
    'mongo.ts': "import mongoose from 'mongoose';\nexport default mongoose;\n",
    'bad.json': '{ broken',
    'h1.ts': "export * from './h2';\n",
    'h2.ts': "export * from './h3';\n",
    'h3.ts': "export * from './h4';\n",
    'h4.ts': "export * from './h5';\n",
    'h5.ts': "import { Pool } from 'pg';\nexport const pool = new Pool();\n",
    'loop-a.ts': "export * from './loop-b';\n",
    'loop-b.ts': "export * from './loop-a';\n",
  });
  const route = path.join(app, 'routes/r.ts');

  it('opens through a dynamic import() and an import-equals require', () => {
    expect(
      usesPostgres(context(route, "const db = await import('../db');")),
    ).toBe(true);
    expect(usesPostgres(context(route, "import db = require('../db');"))).toBe(
      true,
    );
    expect(usesPostgres(context(route, "const db = require('../db');"))).toBe(
      true,
    );
  });

  it('stays closed for non-literal loads, other drivers, unreadable files and long or circular chains', () => {
    expect(usesPostgres(context(route, 'const db = await import(name);'))).toBe(
      false,
    );
    expect(usesPostgres(context(route, "import db from '../mongo';"))).toBe(
      false,
    );
    expect(usesPostgres(context(route, "import cfg from '../bad.json';"))).toBe(
      false,
    );
    expect(usesPostgres(context(route, "import { pool } from '../h1';"))).toBe(
      false,
    );
    expect(
      usesPostgres(context(route, "import { pool } from '../loop-a';")),
    ).toBe(false);
    expect(usesPostgres(context(route, "import { pool } from '../h3';"))).toBe(
      true,
    );
  });

  it('answers a second rule from the per-file cache', () => {
    const shared = context(route, "import { pool } from '../db';");
    expect(usesPostgres(shared)).toBe(true);
    expect(usesPostgres(shared)).toBe(true);
    const closed = context(route, "import db from '../mongo';");
    expect(usesPostgres(closed)).toBe(false);
    expect(usesPostgres(closed)).toBe(false);
  });
});

describe('usesPostgres — cost', () => {
  it('parses a neighbour once, and never one whose text can hold no evidence and no re-export', () => {
    const dir = project('plain', {
      'util.ts': 'export const add = (a: number, b: number) => a + b;\n',
      'db.ts': "import { Pool } from 'pg';\nexport const pool = new Pool();\n",
    });
    const parsed: string[] = [];
    const counting = {
      parseForESLint: (code: string, options: { filePath: string }) => {
        parsed.push(path.basename(options.filePath));
        return parser.parseForESLint(code, options);
      },
    };
    const gate = (file: string, code: string) => {
      const ctx = context(path.join(dir, file), code);
      (ctx.languageOptions as { parser: unknown }).parser = counting;
      return usesPostgres(ctx);
    };
    expect(gate('a.ts', "import { add } from './util';")).toBe(false);
    expect(gate('b.ts', "import { pool } from './db';")).toBe(true);
    expect(gate('c.ts', "import { pool } from './db';")).toBe(true);
    expect(parsed).toEqual(['db.ts']);
  });

  it('stays closed when a neighbour cannot be read', () => {
    const dir = project('locked', {
      'db.ts': "import { Pool } from 'pg';\nexport const pool = new Pool();\n",
    });
    fs.chmodSync(path.join(dir, 'db.ts'), 0o000);
    try {
      expect(
        usesPostgres(
          context(path.join(dir, 'r.ts'), "import { pool } from './db';"),
        ),
      ).toBe(false);
    } finally {
      fs.chmodSync(path.join(dir, 'db.ts'), 0o644);
    }
  });
});

describe('usesPostgres — a dependency graph is not a re-export chain', () => {
  // @found ILB-Corpus-Truth off-SDK regression, 2026-10-19
  // activepieces: a TypeORM DataSource module imports ~100 entity modules, one
  // of which imports `pg`. Every repository file that imported the DataSource
  // "used PostgreSQL", and `repo.query('SELECT * …')` drew postgresql-security
  // findings on TypeORM code.
  const app = project('typeorm-app', {
    'database-connection.ts':
      "import { DataSource } from 'typeorm';\nimport { FlowEntity } from './flow-entity';\nexport const databaseConnection = () => new DataSource({ entities: [FlowEntity] });\n",
    'flow-entity.ts':
      "import { EntitySchema } from 'typeorm';\nimport { notify } from './pg-listener';\nexport const FlowEntity = new EntitySchema({ name: 'flow' });\n",
    'pg-listener.ts':
      "import { Client } from 'pg';\nexport const notify = new Client();\n",
    'barrel.ts': "export * from './pg-listener';\n",
  });
  const migration = path.join(app, 'migrations/m.ts');

  it('does not open on a module that only imports something reaching pg', () => {
    expect(
      usesPostgres(
        context(
          migration,
          "import { databaseConnection } from '../database-connection';\nawait databaseConnection().query('SELECT * FROM agent');",
        ),
      ),
    ).toBe(false);
  });

  it('still opens through a re-export of the client', () => {
    expect(
      usesPostgres(context(migration, "import { notify } from '../barrel';")),
    ).toBe(true);
  });

  it('takes no relative evidence in a file that imports another ORM itself', () => {
    // @found ILB-Corpus-Truth off-SDK regression, 2026-10-19
    // laudspeaker app.cron.service.ts: `queryRunner.release()` on a TypeORM
    // QueryRunner drew prevent-double-release because an imported service
    // owned a pg.Pool.
    expect(
      usesPostgres(
        context(
          migration,
          "import { DataSource } from 'typeorm';\nimport { notify } from '../barrel';\nawait queryRunner.release();",
        ),
      ),
    ).toBe(false);
    expect(
      usesPostgres(
        context(
          migration,
          "import { InjectRepository } from '@nestjs/typeorm';\nimport { notify } from '../barrel';",
        ),
      ),
    ).toBe(false);
  });
});
