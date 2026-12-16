// Browsers ignore frame-ancestors in a meta CSP
const m = document.createElement('meta');
m.httpEquiv = 'Content-Security-Policy';
m.content = "frame-ancestors 'none'";
document.head.appendChild(m);
