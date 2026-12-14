/**
 * require-upload-size-limit: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/express-security/require_upload_size_limit.qnt)
 * found no divergence over its full domain; these cases pin its contract: the
 * parser is proven from the package, and an options value the rule cannot read
 * abstains.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireUploadSizeLimit } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

describe('require-upload-size-limit fidelity', () => {
  ruleTester.run('package bindings', requireUploadSizeLimit, {
    valid: [
      {
        name: 'a local object with the same name is not the package',
        code: `const multer = () => ({});
multer();`,
      },
      {
        name: 'a spread before the key may carry it',
        code: `import multer from 'multer';
multer({ ...defaults, dest: 'x' });`,
      },
    ],
    invalid: [
      {
        name: 'a renamed import is still the package',
        code: `import up from 'multer';
up({ dest: 'x' });`,
        errors: [{ messageId: 'missingUploadLimit' }],
      },
    ],
  });
});
