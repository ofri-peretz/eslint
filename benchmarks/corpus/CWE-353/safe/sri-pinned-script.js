// CWE-353: third-party script pinned by integrity
// @author        claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-24
// This MUST NOT be detected
const s = document.createElement('script');
s.src = 'https://cdn.example.com/widget.js';
s.integrity = 'sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC';
s.crossOrigin = 'anonymous';
document.head.appendChild(s);
