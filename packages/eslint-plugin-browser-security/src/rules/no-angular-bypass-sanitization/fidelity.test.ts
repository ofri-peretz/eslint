/**
 * no-angular-bypass-sanitization: the Quint fidelity model
 * (benchmarks/suites/fidelity/models/browser-security/no_angular_bypass_sanitization.qnt) found no
 * divergence over its full domain; these cases pin its contract.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noAngularBypassSanitization } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

describe('no-angular-bypass-sanitization fidelity', () => {
  ruleTester.run('model contract', noAngularBypassSanitization, {
    valid: [
      {
        name: 'literal argument',
        code: "import { DomSanitizer } from '@angular/platform-browser';\nclass C { constructor(private s: DomSanitizer) {} f() { return this.s.bypassSecurityTrustHtml('x'); } }",
      },
      {
        name: 'sanitizer from another module',
        code: "import { DomSanitizer } from './x';\nclass C { constructor(private s: DomSanitizer) {} f(v) { return this.s.bypassSecurityTrustHtml(v); } }",
      },
    ],
    invalid: [
      {
        name: 'dynamic argument',
        code: "import { DomSanitizer } from '@angular/platform-browser';\nclass C { constructor(private s: DomSanitizer) {} f(v) { return this.s.bypassSecurityTrustHtml(v); } }",
        errors: [{ messageId: 'bypassSanitization' }],
      },
    ],
  });
});
