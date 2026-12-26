// CWE-79: Angular DomSanitizer bypass on a dynamic value
// @author        claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-24
// This MUST be detected
import { DomSanitizer } from '@angular/platform-browser';

export class Preview {
  constructor(private sanitizer: DomSanitizer) {}

  html(value: string) {
    return this.sanitizer.bypassSecurityTrustHtml(value);
  }
}
