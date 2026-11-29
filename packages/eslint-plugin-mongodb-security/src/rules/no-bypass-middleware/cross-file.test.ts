/**
 * no-bypass-middleware reads the schema module the receiver's model comes from.
 *
 * Real files in a temp project, because the question is a module graph: the
 * service never registers a hook, the schema module does or does not. Shapes are
 * the reduced forms of the HeyForm (NestJS, `@model` alias barrel, 58 findings,
 * no hooks anywhere) and Checkmate (one `pre('findOneAndDelete')`, 98 findings)
 * scans.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { Linter } from 'eslint';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { noBypassMiddleware } from './index';
import {
  hooksReachableFrom,
  modelOrigin,
  resolveSpecifier,
  scanModule,
} from '../../utils/schema-hooks';

const roots: string[] = [];
afterAll(() => {
  for (const dir of roots) fs.rmSync(dir, { recursive: true, force: true });
});

function project(files: Record<string, string>): string {
  const dir = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), 'mongo-hooks-')),
  );
  roots.push(dir);
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  }
  return dir;
}

function lint(dir: string, file: string): number {
  const linter = new Linter({ configType: 'flat', cwd: dir });
  const messages = linter.verify(
    fs.readFileSync(path.join(dir, file), 'utf8'),
    [
      {
        files: ['**/*.ts'],
        languageOptions: { parser, sourceType: 'module' },
        plugins: { m: { rules: { r: noBypassMiddleware } } },
        rules: { 'm/r': 'error' },
      },
    ],
    { filename: path.join(dir, file) },
  );
  return messages.filter((m) => m.ruleId === 'm/r').length;
}

const NEST_SERVICE = (importFrom: string, model = 'FormModel'): string => `
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ${model} } from '${importFrom}';
export class FormService {
  constructor(@InjectModel(${model}.name) private readonly formModel: Model<${model}>) {}
  async rename(id: string) {
    return this.formModel.updateOne({ _id: id }, { name: 'x' });
  }
}
`;

const NEST_SERVICE_BY_TYPE = `
import { Model } from 'mongoose';
import { FormModel } from './form.model';
export class FormService {
  private readonly formModel: Model<FormModel>;
  async rename(id: string) {
    return this.formModel.updateOne({ _id: id }, { name: 'x' });
  }
}
`;

const SCHEMA = (hooks = ''): string => `
import { Schema } from 'mongoose';
export class FormModel { name!: string }
export const FormSchema = new Schema({ name: String });
${hooks}
`;

