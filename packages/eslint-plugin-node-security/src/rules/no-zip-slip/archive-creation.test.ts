/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * Creating an archive is not zip slip.
 *
 * Zip slip is an extraction bug: an entry name from an archive is joined onto a
 * destination and then WRITTEN. Code that builds an archive joins a name onto a
 * directory it READS from, and hands the result to a fresh archive. Seen in the
 * WikiDocs repo.
 *
 * Every case is judged by data flow, never by a variable or method name: the
 * joined path reaches a filesystem read, or a method of an archive handle that
 * was constructed empty (`new Lib()`, `lib('zip', { ...options })`) and so
 * holds nothing an attacker wrote. The lookalikes below still report.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import * as parser from '@typescript-eslint/parser';
import { noZipSlip } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
  },
});

describe('no-zip-slip — creating an archive', () => {
  ruleTester.run('archive-creation', noZipSlip, {
    valid: [
      {
        // @found WikiDocs
        name: 'FP: an archiver stream is written entries by path from a directory listing',
        code: `
          const archiver = require('archiver');
          const path = require('path');
          const fs = require('fs');
          function build(dir, files, out) {
            const archive = archiver('zip', { zlib: { level: 9 } });
            archive.pipe(fs.createWriteStream(out));
            for (const f of files) {
              archive.file(path.join(dir, f.name), { name: f.name });
            }
            return archive.finalize();
          }
        `,
      },
      {
        // @found WikiDocs
        name: 'FP: a JSZip entry is filled from a file read at the joined path',
        code: `
          import JSZip from 'jszip';
          import fs from 'fs';
          import path from 'path';
          async function build(dir, entries) {
            const bundle = new JSZip();
            for (const item of entries) {
              bundle.file(item.name, fs.readFileSync(path.join(dir, item.name)));
            }
            return bundle.generateAsync({ type: 'nodebuffer' });
          }
        `,
      },
      {
        // @found WikiDocs
        name: 'FP: an empty adm-zip handle is given a local file through a const',
        code: `
          import AdmZip from 'adm-zip';
          import path from 'path';
          function build(dir, files) {
            const pack = new AdmZip();
            for (const f of files) {
              const full = path.join(dir, f.entryName);
              pack.addLocalFile(full);
            }
            return pack.toBuffer();
          }
        `,
      },
      {
        // @found synthetic
        name: 'FP: the joined path is only read through a promises binding',
        code: `
          import { readFile } from 'node:fs/promises';
          import { join } from 'node:path';
          import yazl from 'yazl';
          async function build(dir, files) {
            for (const f of files) {
              const data = await readFile(join(dir, f.path));
              void data;
            }
          }
        `,
      },
      {
        // @found synthetic
        name: 'FP: a stream and a promises read of the joined path are reads',
        code: `
          import fs from 'fs';
          import path from 'path';
          import archiver from 'archiver';
          async function build(dir, files, out) {
            const pack = archiver('tar');
            for (const f of files) {
              pack.append(fs.createReadStream(path.join(dir, f.name)), { name: f.name });
              await fs.promises.readFile(path.join(dir, f.path));
            }
          }
        `,
      },
    ],
    invalid: [
      {
        name: 'an adm-zip handle opened from an upload extracts an entry to a joined path',
        code: `
          import AdmZip from 'adm-zip';
          import path from 'path';
          function unpack(upload, dest) {
            const pack = new AdmZip(upload);
            for (const e of pack.getEntries()) {
              pack.extractEntryTo(e, path.join(dest, e.entryName));
            }
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'the joined path is written, even in a file that also builds an archive',
        code: `
          const archiver = require('archiver');
          const path = require('path');
          const fs = require('fs');
          function restore(dest, entries) {
            for (const entry of entries) {
              fs.writeFileSync(path.join(dest, entry.name), entry.data);
            }
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'a path that is read AND written is still a write',
        code: `
          import AdmZip from 'adm-zip';
          import fs from 'fs';
          import path from 'path';
          function restore(dest, entries) {
            for (const entry of entries) {
              const target = path.join(dest, entry.entryName);
              fs.readFileSync(target);
              fs.writeFileSync(target, entry.getData());
            }
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'a handle built from a variable may be an opened archive, so its methods are not creation',
        code: `
          import AdmZip from 'adm-zip';
          import path from 'path';
          function unpack(source, dest, entries) {
            const pack = new AdmZip(source);
            for (const e of entries) {
              pack.addLocalFile(path.join(dest, e.entryName));
            }
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'a receiver bound to a plain object is not an archive handle',
        code: `
          import AdmZip from 'adm-zip';
          import path from 'path';
          function unpack(dest, entries) {
            const sink = {};
            for (const e of entries) sink.add(path.join(dest, e.entryName));
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'a receiver that is not a plain binding is not an archive handle',
        code: `
          import AdmZip from 'adm-zip';
          import path from 'path';
          function unpack(self, dest, entries) {
            for (const e of entries) self.pack.add(path.join(dest, e.entryName));
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'a handle that is reassigned may become an opened archive',
        code: `
          import AdmZip from 'adm-zip';
          import path from 'path';
          function unpack(upload, dest, entries) {
            let pack = new AdmZip();
            pack = new AdmZip(upload);
            for (const e of entries) pack.addLocalFile(path.join(dest, e.entryName));
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'a factory call from a module that is not an archive library makes no archive handle',
        code: `
          import AdmZip from 'adm-zip';
          import make from 'sink-maker';
          import path from 'path';
          function unpack(dest, entries) {
            const sink = make('x');
            for (const e of entries) sink.add(path.join(dest, e.entryName));
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'a factory call given a variable may be opening an archive',
        code: `
          import archiver from 'archiver';
          import path from 'path';
          function unpack(upload, dest, entries) {
            const pack = archiver(upload);
            for (const e of entries) pack.file(path.join(dest, e.name));
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
      {
        name: 'a joined path held in a const that is never read is not shown to be creation',
        code: `
          import AdmZip from 'adm-zip';
          import path from 'path';
          function unpack(dest, entries) {
            for (const e of entries) {
              const target = path.join(dest, e.entryName);
            }
          }
        `,
        errors: [{ messageId: 'unvalidatedArchivePath' }],
      },
    ],
  });
});
