/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Where a template came from: request text held in a variable is reported, and a
 * file read from a path fixed in the code is the project's own.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noTemplateInjection } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const errors = [{ messageId: 'templateInjection' as const }];
const handler = (body: string): string =>
  `async function f(req, res) { ${body} }`;
const FS = "import fs from 'node:fs'; ";
const FSP = "import { readFile } from 'node:fs/promises'; ";
const PATH = "import path from 'node:path'; ";
const URLS = "import { fileURLToPath } from 'node:url'; ";

ruleTester.run('request text in a variable', noTemplateInjection, {
  valid: [
    {
      name: "a function's own parameter",
      code: 'function f(source) { return Handlebars.compile(source); }',
    },
    {
      name: 'a const copied from a parameter',
      code: 'function f(source) { const s = source; return Handlebars.compile(s); }',
    },
    {
      name: 'a constant template',
      code: "const t = 'Hi {{n}}'; Handlebars.compile(t);",
    },
    {
      name: 'a constant template whose name says user',
      code: "const userCard = '<p>{{name}}</p>'; Handlebars.compile(userCard);",
    },
    {
      name: 'a binding that leads back to itself',
      code: 'const a = b; const b = a; Handlebars.compile(a);',
    },
    {
      name: 'a reassigned variable is not followed',
      code: handler("let t = req.body.t; t = 'Hi'; Handlebars.compile(t);"),
    },
    {
      name: 'a variable declared twice is not followed',
      code: handler("var t = req.body.t; var t = 'Hi'; Handlebars.compile(t);"),
    },
    {
      name: 'a stored template looked up by a request id',
      code: handler(
        'const t = await loadTemplate(req.params.id); Handlebars.compile(t);',
      ),
    },
    {
      name: 'a stored template looked up by a request id held in a const',
      code: handler(
        'const { id } = req.params; Handlebars.compile(await loadTemplate(id));',
      ),
    },
    {
      name: 'a property of a looked-up record',
      code: handler(
        'const { t } = await loadTemplate(req.params.id); Handlebars.compile(t);',
      ),
    },
    {
      name: 'a fixed view chosen by a request key',
      code: handler(
        "const VIEWS = { home: 'home.ejs' }; const view = VIEWS[req.params.page]; ejs.renderFile(view);",
      ),
    },
    {
      name: 'a loader returned by another call',
      code: "Handlebars.compile(loaderFor('views')('home'));",
    },
    {
      name: 'a loop variable',
      code: handler('for (const t of templates) Handlebars.compile(t);'),
    },
    {
      name: 'a build helper that reads the file it is given into a const',
      code: `${FS}function f(file) { const s = fs.readFileSync(file, 'utf8'); return Handlebars.compile(s); }`,
    },
    {
      name: 'the text of a page element held in a const',
      code: "const s = $('#tpl').text(); Handlebars.compile(s);",
    },
  ],
  invalid: [
    {
      name: 'destructured from the request body',
      code: handler('const { t } = req.body; ejs.render(t);'),
      errors,
    },
    {
      name: 'a const built by concatenation',
      code: handler("const s = 'Hi ' + req.query.n; Handlebars.compile(s);"),
      errors,
    },
    {
      name: 'a const read straight from the request',
      code: handler('const s = req.query.n; Handlebars.compile(`Hi ${s}`);'),
      errors,
    },
    {
      name: 'renamed, defaulted and cast while destructuring',
      code: handler(
        "const { t: view = 'Hi' } = req.body as Input; ejs.render(view);",
      ),
      errors,
    },
    {
      name: 'destructured two levels down',
      code: handler('const { body: { t } } = req; ejs.render(t);'),
      errors,
    },
    {
      name: 'a property of a destructured body',
      code: handler('const { body } = req; ejs.render(body.t);'),
      errors,
    },
    {
      name: 'the rest of a destructured body',
      code: handler('const { id, ...rest } = req.body; ejs.render(rest.t);'),
      errors,
    },
    {
      name: 'through two consts',
      code: handler('const b = req.body; const t = b.t; ejs.render(t);'),
      errors,
    },
    {
      name: 'a file whose path the request names, held in a const',
      code: `${FS}${handler("const s = fs.readFileSync(req.query.f, 'utf8'); Handlebars.compile(s);")}`,
      errors,
    },
    {
      name: 'a response body held in a const',
      code: handler('const s = await response.text(); Handlebars.compile(s);'),
      errors,
    },
    {
      name: 'request text in a template literal',
      code: handler('Handlebars.compile(`Hi ${req.query.n}`);'),
      errors,
    },
    {
      name: 'a response body',
      code: handler('Handlebars.compile(await response.text());'),
      errors,
    },
  ],
});

