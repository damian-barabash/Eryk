// Panel sprawdza tu, która wersja treści jest już na stronie.
import raw from '../content/site.json';
export const GET = () => new Response(JSON.stringify({ id: (raw as { id: number }).id }), { headers: { 'Content-Type': 'application/json' } });
