const { tag } = require('../../lib.cjs');

module.exports = {
  domain: 16, // 2 methods x 2 arguments x 2 receivers x 2 sources
  traces: 600,
  pkg: 'eslint-plugin-browser-security',
  rule: 'no-angular-bypass-sanitization',
  filename: 'src/app.ts',
  key: (s) => `${tag(s.method)}|${tag(s.arg)}|${tag(s.recv)}|${tag(s.src)}`,
  code: (s) => {
    const method = `bypassSecurityTrust${tag(s.method)}`;
    const arg = tag(s.arg) === 'Dynamic' ? 'value' : "'<b>x</b>'";
    const type = tag(s.recv) === 'Typed' ? 'DomSanitizer' : 'Other';
    return [
      tag(s.src) === 'Angular'
        ? "import { DomSanitizer } from '@angular/platform-browser';"
        : "import { DomSanitizer } from './my-sanitizer';",
      'declare class Other { bypassSecurityTrustHtml(v: string): string; bypassSecurityTrustUrl(v: string): string; }',
      'export class C {',
      `  constructor(private s: ${type}) {}`,
      `  f(value: string) { return this.s.${method}(${arg}); }`,
      '}',
    ].join('\n');
  },
  model: (s) => s.verdict,
};
