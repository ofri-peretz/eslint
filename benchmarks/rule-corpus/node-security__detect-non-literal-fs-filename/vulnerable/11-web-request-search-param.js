/** VULNERABLE - a route handler gets a web `Request`: the caller's value is
 * behind `new URL(request.url).searchParams`, not on `req.query`. */
import fs from 'fs';
export async function GET(incoming) {
  const file = new URL(incoming.url).searchParams.get('file');
  return new Response(fs.readFileSync('/uploads/' + file));
}
