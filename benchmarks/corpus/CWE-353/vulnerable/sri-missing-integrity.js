// CWE-353: third-party script loaded with no integrity
// @author        claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-24
// This MUST be detected
// A compromised CDN serves whatever it likes and the page runs it.
const s = document.createElement('script');
s.src = 'https://cdn.example.com/widget.js';
document.head.appendChild(s);
