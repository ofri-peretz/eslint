// CSS.escape neutralises selector syntax in the id
const id = new URLSearchParams(location.search).get('id');
const el = document.querySelector(`#${CSS.escape(id)}`);
export { el };
