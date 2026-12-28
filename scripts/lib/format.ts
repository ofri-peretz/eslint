/**
 * Format generated text exactly as the commit hook would, so a generator's
 * output never shows up as drift on a file nobody touched.
 *
 * oxfmt's `format()` does not read the config file itself, so the options come
 * from `.oxfmtrc.json` here; `ignorePatterns` only means something to the CLI.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

import { format } from 'oxfmt';

const CONFIG = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../.oxfmtrc.json',
);

export async function formatFile(file: string, text: string): Promise<string> {
  const { ignorePatterns: _, ...options } = JSON.parse(
    fs.readFileSync(CONFIG, 'utf8'),
  );
  const { code, errors } = await format(path.basename(file), text, options);
  if (errors.length > 0) {
    throw new Error(`oxfmt could not format ${file}: ${errors[0].message}`);
  }
  return code;
}
