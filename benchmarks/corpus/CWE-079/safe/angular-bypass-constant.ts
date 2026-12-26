// CWE-79: Angular DomSanitizer bypass on a constant
// @author        claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-24
// This MUST NOT be detected
import { DomSanitizer } from '@angular/platform-browser';

export class Banner {
  constructor(private sanitizer: DomSanitizer) {}

  html() {
    return this.sanitizer.bypassSecurityTrustHtml('<b>Welcome</b>');
  }
}
