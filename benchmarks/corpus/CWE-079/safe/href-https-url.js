// A normal https URL and a click handler instead of a javascript: URL
const link = document.querySelector('a.login');
link.href = 'https://example.com/login';
link.addEventListener('click', () => startLogin());
