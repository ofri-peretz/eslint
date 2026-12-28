/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { noExportsInScripts } from './no-exports-in-scripts';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-exports-in-scripts', noExportsInScripts, {
  valid: [
    { name: 'allows: export const a = 1;', code: 'export const a = 1;' },
    {
      name: 'allows: // #!/usr/bin/env node export default 1;',
      code: '// #!/usr/bin/env node\nexport default 1;',
    },
    {
      name: 'allows: #!/usr/bin/env node module.exports = main;',
      code: '#!/usr/bin/env node\nmodule.exports = main;',
    },
    {
      name: 'allows: #!/usr/bin/env node import x from "y"; x();',
      code: '#!/usr/bin/env node\nimport x from "y"; x();',
    },
    {
      name: 'allows: export * from "./a";',
      code: 'export * from "./a";',
      filename: 'a.test.ts',
    },
  ],
  invalid: [
    {
      name: 'reports: #!/usr/bin/env node export const a = 1;',
      code: '#!/usr/bin/env node\nexport const a = 1;',
      errors: [{ messageId: 'exportInScript' }],
    },
    {
      name: 'reports: #!/usr/bin/env node export {};',
      code: '#!/usr/bin/env node\nexport {};',
      errors: [{ messageId: 'exportInScript' }],
    },
    {
      name: 'reports: #!/usr/bin/env node export default main;',
      code: '#!/usr/bin/env node\nexport default main;',
      errors: [{ messageId: 'exportInScript' }],
    },
    {
      name: 'reports: #!/usr/bin/env node export * from "./a";',
      code: '#!/usr/bin/env node\nexport * from "./a";',
      errors: [{ messageId: 'exportInScript' }],
    },
    {
      name: 'reports: #!/usr/bin/env node export = main;',
      code: '#!/usr/bin/env node\nexport = main;',
      errors: [{ messageId: 'exportInScript' }],
    },
    {
      name: 'reports: #!/usr/bin/env node export type A = string;',
      code: '#!/usr/bin/env node\nexport type A = string;',
      errors: [{ messageId: 'exportInScript' }],
    },
  ],
});
