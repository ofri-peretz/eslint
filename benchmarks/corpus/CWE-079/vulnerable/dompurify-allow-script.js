// CWE-79: DOMPurify configured to allow script tags
// @author        claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-24
// This MUST be detected
const DOMPurify = require('dompurify');

function render(el, html) {
  el.innerHTML = DOMPurify.sanitize(html, { ADD_TAGS: ['script'] });
}

module.exports = { render };
