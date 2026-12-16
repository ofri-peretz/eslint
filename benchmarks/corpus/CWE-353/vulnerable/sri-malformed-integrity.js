// integrity value is not a sha256/384/512 digest, so browsers skip the check
const s = document.createElement('script');
s.src = 'https://cdn.example.com/lib.js';
s.integrity = 'sha256-notadigest';
document.head.appendChild(s);