describe('no-bypass-middleware reads the model schema module', () => {
  it('stays silent when the imported schema registers no hook (HeyForm)', () => {
    const dir = project({
      'tsconfig.json': JSON.stringify({
        compilerOptions: { baseUrl: '.', paths: { '@model': ['src/model'] } },
      }),
      'src/model/index.ts': `export * from './form.model';`,
      'src/model/form.model.ts': SCHEMA(),
      'src/service.ts': NEST_SERVICE('@model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(0);
  });

  it('reads the model type argument when no @InjectModel names it', () => {
    const dir = project({
      'src/form.model.ts': SCHEMA(),
      'src/service.ts': NEST_SERVICE_BY_TYPE,
    });
    expect(lint(dir, 'src/service.ts')).toBe(0);
  });

  it('reports when the schema registers a hook the call skips', () => {
    const dir = project({
      'src/form.model.ts': SCHEMA(
        `FormSchema.pre('save', function () { /* hash */ });`,
      ),
      'src/service.ts': NEST_SERVICE('./form.model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(1);
  });

  it('reads the module graph once for several calls on one model', () => {
    const dir = project({
      'src/form.model.ts': SCHEMA(),
      'src/service.ts': NEST_SERVICE('./form.model').replace(
        "return this.formModel.updateOne({ _id: id }, { name: 'x' });",
        'await this.formModel.updateOne({ _id: id }, {}); return this.formModel.updateMany({}, {});',
      ),
    });
    expect(lint(dir, 'src/service.ts')).toBe(0);
  });

  it('is silent when the only hook is the one the call itself runs (Checkmate)', () => {
    const dir = project({
      'src/form.model.ts': SCHEMA(
        `FormSchema.pre('updateOne', function () { /* audit */ });`,
      ),
      'src/service.ts': NEST_SERVICE('./form.model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(0);
  });

  it('reports a method that does not run the registered hook', () => {
    const dir = project({
      'src/form.model.ts': SCHEMA(
        `FormSchema.pre('findOneAndDelete', function () { /* cascade */ });`,
      ),
      'src/service.ts': NEST_SERVICE('./form.model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(1);
  });

  it('ignores a read hook: an update never ran it', () => {
    const dir = project({
      'src/form.model.ts': SCHEMA(
        `FormSchema.pre('find', function () { /* soft delete */ });`,
      ),
      'src/service.ts': NEST_SERVICE('./form.model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(0);
  });

  it('reports on a plugin, which installs hooks of its own', () => {
    const dir = project({
      'src/form.model.ts': SCHEMA(`FormSchema.plugin(auditTrail);`),
      'src/service.ts': NEST_SERVICE('./form.model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(1);
  });

  it('reports a hook whose event cannot be read', () => {
    const dir = project({
      'src/form.model.ts': SCHEMA(
        `FormSchema.pre(EVENT, function () { /* ? */ });`,
      ),
      'src/service.ts': NEST_SERVICE('./form.model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(1);
  });

  it('follows the schema module into what it imports', () => {
    const dir = project({
      'src/hooks.ts': `export const install = (s: any) => s.pre(['save', 'validate'], () => {});`,
      'src/form.model.ts': SCHEMA().replace(
        `import { Schema }`,
        `import './hooks';\nimport { Schema }`,
      ),
      'src/service.ts': NEST_SERVICE('./form.model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(1);
  });

  it('reports when the model cannot be traced to a module', () => {
    const dir = project({
      'src/service.ts': `
        import 'mongoose';
        export const go = (userModel: any) => userModel.updateOne({}, {});`,
    });
    expect(lint(dir, 'src/service.ts')).toBe(1);
  });

  it('reports when the imported module does not resolve', () => {
    const dir = project({ 'src/service.ts': NEST_SERVICE('./missing') });
    expect(lint(dir, 'src/service.ts')).toBe(1);
  });

  it('reports when a relative import inside the schema graph is missing', () => {
    const dir = project({
      'src/form.model.ts': `import './gone';\n${SCHEMA()}`,
      'src/service.ts': NEST_SERVICE('./form.model'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(1);
  });

  it('resolves an aliased NodeNext .js specifier (Checkmate)', () => {
    const dir = project({
      'tsconfig.json': JSON.stringify({
        compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] } },
      }),
      'src/form.model.ts': SCHEMA(),
      'src/service.ts': NEST_SERVICE('@/form.model.js'),
    });
    expect(lint(dir, 'src/service.ts')).toBe(0);
    expect(
      resolveSpecifier('@/form.model.js', path.join(dir, 'src/service.ts')),
    ).toBe(path.join(dir, 'src/form.model.ts'));
    expect(
      resolveSpecifier('@/nothing', path.join(dir, 'src/service.ts')),
    ).toBe(null);
  });

  it('judges a model built in this file from its own schema', () => {
    const silent = project({
      'src/a.ts': `
        import mongoose, { Schema } from 'mongoose';
        const schema = new Schema({ n: String });
        const User = mongoose.model('User', schema);
        export const go = () => User.updateOne({}, {});`,
    });
    expect(lint(silent, 'src/a.ts')).toBe(0);
    const hooked = project({
      'src/a.ts': `
        import mongoose from 'mongoose';
        const schema = new mongoose.Schema({ n: String });
        schema.pre('save', () => {});
        const User = mongoose.model('User', schema);
        export const go = () => User.updateOne({}, {});`,
    });
    expect(lint(hooked, 'src/a.ts')).toBe(1);
  });
});

describe('schema-hooks utilities', () => {
  const parse = (code: string) =>
    parser.parse(code, {
      range: true,
      loc: true,
      sourceType: 'module',
    }) as never;

  it('scanModule: events from strings, arrays and regexes; routers are not hooks', () => {
    const scan = scanModule(
      parse(`
        s.pre('save', f); s.post(['updateOne', 'deleteOne'], f); s.pre(/^findOneAnd/, f);
        s.pre('nonsense', f);
        router.post('/users', handler); got.post(url, { json: 1 }); app.post(path, async () => {});
        s.pre('save');
        s.pre(7, f); s.pre(['save', x], function () {}); s.pre([, 'save'], function () {});
        foo(); f()(); let late; const [first] = require('./arr');
        @pre('validate', f) class X {}
        const a = require('./a'); require(name); import('./b'); import(name);
        export * from './c'; export { z } from './d'; export const q = 1;
      `),
    );
    expect([...scan.events].sort()).toEqual(
      [
        'deleteOne',
        'findOneAndDelete',
        'findOneAndReplace',
        'findOneAndUpdate',
        'save',
        'updateOne',
        'validate',
      ].sort(),
    );
    expect(scan.opaque).toBe(true);
    expect([...scan.specifiers].sort()).toEqual([
      './a',
      './arr',
      './b',
      './c',
      './d',
    ]);
  });

  it('scanModule: a plain router file is neither hooked nor opaque', () => {
    const scan = scanModule(parse(`router.post('/x', h); a.b.c();`));
    expect(scan.events.size).toBe(0);
    expect(scan.opaque).toBe(false);
  });

  it('hooksReachableFrom: unreadable start file, parse failure and the module cap answer null', () => {
    const dir = project({
      'broken.ts': 'const = ;',
      'ok.ts': `import 'node:fs'; import 'mongoose'; import './types.d'; import './data.json'; import './ok';`,
      'types.d.ts': 'export {};',
      'data.json': '{}',
    });
    expect(hooksReachableFrom(path.join(dir, 'nope.ts'), parser)).toBeNull();
    expect(hooksReachableFrom(path.join(dir, 'broken.ts'), parser)).toBeNull();
    expect(hooksReachableFrom(path.join(dir, 'ok.ts'), parser)).toEqual({
      events: new Set(),
      opaque: false,
    });
    const chain = project({
      'm0.ts': "import './m1';",
      'm1.ts': "import './m2';",
      'm2.ts': 'export {};',
    });
    expect(hooksReachableFrom(path.join(chain, 'm0.ts'), parser, 2)).toBeNull();
    expect(
      hooksReachableFrom(path.join(chain, 'm0.ts'), parser, 3)?.opaque,
    ).toBe(false);
  });

  it('hooksReachableFrom: parses with the fallback parser when none is configured', () => {
    const dir = project({ 'a.ts': `s.pre('save', f);` });
    expect(
      hooksReachableFrom(path.join(dir, 'a.ts'), undefined)?.events,
    ).toEqual(new Set(['save']));
    expect(
      hooksReachableFrom(path.join(project({ 'b.ts': 'export {};' }), 'b.ts'), {
        parse: () => null,
      }),
    ).toEqual({ events: new Set(), opaque: false });
    expect(hooksReachableFrom(path.join(dir, 'a.ts'), {})?.events).toEqual(
      new Set(['save']),
    );
  });

  it('hooksReachableFrom: no usable parser anywhere answers null, not a throw', () => {
    const dir = project({ 'a.ts': 'export {};' });
    const spy = vi.spyOn(process, 'cwd').mockReturnValue(dir);
    try {
      expect(hooksReachableFrom(path.join(dir, 'a.ts'), {})).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });

  it('modelOrigin: forms the rule traces and the ones it does not', () => {
    const origin = (code: string, call: string) => {
      const program = parse(code);
      const calls: any[] = [];
      const visit = (n: any, parent: any): void => {
        if (!n || typeof n.type !== 'string') return;
        n.parent = parent;
        if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression')
          calls.push(n);
        for (const k of Object.keys(n)) {
          if (k === 'parent') continue;
          const v = n[k];
          if (Array.isArray(v)) v.forEach((c) => visit(c, n));
          else if (v && typeof v === 'object') visit(v, n);
        }
      };
      visit(program, undefined);
      let found: unknown = null;
      for (const n of calls) {
        if (code.slice(n.range[0], n.range[1]).startsWith(call))
          found = modelOrigin(n.callee.object, program);
      }
      return found;
    };
    const mod = (specifier: string) => ({ kind: 'module', specifier });
    expect(origin(`import U from './u'; U.updateOne()`, 'U.')).toEqual(
      mod('./u'),
    );
    expect(
      origin(`import type { U } from './u'; U.updateOne()`, 'U.'),
    ).toBeNull();
    expect(origin(`const U = require('./u'); U.updateOne()`, 'U.')).toEqual(
      mod('./u'),
    );
    expect(origin(`const { U } = require('./u'); U.updateOne()`, 'U.')).toEqual(
      mod('./u'),
    );
    expect(
      origin(`const { V: U } = require('./u'); U.updateOne()`, 'U.'),
    ).toEqual(mod('./u'));
    expect(
      origin(`const { W } = require('./u'); U.updateOne()`, 'U.'),
    ).toBeNull();
    expect(
      origin(
        `const X = require('./x'); const { V } = other; V.updateOne()`,
        'V.',
      ),
    ).toBeNull();
    expect(
      origin(`const U = await import('./u'); U.updateOne()`, 'U.'),
    ).toEqual(mod('./u'));
    expect(
      origin(`const U = (await require('./u')) as any; U.updateOne()`, 'U.'),
    ).toEqual(mod('./u'));
    expect(
      origin(`const [U] = require('./u'); U.updateOne()`, 'U.'),
    ).toBeNull();
    expect(origin(`let late; const U = other; U.updateOne()`, 'U.')).toBeNull();
    expect(origin(`const U = other; U.updateOne()`, 'U.')).toBeNull();
    expect(origin(`U.updateOne()`, 'U.')).toBeNull();
    expect(origin(`U!.updateOne()`, 'U!')).toBeNull();
    expect(origin(`a.b.updateOne()`, 'a.')).toBeNull();
    expect(origin(`this.m.updateOne()`, 'this.')).toBeNull();
    expect(origin(`this['m'].updateOne()`, 'this[')).toBeNull();
    expect(
      origin(
        `import { A } from './a'; class S { m: Model<A>; go() { this.m.updateOne(); } }`,
        'this.m',
      ),
    ).toEqual(mod('./a'));
    expect(
      origin(
        `import { A } from './a'; class S { @InjectModel(A) m: any; go() { this.m.updateOne(); } }`,
        'this.m',
      ),
    ).toEqual(mod('./a'));
    expect(
      origin(
        `import { A } from './a'; class S { constructor(@InjectModel('A') private m: Model<A>) {} go() { this.m.updateOne(); } }`,
        'this.m',
      ),
    ).toEqual(mod('./a'));
    expect(
      origin(
        `import { A } from './a'; class S { constructor(@Other(A.name) private m: Model<A>, @Inject(x) private n: any) {} go() { this.m.updateOne(); } }`,
        'this.m',
      ),
    ).toEqual(mod('./a'));
    expect(
      origin(
        `class S { constructor(private m: Model<A>) {} go() { this.m.updateOne(); } }`,
        'this.m',
      ),
    ).toBeNull();
    expect(
      origin(
        `import { A } from './a'; class S { m: Model<A.B>; n: Foo; p: Model<string[]>; q; constructor(a, public r: Model<A>) {} go() { this.m.updateOne(); this.n.updateOne(); this.zz.updateOne(); } }`,
        'this.m',
      ),
    ).toBeNull();
    expect(
      origin(`class S { n: Foo; go() { this.n.updateOne(); } }`, 'this.n'),
    ).toBeNull();
    expect(
      origin(
        `import { A } from './a'; class S { 'lit' = 1; [k] = 2; other = 3; @InjectModel() m: Model<A>; go() { this.m.updateOne(); } }`,
        'this.m',
      ),
    ).toEqual(mod('./a'));
    expect(
      origin(
        `class S { constructor(a, private p = 1) {} go() { this.zz.updateOne(); } }`,
        'this.zz',
      ),
    ).toBeNull();
    expect(
      origin(`class S { m; go() { this.m.updateOne(); } }`, 'this.m'),
    ).toBeNull();
    expect(
      origin(`class S { m: any; go() { this.m.updateOne(); } }`, 'this.m'),
    ).toBeNull();
    expect(
      origin(
        `const u = new (x())(); const M = mongoose.model('M', u); M.updateOne()`,
        'M.',
      ),
    ).toBeNull();
    expect(
      origin(`class S { go() { this.zz.updateOne(); } }`, 'this.zz'),
    ).toBeNull();
    expect(origin(`function f() { this.m.updateOne(); }`, 'this.m')).toBeNull();
    expect(
      origin(
        `import mongoose, { Schema } from 'mongoose'; const s = new Schema({}); const M = mongoose.model('M', s); M.updateOne()`,
        'M.',
      ),
    ).toEqual({ kind: 'file' });
    expect(
      origin(
        `const s = makeSchema(); const M = mongoose.model('M', s); M.updateOne()`,
        'M.',
      ),
    ).toBeNull();
    expect(
      origin(
        `const s = new Foo(); const t = new a.b(); const u = new (x())(); const M = mongoose.model('M', s); M.updateOne()`,
        'M.',
      ),
    ).toBeNull();
    expect(
      origin(
        `const s = 1; const M = mongoose.model('M', s); const N = mongoose.model('N'); N.updateOne()`,
        'N.',
      ),
    ).toBeNull();
  });
});
