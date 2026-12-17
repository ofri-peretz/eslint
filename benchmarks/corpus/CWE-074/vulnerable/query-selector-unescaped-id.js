// An id from the URL goes into a selector without CSS.escape
const id = new URLSearchParams(location.search).get('id');
const el = document.querySelector(`#${id}`);
export { el };