ruleTester.run("the project's own files", noTemplateInjection, {
  valid: [
    {
      name: 'readFileSync of a literal path',
      code: `${FS}Handlebars.compile(fs.readFileSync('views/a.hbs', 'utf8'));`,
    },
    {
      name: 'readFile from node:fs/promises',
      code: `${FSP}Handlebars.compile(await readFile('views/a.hbs', 'utf8'));`,
    },
    {
      name: 'fs.promises.readFile',
      code: `${FS}Handlebars.compile(await fs.promises.readFile('views/a.hbs', 'utf8'));`,
    },
    {
      name: 'a path joined to import.meta.dirname',
      code: `${FS}${PATH}Handlebars.compile(fs.readFileSync(path.join(import.meta.dirname, 'a.hbs'), 'utf8'));`,
    },
    {
      name: 'a URL next to the module',
      code: `${FS}Handlebars.compile(fs.readFileSync(new URL('./a.hbs', import.meta.url), 'utf8'));`,
    },
    {
      name: 'the ESM __dirname idiom',
      code: `${FS}${PATH}${URLS}const here = path.dirname(fileURLToPath(import.meta.url)); const file = path.join(here, 'a.hbs'); Handlebars.compile(fs.readFileSync(file, 'utf8'));`,
    },
    {
      name: 'a fixed file held in a const whose name says client',
      code: `${FSP}const clientCard = await readFile('views/client.hbs', 'utf8'); Handlebars.compile(clientCard);`,
    },
  ],
  invalid: [
    {
      name: 'a path the request names',
      code: `${FS}${handler("Handlebars.compile(fs.readFileSync(req.query.f, 'utf8'));")}`,
      errors,
    },
    {
      name: 'a request value joined to a fixed folder',
      code: `${FS}${PATH}${handler("Handlebars.compile(fs.readFileSync(path.join(import.meta.dirname, req.query.f), 'utf8'));")}`,
      errors,
    },
    {
      name: 'a request value resolved against the module URL',
      code: `${FS}${handler('Handlebars.compile(fs.readFileSync(new URL(req.query.f, import.meta.url)));')}`,
      errors,
    },
    {
      name: 'a URL class the file declares itself',
      code: `${FS}class URL {} Handlebars.compile(fs.readFileSync(new URL('./a.hbs')));`,
      errors,
    },
    {
      name: 'a fixed path joined by an unknown function',
      code: `${FS}Handlebars.compile(fs.readFileSync(locate('a.hbs')));`,
      errors,
    },
    {
      name: 'a path spread from a list',
      code: `${FS}${PATH}Handlebars.compile(fs.readFileSync(path.join(...parts)));`,
      errors,
    },
    {
      name: 'a path that leads back to itself',
      code: `${FS}${PATH}const a = path.join(b); const b = path.join(a); Handlebars.compile(fs.readFileSync(a));`,
      errors,
    },
    {
      name: 'a reader that is not node:fs',
      code: "Handlebars.compile(sftp.readFile('views/a.hbs'));",
      errors,
    },
    {
      name: 'a read with no path',
      code: `${FS}Handlebars.compile(fs.readFileSync());`,
      errors,
    },
  ],
});
