import { buildRulesCatalog } from '@/lib/rules-catalog';

export const revalidate = false;

export async function GET() {
  return new Response(`${JSON.stringify(buildRulesCatalog(), null, 2)}\n`, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
