/**
 * Tests for no-unused-modules rule
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnusedModules } from '../rules/no-unused-modules';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
    },
  },
});

ruleTester.run('no-unused-modules', noUnusedModules, {
  valid: [
    // Has named exports
    { name: 'an export', code: `export const foo = 1;` },

    // TypeScript `export =` compiles to module.exports, which already counts.
    // From burgee packages/closeout/src/signal-exit-signals.cts:21
    {
      name: 'a TypeScript export assignment is an export',
      code: `const signals: string[] = [];\nexport = { signals };`,
    },
    
    // Has default export
    { code: `export default function() {}` },
    
    // Has export *
    { code: `export * from './other';` },
    
    // CommonJS exports
    { code: `module.exports = {};` },
    { code: `exports.foo = 1;` },
    
    // Allowed import only
    {
      code: `import './side-effects';`,
      options: [{ allowImportOnly: true }],
    },
  ],
  
  invalid: [
    {
      name: 'a second name the target never exports',
      code: `import { alsoMissing } from './bar';`,
      errors: 1,
    },
    // No exports, only imports
    {
      name: 'an import of something the target never exports',
      code: `import { foo } from './bar';`,
      errors: [{ messageId: 'missingExports' }],
    },
    
    // Empty file
    {
      code: `const foo = 1;`,
      errors: [{ messageId: 'missingExports' }],
    },

    // burgee sweep: packages/flagstaff/src/cli.ts:18 surfaced this. `allowImportOnly`
    // is documented as "Allow modules that only contain imports", but it exempted every
    // export-less module — imports or not — making it a rule-level kill switch. A module
    // with zero imports does not "only contain imports" under any reading of the option.
    {
      name: 'allowImportOnly does not exempt a module that contains no imports',
      code: `const x = 1;\nconsole.log(x);`,
      options: [{ allowImportOnly: true }],
      errors: [{ messageId: 'missingExports' }],
    },

    {
      // Regression: a leading `/** ... */` comment with nothing else before
      // the first statement moves @typescript-eslint/parser's `Program.loc`
      // past it — reporting on `context.sourceCode.ast` put this at line 2,
      // oxlint's own parser kept Program at line 1, and the one-line drift
      // read as a parity divergence though both engines agreed the module
      // exports nothing.
      name: 'a leading comment before the first statement still reports at line 1',
      code: `/** @overlay-reviewed */\nconst foo = 1;`,
      errors: [{ messageId: 'missingExports', line: 1, column: 1 }],
    },
  ],
});

/**
 * Fidelity (benchmarks/suites/fidelity/models/import-next/no_unused_modules.qnt):
 * every CommonJS spelling of an export counts, by binding.
 */
describe('no-unused-modules — fidelity', () => {
  ruleTester.run('CommonJS exports and imports', noUnusedModules, {
    valid: [
      {
        name: 'module.exports.a = 1 exports',
        code: 'module.exports.a = 1;',
      },
      {
        name: "Object.defineProperty(exports, 'a', ...) exports",
        code: "Object.defineProperty(exports, 'a', { value: 1 });",
      },
      {
        name: 'Object.assign(module.exports, ...) exports',
        code: 'Object.assign(module.exports, { a: 1 });',
      },
      {
        name: 'allowImportOnly counts require() as an import',
        code: "const setup = require('./setup');\nconsole.log(setup);",
        options: [{ allowImportOnly: true }],
      },
      {
        name: "allowImportOnly counts import x = require('...') as an import",
        code: "import setup = require('./setup');\nconsole.log(setup);",
        options: [{ allowImportOnly: true }],
      },
    ],
    invalid: [
      {
        name: 'import A = NS.B aliases a namespace; it imports no module',
        code: 'declare namespace NS {\n  const B: number;\n}\nimport A = NS.B;\nconsole.log(A);',
        options: [{ allowImportOnly: true }],
        errors: [{ messageId: 'missingExports' }],
      },
      {
        name: 'a parameter named exports is not the module exports object',
        code: 'function fill(exports: any) {\n  exports.a = 1;\n}\nfill({});',
        errors: [{ messageId: 'missingExports' }],
      },
    ],
  });
});
