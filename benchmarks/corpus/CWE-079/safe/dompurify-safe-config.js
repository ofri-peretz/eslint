// CWE-79: DOMPurify with default configuration
// @author        claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-24
// This MUST NOT be detected
const DOMPurify = require('dompurify');

function render(el, html) {
  el.innerHTML = DOMPurify.sanitize(html, { ADD_ATTR: ['target'] });
}

module.exports = { render };
