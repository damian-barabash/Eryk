// Po publikacji: uruchamia build strony w GitHub Actions (sekret GH_DISPATCH_TOKEN, fine-grained, Actions: write).
// Bez tokenu nic się nie psuje: workflow sync.yml sam wykrywa nową wersję co kilkanaście minut.
import { caller, cors, json } from '../_shared/auth.ts'

const REPO = Deno.env.get('GH_REPO') ?? 'damian-barabash/Eryk'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { role } = await caller(req)
    if (!role) return json({ error: 'Brak dostępu.' }, 403)
    const token = Deno.env.get('GH_DISPATCH_TOKEN')
    if (!token) return json({ dispatched: false })
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/deploy.yml/dispatches`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'eryk-cms' },
      body: JSON.stringify({ ref: 'main' }),
    })
    if (!r.ok) console.error('github', r.status, await r.text())
    return json({ dispatched: r.ok })
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500)
  }
})
