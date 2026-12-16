// script-src is honoured in a meta CSP
const m = document.createElement('meta');
m.httpEquiv = 'Content-Security-Policy';
m.content = "script-src 'self'";
document.head.appendChild(m);
