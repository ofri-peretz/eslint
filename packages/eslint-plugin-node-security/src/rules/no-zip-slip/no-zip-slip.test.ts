/**
 * Comprehensive tests for no-zip-slip rule
 * Security: CWE-22 (Path Traversal/Zip Slip)
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noZipSlip } from './index';

// Configure RuleTester for Vitest
RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

// Use Flat Config format (ESLint 9+)
const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

describe('no-zip-slip', () => {
  describe('Valid Code', () => {
    ruleTester.run('valid - safe archive operations', noZipSlip, {
      valid: [
        // A name chosen at RUNTIME resolves to nothing to match.
        {
          name: 'a name chosen at RUNTIME resolves to nothing to match',
          code: `zip[extract]('/etc/app', true);`,
        },
        // An AMBIGUOUS extractor on a receiver whose own key is chosen at runtime
        // still names no archive.
        {
          name: 'an AMBIGUOUS extractor on a receiver whose own key is chosen at runtime',
          code: `x[k].extract(dest);`,
        },
        // A name chosen at RUNTIME resolves to nothing to match.
        {
          name: 'a name chosen at RUNTIME resolves to nothing to match',
          code: `const p = path.join(dest, entry[field]);`,
        },
        {
          // @source diia-open-source/be-diia-app src/grpc/grpcService.ts:280
          // @found real-source scan
          name: 'FP: OpenTelemetry context propagation is not an archive — 6 findings in the wild',
          code: 'const ctx = propagation.extract(context.active(), metadata, getter);',
        },
        {
          // @found real-source scan
          name: 'FP: an OAuth claims extractor is not an archive',
          code: 'const claims = extractClaims(token);',
        },
        // Safe archive extraction with validation
        {
          name: 'an extraction library that validates for you',
          code: 'const safeExtract = require("safe-archive-extract"); safeExtract(file, dest);',
        },
        {
          // @source burgee packages/compat-oracle/src/tar.ts:103
          // A pure in-memory untar: returns entries, takes no destination, and
          // the file imports no fs. The documented harm — creating files
          // outside an extraction directory — has no way to happen here.
          // The AMBIGUOUS_EXTRACTORS disambiguation applied to member callees
          // was never applied to a bare identifier, which carries strictly
          // LESS evidence: it has no receiver to name an archive at all.
          // @found real-source scan (burgee)
          name: 'FP: an AMBIGUOUS bare extractor with no destination extracts nowhere',
          code: 'function untar(b) { return []; }\nconst out = untar(b);',
        },
        {
          // Same shape, the other ambiguous bare names.
          // @found real-source scan (burgee)
          name: 'FP: a bare unzip with only a source argument extracts nowhere',
          code: 'const out = unzip(buffer);',
        },
        // Validated paths
        {
          name: 'an entry name passed through a validator before the write',
          code: 'const safePath = validatePath(entry.name); fs.writeFileSync(path.join(dest, safePath), data);',
        },
        // Safe libraries
        {
          name: 'opening an archive is not extracting it — no entry is written anywhere',
          code: 'const yauzl = require("yauzl"); yauzl.open(zipFile, callback);',
        },
        // Non-archive operations
        {
          name: 'a plain file read names no archive and unpacks no entries',
          code: 'const data = fs.readFileSync(filePath);',
        },
        // Safe file paths
        {
          name: 'a literal filename cannot carry a traversal an attacker chose',
          code: 'const filePath = "safe-file.txt";',
        },
      ],
      invalid: [],
    });
  });

  describe('Invalid Code - Unsafe Archive Extraction', () => {
    ruleTester.run('invalid - unsafe archive extraction', noZipSlip, {
      valid: [],
      invalid: [
        {
          name: 'archive extraction with no path validation',
          code: 'archive.unzip(dest);',
          errors: [
            {
              messageId: 'unsafeArchiveExtraction',
            },
          ],
        },
      ],
    });
  });

  describe('Invalid Code - Path Traversal', () => {
    ruleTester.run('invalid - path traversal in archives', noZipSlip, {
      valid: [
        // A `../` an author typed into their own source is a relative path, not
        // an attacker-authored archive entry. These three were the shape behind
        // five of the eight corpus findings — a glob in a bundler script, a
        // relative script path in a gulpfile, a minified vendor bundle — none
        // of which involved an archive at all.
        {
          name: 'a traversal string that never reaches an extraction is not a slip',
          code: 'const maliciousPath = "../../../etc/passwd";',
        },
        {
          name: 'a traversal string assigned to a zipEntry variable is not an extraction',
          code: 'const zipEntry = "../config.json";',
        },
        {
          name: 'a traversal-looking string literal alone is not an extraction',
          code: 'const entry = "subdir/../../../root/.ssh/id_rsa";',
        },
        // Shopify/cli packages/cli/bin/bundle.js:28, verbatim shape.
        "const yogafile = glob.sync('../../node_modules/.pnpm/**/yoga.wasm')[0];",
        // okta/okta-auth-js samples/gulpfile.js:37, verbatim.
        "const OKTA_ENV_SCRIPT_PATH = '../env/index.js';",
      ],
      invalid: [
        // Still a finding: the traversal sequence is the DESTINATION of an
        // archive extraction, which is the only place a literal `../` means
        // zip slip.
        {
          name: 'a traversal literal as the extraction destination',
          code: "zip.extractAllTo('../../output');",
          errors: [{ messageId: 'pathTraversalInArchive' }],
        },
      ],
    });
  });

  describe('Invalid Code - Unvalidated Archive Paths', () => {
    ruleTester.run('invalid - unvalidated archive entry usage', noZipSlip, {
      valid: [
        // Shopify/cli packages/e2e/setup/app.ts:75,78, verbatim shape. `entry`
        // here is an fs.readdirSync Dirent — the local filesystem authored that
        // name, and the file mentions no archive anywhere.
        `const dirs = fs.readdirSync(parentDir, {withFileTypes: true});
         const appEntry = dirs.find((entry) => entry.isDirectory() && fs.existsSync(path.join(parentDir, entry.name, 'shopify.app.toml')));
         const appDir = path.join(parentDir, appEntry.name);`,
        // Shopify/cli bin/bundling/esbuild-plugin-dedup-cli-kit.js:7.
        `const plugin = { setup(build) { build.onResolve({filter: /x/}, (args) => ({path: require.resolve(args.path)})); } };`,
      ],
      invalid: [
        // The archive makes it zip slip. `require('adm-zip')` is the evidence
        // the two shapes above lack.
        {
          name: 'an entry name joined onto the destination in a file that requires an archive library',
          code: `const AdmZip = require('adm-zip');
                 fs.writeFileSync(path.join(dest, entry.name), data);`,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
        // An ESM import of an archive module counts the same.
        {
          name: 'an ESM import of an archive module establishes archive context',
          code: `import unzipper from 'unzipper';
                 const filePath = path.resolve(destDir, entry.path);`,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
        // …and so does a `new AdmZip(…)` with no import in view.
        {
          name: 'a new AdmZip with no import in view is still archive context',
          code: `const zip = new AdmZip(file);
                 const filePath = path.resolve(destDir, entry.path);`,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
      ],
    });
  });

  describe('Invalid Code - Named path imports', () => {
    // `import { join } from 'node:path'` is the same sink as `path.join`. The
    // callee is resolved through the module graph, not matched on its name.
    ruleTester.run('named path imports', noZipSlip, {
      valid: [
        {
          name: 'a locally defined join is not path.join',
          code: `import AdmZip from 'adm-zip';
                 function join(...parts) { return parts[parts.length - 1]; }
                 const zip = new AdmZip(buf);
                 for (const entry of zip.getEntries()) writeFileSync(join(dest, entry.entryName), entry.getData());`,
        },
      ],
      invalid: [
        {
          name: 'import { join } from node:path with adm-zip',
          code: `import { join } from 'node:path';
                 import { writeFileSync } from 'node:fs';
                 import AdmZip from 'adm-zip';
                 const zip = new AdmZip(buf);
                 for (const entry of zip.getEntries()) writeFileSync(join(dest, entry.entryName), entry.getData());`,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
        {
          name: 'import { resolve } from path with tar',
          code: `import { resolve } from 'path';
                 import tar from 'tar';
                 tar.t({ file, onentry: (entry) => { const out = resolve(dest, entry.path); } });`,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
        {
          name: 'renamed import from node:path/posix',
          code: `import { join as pjoin } from 'node:path/posix';
                 import AdmZip from 'adm-zip';
                 const out = pjoin(dest, entry.entryName);`,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
        {
          name: 'const { join } = require(path)',
          code: `const { join } = require('path');
                 const AdmZip = require('adm-zip');
                 fs.writeFileSync(join(dest, entry.name), data);`,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
      ],
    });
  });

  describe('Invalid Code - Dangerous Destinations', () => {
    ruleTester.run('invalid - dangerous extraction destinations', noZipSlip, {
      valid: [],
      invalid: [
        {
          name: 'a bare unzip into a dangerous system directory',
          code: 'unzip(zipFile, "/root/backups");',
          errors: [
            {
              messageId: 'dangerousArchiveDestination',
            },
          ],
        },
      ],
    });
  });

  describe('Valid Code - False Positives Reduced', () => {
    ruleTester.run('valid - false positives reduced', noZipSlip, {
      valid: [
        // Safe annotations. The annotation sits on the extraction it vouches
        // for: a `/** @safe */` above the require — the shape this case used
        // to pin — no longer silences every extraction in the file
        // (containment-guard.test.ts).
        {
          name: 'an @safe annotation directly above the extraction it vouches for',
          code: `
            const AdmZip = require("adm-zip");
            const zip = new AdmZip(file);
            /** @safe */
            zip.extractAllTo(dest);
          `,
        },
        // Validated paths
        {
          name: 'an entry name passed through validatePath before it is joined',
          code: `
            const safeName = validatePath(entry.name);
            fs.writeFileSync(path.join(dest, safeName), data);
          `,
        },
        // Sanitized paths
        {
          name: 'a path passed through sanitizePath before it is joined',
          code: `
            const cleanPath = sanitizePath(file.name);
            const outputPath = path.join(destDir, cleanPath);
            fs.writeFileSync(outputPath, content);
          `,
        },
        // Safe destinations
        {
          name: 'a method extraction into a safe relative directory reports nothing',
          code: 'zip.extractAllTo("./uploads/extracted");',
        },
        // Internal operations
        {
          code: 'const configPath = "./config/backup.zip";',
        },
      ],
      invalid: [],
    });
  });

  describe('Configuration Options', () => {
    ruleTester.run('config - custom archive functions', noZipSlip, {
      valid: [
        {
          name: 'a configured extractor still needs archive evidence on its receiver',
          code: 'myExtractor.extract(zipFile, dest);',
          options: [{ archiveFunctions: ['myExtractor.extract'] }],
        },
      ],
      invalid: [],
    });

    ruleTester.run('config - custom safe libraries', noZipSlip, {
      valid: [
        {
          name: 'a receiver on the configured safeLibraries list validates for you',
          code: 'mySafeZipLib.extract(file, dest);',
          options: [{ safeLibraries: ['mySafeZipLib'] }],
        },
        // A bare `.extract()` on a receiver that names no archive is not an
        // extraction at all. `this.extract("id")` on an entity collection and
        // `propagator.extract(ctx, headers, getter)` in OpenTelemetry both
        // matched the old name-only test — 25 findings across two repositories,
        // every one of them wrong.
        'this.extract("id");',
        'propagator.extract(context.active(), msg.req.headers, getter);',
      ],
      invalid: [
        {
          name: 'reports extract on a receiver that the configured safeLibraries list does not cover',
          // Named for an archive, so the verb means what it says, and the
          // receiver is outside the configured safe list.
          code: 'unsafeZipLib.extract(file, dest);',
          options: [{ safeLibraries: ['mySafeZipLib'] }],
          errors: [
            {
              messageId: 'unsafeArchiveExtraction',
            },
          ],
        },
      ],
    });
  });

  describe('Complex Zip Slip Attack Scenarios', () => {
    ruleTester.run('complex - real-world zip slip patterns', noZipSlip, {
      valid: [],
      invalid: [
        {
          code: `
            function extractZip(zipFile, destDir) {
              // DANGEROUS: Manual extraction without path validation
              const zip = new AdmZip(zipFile);

              zip.getEntries().forEach(entry => {
                const filePath = path.join(destDir, entry.entryName); // No validation!
                if (!entry.isDirectory) {
                  fs.writeFileSync(filePath, zip.readFile(entry));
                }
              });
            }
          `,
          errors: [
            {
              messageId: 'unvalidatedArchivePath',
            },
          ],
        },
        {
          code: `
            // Zip slip with directory traversal
            const maliciousZip = Buffer.from([
              // ZIP file with entry named "../../../etc/passwd"
            ]);

            const zip = new AdmZip(maliciousZip);
            zip.extractAllTo('/tmp/extracted'); // This could overwrite /etc/passwd
          `,
          // Note: Only unsafeArchiveExtraction - /tmp is considered safe destination
          errors: [
            {
              messageId: 'unsafeArchiveExtraction',
            },
          ],
        },
        {
          code: `
            const yauzl = require('yauzl');

            function extractWithYauzl(zipPath, extractTo) {
              yauzl.open(zipPath, { lazyEntries: true }, (err, zipfile) => {
                zipfile.readEntry();
                zipfile.on('entry', (entry) => {
                  // DANGEROUS: No path validation
                  const outputPath = path.join(extractTo, entry.fileName);
                  if (entry.fileName.endsWith('/')) {
                    fs.mkdirSync(outputPath);
                  } else {
                    zipfile.openReadStream(entry, (err, readStream) => {
                      const writeStream = fs.createWriteStream(outputPath); // Could write anywhere!
                      readStream.pipe(writeStream);
                    });
                  }
                  zipfile.readEntry();
                });
              });
            }
          `,
          errors: [
            {
              messageId: 'unvalidatedArchivePath',
            },
          ],
        },
        {
          code: `
            // Windows zip slip
            const AdmZip = require('adm-zip');
            const entry = {
              fileName: "..\\..\\..\\..\\..\\..\\Windows\\System32\\config\\SAM"
            };

            const safePath = path.join(extractDir, entry.fileName); // Still dangerous on Windows
            fs.writeFileSync(safePath, data);
          `,
          errors: [
            {
              messageId: 'unvalidatedArchivePath',
            },
          ],
        },
      ],
    });
  });

  /**
   * The two options no test had ever set, so their branches shipped
   * unexecuted.
   *
   * Each is a PAIR on identical source: the default verdict and the configured
   * verdict, opposite to each other. A case that came out the same either way
   * would execute the line without proving the branch decides anything.
   */
  describe('Options', () => {
    ruleTester.run('archiveModules', noZipSlip, {
      valid: [
        // CONTROL for the widening case: `@my-org/zipkit` is an in-house
        // wrapper, not a built-in archive module, so the file has no archive
        // context and the entry-name shape is not judged at all.
        `
          const zipkit = require('@my-org/zipkit');
          const target = path.join(dir, entry.fileName);
          fs.writeFileSync(target, data);
        `,
        // NARROWING: a list that omits `adm-zip` withdraws archive context from
        // a file that the defaults DO judge — proof the option replaces the
        // built-in list rather than extending it.
        {
          code: `
            const AdmZip = require('adm-zip');
            const target = path.join(dir, entry.fileName);
            fs.writeFileSync(target, data);
          `,
          options: [{ archiveModules: ['@my-org/zipkit'] }],
        },
      ],
      invalid: [
        // WIDENING: naming the in-house wrapper gives the identical first valid
        // case an archive context, and it reports.
        {
          code: `
            const zipkit = require('@my-org/zipkit');
            const target = path.join(dir, entry.fileName);
            fs.writeFileSync(target, data);
          `,
          options: [{ archiveModules: ['@my-org/zipkit'] }],
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
        // CONTROL for narrowing: identical source, default options.
        {
          code: `
            const AdmZip = require('adm-zip');
            const target = path.join(dir, entry.fileName);
            fs.writeFileSync(target, data);
          `,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
      ],
    });

    ruleTester.run('pathValidationFunctions', noZipSlip, {
      valid: [
        // The project's own validator, named through the option, suppresses the
        // finding the default reports below.
        {
          code: `
            const AdmZip = require('adm-zip');
            const target = assertInsideDest(path.join(dir, entry.fileName));
            fs.writeFileSync(target, data);
          `,
          options: [{ pathValidationFunctions: ['assertInsideDest'] }],
        },
      ],
      invalid: [
        // CONTROL: identical source, default list — `assertInsideDest` is not
        // one of validatePath/sanitizePath/checkPath/safePath, so it reports.
        {
          code: `
            const AdmZip = require('adm-zip');
            const target = assertInsideDest(path.join(dir, entry.fileName));
            fs.writeFileSync(target, data);
          `,
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
        // The option REPLACES the built-in list: naming only the project's own
        // validator means `sanitizePath` no longer suppresses.
        {
          code: `
            const AdmZip = require('adm-zip');
            const target = sanitizePath(path.join(dir, entry.fileName));
            fs.writeFileSync(target, data);
          `,
          options: [{ pathValidationFunctions: ['assertInsideDest'] }],
          errors: [{ messageId: 'unvalidatedArchivePath' }],
        },
      ],
    });
  });
});
