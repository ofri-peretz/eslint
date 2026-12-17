// A session token written from script: no HttpOnly, readable by any injected script.
export function remember(token) {
  document.cookie = 'session=' + token + '; path=/';
}
