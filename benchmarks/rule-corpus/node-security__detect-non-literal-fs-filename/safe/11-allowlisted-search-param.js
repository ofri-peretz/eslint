/** SAFE - the same read, limited to names the program chose. */
import fs from 'fs';
const ALLOWED = ['summary.json', 'detail.json'];
export async function GET(incoming) {
  const file = new URL(incoming.url).searchParams.get('file');
  if (!ALLOWED.includes(file)) return new Response(null, { status: 404 });
  return new Response(fs.readFileSync('/reports/' + file));
}
